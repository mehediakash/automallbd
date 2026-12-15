const express = require("express");
const _ = express.Router();
const {
  validateCart,
  previewProductPricing,
  bulkUpdateGroupPricingAndMOQ,
} = require("../../Controller/pricingController");
const {
  authenticate,
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

// Public/optional-auth cart validation for both guests and logged-in customers
_.post("/validate-cart", authenticate, validateCart);

// Admin-protected pricing preview & bulk management
_.post("/preview", requireAuth, requireAdmin, previewProductPricing);
_.post("/bulk-update", requireAuth, requireAdmin, bulkUpdateGroupPricingAndMOQ);

module.exports = _;
