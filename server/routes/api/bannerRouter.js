const express = require("express");
const {
  bannerUpload,
  editBanner,
  deleteBanner,
  getAllbanner,
  getABanner,
} = require("../../Controller/bannerController");
const {
  requireAuth,
  requireAdmin,
} = require("../../middleware/authMiddleware");

const _ = express.Router();

// Public banner browsing
_.get("/all", getAllbanner);
_.get("/banner/:id", getABanner);

// Protected Admin banner management
_.post("/upload", requireAuth, requireAdmin, bannerUpload);
_.put("/edit/:id", requireAuth, requireAdmin, editBanner);
_.delete("/delete/:id", requireAuth, requireAdmin, deleteBanner);

module.exports = _;


