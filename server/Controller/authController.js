const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const userModel = require("../model/userModel");
const CustomerGroup = require("../model/customerGroupModel");
const { seedCustomerGroups } = require("../utils/seedCustomerGroups");

/**
 * Strip sensitive fields before returning user data in any API response.
 */
function sanitizeUser(userDoc) {
  if (!userDoc) return null;
  const obj =
    typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
  delete obj.password;
  return obj;
}

const PRIVILEGED_FIELDS = [
  "systemRole",
  "role",
  "accountStatus",
  "isAdmin",
  "customerGroup",
  "isActive",
];

function hasPrivilegedFields(body, extraForbidden = []) {
  const forbidden = [...PRIVILEGED_FIELDS, ...extraForbidden];
  return forbidden.some((field) =>
    Object.prototype.hasOwnProperty.call(body || {}, field)
  );
}

async function getDefaultRetailGroup() {
  let retailGroup = await CustomerGroup.findOne({
    $or: [{ isDefault: true }, { slug: "retail-customer" }],
  });
  if (!retailGroup) {
    await seedCustomerGroups();
    retailGroup = await CustomerGroup.findOne({
      $or: [{ isDefault: true }, { slug: "retail-customer" }],
    });
  }
  return retailGroup;
}

async function registerCustomer(req, res) {
  try {
    if (hasPrivilegedFields(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Unauthorized privileged fields in registration payload",
      });
    }

    const {
      name,
      email,
      password,
      phone,
      businessName,
      contactPerson,
      businessType,
      businessAddress,
      businessCity,
      businessDistrict,
      tradeLicenseNumber,
      requestedCustomerGroup,
    } = req.body;

    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and phone are required",
      });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const existingUser = await userModel.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists",
      });
    }

    const retailGroup = await getDefaultRetailGroup();
    if (!retailGroup) {
      return res.status(500).json({
        success: false,
        message: "Default customer group is not configured",
      });
    }

    let targetGroup = retailGroup;
    if (requestedCustomerGroup) {
      const groupQuery = mongoose.Types.ObjectId.isValid(requestedCustomerGroup)
        ? { _id: requestedCustomerGroup, isActive: true }
        : {
            slug: String(requestedCustomerGroup).trim().toLowerCase(),
            isActive: true,
          };

      targetGroup = await CustomerGroup.findOne(groupQuery);
      if (!targetGroup) {
        return res.status(400).json({
          success: false,
          message: "Selected customer group is invalid or inactive",
        });
      }
    }

    const isBusinessPending = Boolean(targetGroup.requiresApproval);

    const newCustomer = new userModel({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      phone: String(phone).trim(),
      systemRole: "customer",
      customerGroup: retailGroup._id,
      requestedCustomerGroup: isBusinessPending ? targetGroup._id : null,
      accountStatus: isBusinessPending ? "pending" : "active",
      businessName: businessName ? String(businessName).trim() : "",
      contactPerson: contactPerson ? String(contactPerson).trim() : "",
      businessType: businessType ? String(businessType).trim() : "",
      businessAddress: businessAddress ? String(businessAddress).trim() : "",
      businessCity: businessCity ? String(businessCity).trim() : "",
      businessDistrict: businessDistrict ? String(businessDistrict).trim() : "",
      tradeLicenseNumber: tradeLicenseNumber
        ? String(tradeLicenseNumber).trim()
        : "",
      isActive: true,
    });

    await newCustomer.save();

    const populated = await userModel
      .findById(newCustomer._id)
      .select("-password")
      .populate("customerGroup", "name slug isDefault isActive requiresApproval")
      .populate("requestedCustomerGroup", "name slug");

    const safeUser = sanitizeUser(populated);

    if (isBusinessPending) {
      return res.status(201).json({
        success: true,
        message:
          "Registration submitted. Your business account is pending admin approval.",
        accountStatus: "pending",
        user: safeUser,
      });
    }

    const token = jwt.sign(
      {
        userId: newCustomer._id.toString(),
        systemRole: "customer",
        accountStatus: "active",
        customerGroup: retailGroup._id.toString(),
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    return res.status(201).json({
      success: true,
      message: "Customer registered successfully",
      accountStatus: "active",
      user: safeUser,
      token,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Registration failed",
    });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({ error: "Email and password are required" });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await userModel
      .findOne({ email: normalizedEmail })
      .populate("customerGroup", "name slug isDefault isActive requiresApproval")
      .populate("requestedCustomerGroup", "name slug");

    if (!user || user.password !== password) {
      return res.status(401).send({ error: "authentication error" });
    }

    if (user.isActive === false) {
      return res.status(403).send({ error: "Account is deactivated" });
    }

    const effectiveRole = user.systemRole || user.role || "customer";

    // Enforce accountStatus checks strictly for customers
    if (effectiveRole === "customer") {
      if (user.accountStatus === "pending") {
        return res.status(403).json({
          error: "Your business account is pending admin approval.",
          accountStatus: "pending",
        });
      }
      if (user.accountStatus === "rejected") {
        return res.status(403).json({
          error: "Your business account application was rejected.",
          accountStatus: "rejected",
        });
      }
      if (user.accountStatus === "suspended") {
        return res.status(403).json({
          error: "Your account has been suspended. Please contact support.",
          accountStatus: "suspended",
        });
      }
    }

    const safeUser = sanitizeUser(user);
    if (!safeUser.systemRole) {
      safeUser.systemRole = effectiveRole;
    }

    const token = jwt.sign(
      {
        userId: user._id.toString(),
        systemRole: effectiveRole,
        role: user.role || effectiveRole,
        accountStatus: user.accountStatus || "active",
        customerGroup: user.customerGroup?._id?.toString() || null,
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    // Preserve `success` key for existing dashboard compatibility while never exposing password
    return res.status(200).send({
      success: safeUser,
      user: safeUser,
      token,
    });
  } catch (error) {
    return res.status(500).send({ error: error.message || "Authentication failed" });
  }
}

async function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: req.user,
  });
}

async function updateProfile(req, res) {
  try {
    if (hasPrivilegedFields(req.body, ["requestedCustomerGroup"])) {
      return res.status(403).json({
        success: false,
        message: "Forbidden: You cannot modify privileged account fields",
      });
    }

    const allowedFields = [
      "name",
      "phone",
      "businessName",
      "contactPerson",
      "businessType",
      "businessAddress",
      "businessCity",
      "businessDistrict",
      "tradeLicenseNumber",
    ];

    const updates = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] =
          typeof req.body[field] === "string"
            ? req.body[field].trim()
            : req.body[field];
      }
    }

    const updatedUser = await userModel
      .findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true })
      .select("-password")
      .populate("customerGroup", "name slug isDefault isActive requiresApproval")
      .populate("requestedCustomerGroup", "name slug");

    if (!updatedUser) {
      return res.status(404).json({
        success: false,
        message: "Customer not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user: updatedUser,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update profile",
    });
  }
}

module.exports = { registerCustomer, login, getMe, updateProfile };