const mongoose = require("mongoose");
const { Schema } = mongoose;

const user = new Schema(
  {
    name: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: [true, "Password is required"],
    },
    phone: {
      type: String,
      trim: true,
    },
    systemRole: {
      type: String,
      enum: ["admin", "staff", "customer", "aklogicAdmin"],
    },
    // Preserved for backward compatibility with existing admin documents
    role: {
      type: String,
    },
    customerGroup: {
      type: Schema.Types.ObjectId,
      ref: "CustomerGroup",
      default: null,
    },
    requestedCustomerGroup: {
      type: Schema.Types.ObjectId,
      ref: "CustomerGroup",
      default: null,
    },
    accountStatus: {
      type: String,
      enum: ["active", "pending", "rejected", "suspended"],
      default: "active",
    },
    businessName: {
      type: String,
      trim: true,
    },
    contactPerson: {
      type: String,
      trim: true,
    },
    businessType: {
      type: String,
      trim: true,
    },
    businessAddress: {
      type: String,
      trim: true,
    },
    businessCity: {
      type: String,
      trim: true,
    },
    businessDistrict: {
      type: String,
      trim: true,
    },
    tradeLicenseNumber: {
      type: String,
      trim: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    approvedAt: {
      type: Date,
      default: null,
    },
    rejectedReason: {
      type: String,
      default: "",
      trim: true,
    },
    statusUpdatedAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("User", user);