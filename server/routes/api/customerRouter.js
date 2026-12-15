const express = require("express");
const _ = express.Router();
const {
  getAllCustomers,
  getCustomerById,
  approveCustomer,
  rejectCustomer,
  updateCustomerStatus,
  assignCustomerGroup,
} = require("../../Controller/customerController");
const {
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

// All customer management routes require Admin authentication
_.use(requireAuth, requireAdmin);

_.get("/", getAllCustomers);
_.get("/:id", getCustomerById);
_.patch("/:id/approve", approveCustomer);
_.patch("/:id/reject", rejectCustomer);
_.patch("/:id/status", updateCustomerStatus);
_.patch("/:id/group", assignCustomerGroup);

module.exports = _;
