const express = require("express");
const _ = express.Router();
const {
  registerCustomer,
  login,
  getMe,
  updateProfile,
} = require("../../Controller/authController.js");
const {
  requireAuth,
  requireCustomer,
} = require("../../middleware/authMiddleware.js");

_.post("/register", registerCustomer);
_.post("/login", login);
_.get("/me", requireAuth, getMe);
_.get("/profile", requireAuth, requireCustomer, getMe);
_.put("/profile", requireAuth, requireCustomer, updateProfile);

module.exports = _;