const express = require("express");
const _ = express.Router();
const {
  getPublicCustomerGroups,
  getAllCustomerGroups,
  createCustomerGroup,
  updateCustomerGroup,
  toggleCustomerGroupStatus,
  updateGroupPricing,
  updateGroupMOQ,
} = require("../../Controller/customerGroupController");
const {
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

// Public endpoint for registration group dropdown
_.get("/public", getPublicCustomerGroups);

// Admin-protected group management, pricing & MOQ configuration
_.get("/", requireAuth, requireAdmin, getAllCustomerGroups);
_.post("/", requireAuth, requireAdmin, createCustomerGroup);
_.put("/:id", requireAuth, requireAdmin, updateCustomerGroup);
_.patch("/:id/toggle", requireAuth, requireAdmin, toggleCustomerGroupStatus);
_.patch("/:id/pricing", requireAuth, requireAdmin, updateGroupPricing);
_.patch("/:id/moq", requireAuth, requireAdmin, updateGroupMOQ);

module.exports = _;
