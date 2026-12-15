const mongoose = require("mongoose");
const { Schema } = mongoose;

const customerGroupSchema = new Schema(
  {
    name: {
      type: String,
      required: [true, "Group name is required"],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "Group slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    requiresApproval: {
      type: Boolean,
      default: true,
    },
    defaultDiscountType: {
      type: String,
      enum: ["percentage", "none"],
      default: "none",
    },
    defaultDiscountValue: {
      type: Number,
      default: 0,
      min: [0, "Discount value cannot be negative"],
      max: [100, "Discount percentage cannot exceed 100"],
    },
    pricingEnabled: {
      type: Boolean,
      default: false,
    },
    defaultMOQ: {
      type: Number,
      default: 1,
      min: [1, "Default MOQ must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Default MOQ must be a positive integer",
      },
    },
    moqEnabled: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CustomerGroup", customerGroupSchema);
