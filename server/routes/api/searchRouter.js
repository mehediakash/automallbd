const express = require("express");
const { searchProducts } = require("../../Controller/searchController");
const { authenticate } = require("../../middleware/authMiddleware");

const _ = express.Router();

// Search products route (optional JWT awareness for customer pricing)
_.get("/search", authenticate, searchProducts);

module.exports = _;
