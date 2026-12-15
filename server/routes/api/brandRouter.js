const express = require("express");
const {
  createBrand,
  getAllBrands,
  getBrandById,
  deleteBrand,
  editBrand,
} = require("../../Controller/BrandContoller");
const {
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");
const _ = express.Router();

// Public brand browsing
_.get("/all", getAllBrands);
_.get("/getby/:id", getBrandById);

// Protected Admin brand management
_.post("/create", requireAuth, requireAdmin, createBrand);
_.put("/edit/:id", requireAuth, requireAdmin, editBrand);
_.delete("/delete/:id", requireAuth, requireAdmin, deleteBrand);

module.exports = _;