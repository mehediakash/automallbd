const express = require("express");
const {
  createOrder,
  getAllOrder,
  editOrder,
  deleteOrder,
  getBrandById,
} = require("../../Controller/OrderController");
const {
  authenticate,
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");
const _ = express.Router();

// Public guest checkout (optional JWT awareness)
_.post("/createOrder", authenticate, createOrder);

// Protected Admin order management
_.get("/getOrder", requireAuth, requireAdmin, getAllOrder);
_.get("/getOrder/:id", requireAuth, requireAdmin, getBrandById);
_.put("/editOrder/:id", requireAuth, requireAdmin, editOrder);
_.delete("/deleteOrder/:id", requireAuth, requireAdmin, deleteOrder);

module.exports = _;