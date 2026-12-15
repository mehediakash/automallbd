const express = require("express");
const _ = express.Router();

const {
  uploadProduct,
  getAllProduct,
  editProduct,
  deleteProduct,
  getproduct,
  getProductGroupPricing,
  updateProductGroupPricing,
  getProductGroupMOQ,
  updateProductGroupMOQ,
} = require("../../Controller/ProductController");
const {
  authenticate,
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

// Public product browsing (optional JWT awareness)
_.get("/allproduct", authenticate, getAllProduct);
_.get("/singelproduct/:id", authenticate, getproduct);

// Protected Admin product management
_.post("/uploadProduct", requireAuth, requireAdmin, uploadProduct);
_.put("/editProduct/:id", requireAuth, requireAdmin, editProduct);
_.delete("/deleteProduct/:id", requireAuth, requireAdmin, deleteProduct);
_.delete("/removeImage/:id", requireAuth, requireAdmin, deleteProduct);

// Protected Admin product-specific group pricing & MOQ overrides
_.get("/:id/group-pricing", requireAuth, requireAdmin, getProductGroupPricing);
_.put("/:id/group-pricing", requireAuth, requireAdmin, updateProductGroupPricing);
_.get("/:id/group-moq", requireAuth, requireAdmin, getProductGroupMOQ);
_.put("/:id/group-moq", requireAuth, requireAdmin, updateProductGroupMOQ);

module.exports = _;
