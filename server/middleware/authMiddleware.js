const jwt = require("jsonwebtoken");
const userModel = require("../model/userModel");

/**
 * Optional authentication middleware.
 * - If no Authorization header is provided, sets req.user = null and continues (guest access).
 * - If a Bearer token is provided, verifies it and loads the user from DB (excluding password).
 * - Returns HTTP 401 if a provided Bearer token is malformed, invalid, or expired.
 */
async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader) {
      req.user = null;
      return next();
    }

    if (!authHeader.startsWith("Bearer ")) {
      return res
        .status(401)
        .json({ success: false, message: "Invalid authorization header format" });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication token is missing" });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await userModel
      .findById(decoded.userId)
      .select("-password")
      .populate(
        "customerGroup",
        "name slug isDefault isActive requiresApproval defaultDiscountType defaultDiscountValue pricingEnabled defaultMOQ moqEnabled"
      )
      .populate("requestedCustomerGroup", "name slug");

    if (!user || user.isActive === false) {
      return res
        .status(401)
        .json({ success: false, message: "User not found or account inactive" });
    }

    req.user = user;
    return next();
  } catch (error) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid or expired token" });
  }
}

/**
 * Requires a valid authenticated user. Returns HTTP 401 for unauthenticated requests.
 * Works both standalone and when chained after `authenticate`.
 */
function requireAuth(req, res, next) {
  if (req.user) {
    return next();
  }

  return authenticate(req, res, () => {
    if (!req.user) {
      return res
        .status(401)
        .json({ success: false, message: "Authentication required" });
    }
    return next();
  });
}

/**
 * Requires authenticated user with Admin privileges (verified from DB, never frontend).
 */
function requireAdmin(req, res, next) {
  if (!req.user) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }

  const effectiveRole = req.user.systemRole || req.user.role;
  if (effectiveRole !== "admin" && effectiveRole !== "aklogicAdmin") {
    return res
      .status(403)
      .json({ success: false, message: "Forbidden: Admin access required" });
  }

  return next();
}

/**
 * Requires an authenticated, active Customer account.
 * Keeps Customer authorization separate from Admin/Staff and blocks pending/rejected/suspended users.
 */
function requireCustomer(req, res, next) {
  if (!req.user) {
    return res
      .status(401)
      .json({ success: false, message: "Authentication required" });
  }

  const effectiveRole = req.user.systemRole || req.user.role;
  if (effectiveRole !== "customer") {
    return res
      .status(403)
      .json({ success: false, message: "Forbidden: Customer account required" });
  }

  if (req.user.accountStatus !== "active") {
    return res.status(403).json({
      success: false,
      message: `Account is ${req.user.accountStatus}. Active account status required.`,
      accountStatus: req.user.accountStatus,
    });
  }

  return next();
}

module.exports = {
  authenticate,
  requireAuth,
  requireAdmin,
  requireCustomer,
};
