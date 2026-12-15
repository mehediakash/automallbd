const express = require("express");
const _ = express.Router();
const {
  Createcategory,
  subCategoryController,
  DeleteCategory,
  DeleteSubcategory,
  updateCategory,
  getCategory,
  getAllCategory,
  getAllSubCategories,
  getSubCategory,
  updateSubCategory,
} = require("../../Controller/CategoryController");
const {
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

// Public category & subcategory browsing
_.get("/getCategory", getAllCategory);
_.get("/getCategory/:id", getCategory);
_.get("/getSubCategory", getAllSubCategories);
_.get("/getSubCategory/:id", getSubCategory);

// Protected Admin category & subcategory management
_.post("/createCategory", requireAuth, requireAdmin, Createcategory);
_.delete("/deleteCategory/:id", requireAuth, requireAdmin, DeleteCategory);
_.put("/UpdateCategory/:id", requireAuth, requireAdmin, updateCategory);

_.post("/subCategory", requireAuth, requireAdmin, subCategoryController);
_.delete("/deleteSubCategory/:id", requireAuth, requireAdmin, DeleteSubcategory);
_.put("/UpdateSubCategory/:id", requireAuth, requireAdmin, updateSubCategory);

module.exports = _;