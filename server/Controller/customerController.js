const mongoose = require("mongoose");
const userModel = require("../model/userModel");
const CustomerGroup = require("../model/customerGroupModel");
const orderModel = require("../model/orderModel");

/**
 * List customers with search, filters, sorting, and pagination.
 * Strictly scopes to `systemRole: "customer"` and never exposes passwords.
 */
async function getAllCustomers(req, res) {
  try {
    const {
      search = "",
      customerGroup,
      accountStatus,
      startDate,
      endDate,
      page = 1,
      limit = 10,
      sortBy = "createdAt",
      order = "desc",
    } = req.query;

    const filter = { systemRole: "customer" };

    if (search && String(search).trim()) {
      const regex = new RegExp(String(search).trim(), "i");
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { businessName: regex },
      ];
    }

    if (customerGroup && mongoose.Types.ObjectId.isValid(customerGroup)) {
      filter.customerGroup = customerGroup;
    }

    if (
      accountStatus &&
      ["active", "pending", "rejected", "suspended"].includes(accountStatus)
    ) {
      filter.accountStatus = accountStatus;
    }

    if (startDate || endDate) {
      filter.createdAt = {};
      if (startDate) {
        filter.createdAt.$gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.createdAt.$lte = end;
      }
    }

    const allowedSortFields = [
      "createdAt",
      "name",
      "email",
      "businessName",
      "accountStatus",
    ];
    const safeSortBy = allowedSortFields.includes(sortBy)
      ? sortBy
      : "createdAt";
    const sortDir = order === "asc" ? 1 : -1;

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 10));
    const skip = (pageNum - 1) * limitNum;

    const [customers, total, pendingCount] = await Promise.all([
      userModel
        .find(filter)
        .select("-password")
        .populate("customerGroup", "name slug isDefault isActive requiresApproval")
        .populate("requestedCustomerGroup", "name slug isActive")
        .populate("approvedBy", "name email")
        .sort({ [safeSortBy]: sortDir })
        .skip(skip)
        .limit(limitNum),
      userModel.countDocuments(filter),
      userModel.countDocuments({
        systemRole: "customer",
        accountStatus: "pending",
      }),
    ]);

    return res.status(200).json({
      success: true,
      customers,
      total,
      pendingCount,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch customers",
    });
  }
}

async function getCustomerById(req, res) {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid customer ID" });
    }

    const customer = await userModel
      .findOne({ _id: id, systemRole: "customer" })
      .select("-password")
      .populate("customerGroup", "name slug isDefault isActive requiresApproval")
      .populate("requestedCustomerGroup", "name slug isActive")
      .populate("approvedBy", "name email");

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    // Fetch customer's recent orders (by email) for admin visibility
    const orders = await orderModel
      .find({ email: customer.email })
      .populate("product", "title price photo")
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      customer,
      orders,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch customer details",
    });
  }
}

async function approveCustomer(req, res) {
  try {
    const { id } = req.params;
    const { customerGroupId } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid customer ID" });
    }

    const customer = await userModel.findOne({
      _id: id,
      systemRole: "customer",
    });
    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    const targetGroupId =
      customerGroupId ||
      customer.requestedCustomerGroup ||
      customer.customerGroup;

    if (!targetGroupId || !mongoose.Types.ObjectId.isValid(targetGroupId)) {
      return res.status(400).json({
        success: false,
        message: "A valid customer group is required for approval",
      });
    }

    const group = await CustomerGroup.findOne({
      _id: targetGroupId,
      isActive: true,
    });
    if (!group) {
      return res.status(400).json({
        success: false,
        message: "Selected customer group does not exist or is inactive",
      });
    }

    const now = new Date();
    customer.customerGroup = group._id;
    customer.accountStatus = "active";
    customer.approvedBy = req.user._id;
    customer.approvedAt = now;
    customer.statusUpdatedAt = now;
    customer.rejectedReason = "";
    await customer.save();

    const updated = await userModel
      .findById(customer._id)
      .select("-password")
      .populate("customerGroup", "name slug isDefault isActive requiresApproval")
      .populate("requestedCustomerGroup", "name slug")
      .populate("approvedBy", "name email");

    return res.status(200).json({
      success: true,
      message: `Customer approved and assigned to ${group.name}`,
      customer: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to approve customer",
    });
  }
}

async function rejectCustomer(req, res) {
  try {
    const { id } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid customer ID" });
    }

    const customer = await userModel.findOne({
      _id: id,
      systemRole: "customer",
    });
    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    customer.accountStatus = "rejected";
    customer.rejectedReason = String(reason).trim();
    customer.statusUpdatedAt = new Date();
    await customer.save();

    const updated = await userModel
      .findById(customer._id)
      .select("-password")
      .populate("customerGroup", "name slug")
      .populate("requestedCustomerGroup", "name slug");

    return res.status(200).json({
      success: true,
      message: "Customer application rejected",
      customer: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to reject customer",
    });
  }
}

async function updateCustomerStatus(req, res) {
  try {
    const { id } = req.params;
    const { accountStatus } = req.body || {};

    if (!["active", "suspended", "rejected"].includes(accountStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid account status",
      });
    }

    const customer = await userModel.findOne({
      _id: id,
      systemRole: "customer",
    });
    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }

    customer.accountStatus = accountStatus;
    customer.statusUpdatedAt = new Date();
    if (accountStatus === "active" && !customer.approvedAt) {
      customer.approvedAt = new Date();
      customer.approvedBy = req.user._id;
    }
    await customer.save();

    const updated = await userModel
      .findById(customer._id)
      .select("-password")
      .populate("customerGroup", "name slug")
      .populate("requestedCustomerGroup", "name slug");

    return res.status(200).json({
      success: true,
      message: `Customer status updated to ${accountStatus}`,
      customer: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update customer status",
    });
  }
}

async function assignCustomerGroup(req, res) {
  try {
    const { id } = req.params;
    const { customerGroupId } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(customerGroupId)
    ) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid customer or group ID" });
    }

    const [customer, group] = await Promise.all([
      userModel.findOne({ _id: id, systemRole: "customer" }),
      CustomerGroup.findOne({ _id: customerGroupId, isActive: true }),
    ]);

    if (!customer) {
      return res
        .status(404)
        .json({ success: false, message: "Customer not found" });
    }
    if (!group) {
      return res.status(400).json({
        success: false,
        message: "Selected customer group does not exist or is inactive",
      });
    }

    customer.customerGroup = group._id;
    customer.statusUpdatedAt = new Date();
    await customer.save();

    const updated = await userModel
      .findById(customer._id)
      .select("-password")
      .populate("customerGroup", "name slug")
      .populate("requestedCustomerGroup", "name slug");

    return res.status(200).json({
      success: true,
      message: `Customer assigned to ${group.name}`,
      customer: updated,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to assign customer group",
    });
  }
}

module.exports = {
  getAllCustomers,
  getCustomerById,
  approveCustomer,
  rejectCustomer,
  updateCustomerStatus,
  assignCustomerGroup,
};
