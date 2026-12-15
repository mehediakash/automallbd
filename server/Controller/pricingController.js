const mongoose = require("mongoose");
const uploadProductModel = require("../model/uploadProductModel");
const CustomerGroup = require("../model/customerGroupModel");
const { resolveProductPrice, roundCurrency } = require("../utils/pricingHelper");
const { resolveProductMOQ, validateLineItemMOQ } = require("../utils/moqHelper");

/**
 * POST /api/v1/pricing/validate-cart
 * Authoritatively validates cart line items for pricing and MOQ on the backend.
 */
async function validateCart(req, res) {
  try {
    const { items } = req.body || {};
    if (!Array.isArray(items)) {
      return res.status(400).json({
        success: false,
        message: "items must be an array",
      });
    }

    const validIds = items
      .map((item) => item?.productId || item?._id)
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    const products = await uploadProductModel.find({ _id: { $in: validIds } });
    const productMap = new Map(products.map((p) => [String(p._id), p]));

    let allValid = true;
    const validatedItems = items.map((item) => {
      const productId = String(item?.productId || item?._id || "");
      const quantity = Number(item?.quantity || 0);
      const product = productMap.get(productId);

      if (!product) {
        allValid = false;
        return {
          productId,
          found: false,
          quantity,
          moqValid: false,
          effectiveMoq: 1,
          moqMessage: "Product not found",
          unitPrice: 0,
          regularPrice: 0,
          subtotal: 0,
        };
      }

      const pricing = resolveProductPrice(product, req.user);
      const moqCheck = validateLineItemMOQ(product, quantity, req.user);
      if (!moqCheck.valid) {
        allValid = false;
      }

      return {
        productId,
        found: true,
        title: product.title,
        quantity,
        effectiveMoq: moqCheck.moq,
        moqSource: moqCheck.moqSource,
        moqValid: moqCheck.valid,
        moqMessage: moqCheck.message,
        unitPrice: pricing.customerPrice,
        regularPrice: pricing.regularPrice,
        pricingType: pricing.pricingType,
        appliedCustomerGroup: pricing.appliedCustomerGroup,
        subtotal: roundCurrency(pricing.customerPrice * Math.max(0, quantity)),
      };
    });

    return res.status(200).json({
      success: true,
      allValid,
      items: validatedItems,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to validate cart",
    });
  }
}

/**
 * POST /api/v1/pricing/preview (Admin)
 * Uses the exact backend resolveProductPrice & resolveProductMOQ resolvers.
 */
async function previewProductPricing(req, res) {
  try {
    const { productId, customerGroupId } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(productId) ||
      !mongoose.Types.ObjectId.isValid(customerGroupId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid productId and customerGroupId are required",
      });
    }

    const [product, group] = await Promise.all([
      uploadProductModel.findById(productId),
      CustomerGroup.findById(customerGroupId),
    ]);

    if (!product) {
      return res
        .status(404)
        .json({ success: false, message: "Product not found" });
    }
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    // Construct an active synthetic customer in the selected group so the
    // exact production resolvers execute without duplicate logic.
    const syntheticUser = {
      systemRole: "customer",
      accountStatus: "active",
      isActive: true,
      customerGroup: group,
    };

    const pricing = resolveProductPrice(product, syntheticUser);
    const moqInfo = resolveProductMOQ(product, syntheticUser);

    const customEntry = (product.groupPricing || []).find(
      (e) => String(e.customerGroup) === String(group._id)
    );
    const moqEntry = (product.groupMOQ || []).find(
      (e) => String(e.customerGroup) === String(group._id)
    );

    return res.status(200).json({
      success: true,
      preview: {
        productId: product._id,
        productTitle: product.title,
        customerGroupId: group._id,
        customerGroupName: group.name,
        groupIsActive: group.isActive,
        regularPrice: pricing.regularPrice,
        groupDiscountType: group.defaultDiscountType,
        groupDiscountValue: group.defaultDiscountValue || 0,
        pricingEnabled: Boolean(group.pricingEnabled),
        customPrice: customEntry ? customEntry.customPrice : null,
        customPriceActive: customEntry ? customEntry.isActive !== false : false,
        effectivePrice: pricing.customerPrice,
        pricingType: pricing.pricingType,
        groupDefaultMoq: group.defaultMOQ || 1,
        moqEnabled: Boolean(group.moqEnabled),
        productMoqOverride: moqEntry ? moqEntry.moq : null,
        productMoqActive: moqEntry ? moqEntry.isActive !== false : false,
        effectiveMoq: moqInfo.moq,
        moqSource: moqInfo.moqSource,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to generate pricing preview",
    });
  }
}

/**
 * POST /api/v1/pricing/bulk-update (Admin)
 * Bulk updates group-specific custom pricing and/or MOQ on selected products
 * without overwriting unrelated product fields.
 */
async function bulkUpdateGroupPricingAndMOQ(req, res) {
  try {
    const {
      productIds,
      customerGroupId,
      applyPricing = false,
      customPrice,
      customPriceActive = true,
      applyMoq = false,
      moq,
      moqActive = true,
    } = req.body || {};

    if (!Array.isArray(productIds) || productIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please select at least one product",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(customerGroupId)) {
      return res.status(400).json({
        success: false,
        message: "Valid customerGroupId is required",
      });
    }

    if (!applyPricing && !applyMoq) {
      return res.status(400).json({
        success: false,
        message: "Select at least one action (custom price or MOQ) to apply",
      });
    }

    const group = await CustomerGroup.findById(customerGroupId);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    let parsedPrice = null;
    if (applyPricing) {
      parsedPrice = Number(customPrice);
      if (
        customPrice === undefined ||
        customPrice === null ||
        customPrice === "" ||
        !Number.isFinite(parsedPrice) ||
        parsedPrice < 0
      ) {
        return res.status(400).json({
          success: false,
          message: "customPrice must be a valid non-negative number",
        });
      }
      parsedPrice = roundCurrency(parsedPrice);
    }

    let parsedMoq = null;
    if (applyMoq) {
      parsedMoq = Number(moq);
      if (!Number.isInteger(parsedMoq) || parsedMoq < 1) {
        return res.status(400).json({
          success: false,
          message: "moq must be a positive integer (>= 1)",
        });
      }
    }

    let updatedCount = 0;
    const failedItems = [];

    for (const pid of productIds) {
      if (!mongoose.Types.ObjectId.isValid(pid)) {
        failedItems.push({ productId: pid, reason: "Invalid product ID" });
        continue;
      }

      try {
        const product = await uploadProductModel.findById(pid);
        if (!product) {
          failedItems.push({ productId: pid, reason: "Product not found" });
          continue;
        }

        if (applyPricing) {
          const idx = (product.groupPricing || []).findIndex(
            (e) => String(e.customerGroup) === String(group._id)
          );
          if (idx >= 0) {
            product.groupPricing[idx].customPrice = parsedPrice;
            product.groupPricing[idx].isActive = Boolean(customPriceActive);
          } else {
            product.groupPricing.push({
              customerGroup: group._id,
              customPrice: parsedPrice,
              isActive: Boolean(customPriceActive),
            });
          }
        }

        if (applyMoq) {
          const idx = (product.groupMOQ || []).findIndex(
            (e) => String(e.customerGroup) === String(group._id)
          );
          if (idx >= 0) {
            product.groupMOQ[idx].moq = parsedMoq;
            product.groupMOQ[idx].isActive = Boolean(moqActive);
          } else {
            product.groupMOQ.push({
              customerGroup: group._id,
              moq: parsedMoq,
              isActive: Boolean(moqActive),
            });
          }
        }

        await product.save();
        updatedCount += 1;
      } catch (err) {
        failedItems.push({ productId: pid, reason: err.message });
      }
    }

    return res.status(200).json({
      success: true,
      message: `Bulk update completed: ${updatedCount} updated, ${failedItems.length} failed`,
      updatedCount,
      failedCount: failedItems.length,
      failedItems,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to run bulk update",
    });
  }
}

module.exports = {
  validateCart,
  previewProductPricing,
  bulkUpdateGroupPricingAndMOQ,
};
