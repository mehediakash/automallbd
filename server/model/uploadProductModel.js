const mongoose = require("mongoose");
const { Schema } = mongoose;

const uploadProduct = new Schema({
  title: {
    type: String,
    require: true,
  },
  details: {
    type: String,
    require: [true, "details is require"],
  },
  price: {
    type: Number,
    require: [true, "price is require"],
  },
  discountPrice: {
    type: Number,
  },
  description: {
    type: String,
    require: [true, "description is require"],
  },
  color: [
    {
      type: String,
    },
  ],
  size: [
    {
      type: String,
    },
  ],
  photo: [
    {
      type: String,
    },
  ],
  photoPublicIds: [
    {
      type: String,
    },
  ],
  category: {
    type: Schema.Types.ObjectId,
    ref: "Category",
  },
  subCategory: {
    type: Schema.Types.ObjectId,
    ref: "SubCategory",
  },
  brand: {
    type: Schema.Types.ObjectId,
    ref: "Brand",
  },
  groupPricing: [
    {
      customerGroup: {
        type: Schema.Types.ObjectId,
        ref: "CustomerGroup",
        required: true,
      },
      customPrice: {
        type: Number,
        required: true,
        min: [0, "Custom price cannot be negative"],
      },
      isActive: {
        type: Boolean,
        default: true,
      },
    },
  ],
  groupMOQ: [
    {
      customerGroup: {
        type: Schema.Types.ObjectId,
        ref: "CustomerGroup",
        required: true,
      },
      moq: {
        type: Number,
        required: true,
        min: [1, "MOQ must be at least 1"],
      },
      isActive: {
        type: Boolean,
        default: true,
      },
    },
  ],
});

module.exports = mongoose.model("Product", uploadProduct);
