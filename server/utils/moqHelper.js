const { isEligibleCustomer } = require("./pricingHelper");

/**
 * Resolve effective Minimum Order Quantity (MOQ) for a product and caller.
 * Priority:
 * 1. Product-specific active MOQ for the customer's approved active group
 * 2. Customer group's defaultMOQ (if moqEnabled is true)
 * 3. Default MOQ = 1
 */
function resolveProductMOQ(product, user) {
  if (!isEligibleCustomer(user)) {
    return {
      moq: 1,
      moqSource: "default",
      appliedCustomerGroup: null,
    };
  }

  const group = user.customerGroup;
  const groupIdStr = String(group._id || group);
  const appliedGroupMeta = {
    _id: group._id || group,
    name: group.name || "Customer",
    slug: group.slug || "",
  };

  // 1. Product-specific group MOQ override (must be active and valid positive integer)
  const moqOverrides = Array.isArray(product?.groupMOQ) ? product.groupMOQ : [];
  const productOverride = moqOverrides.find((entry) => {
    const entryGroupId = String(
      entry?.customerGroup?._id || entry?.customerGroup || ""
    );
    return (
      entryGroupId === groupIdStr &&
      entry.isActive !== false &&
      Number.isInteger(Number(entry.moq)) &&
      Number(entry.moq) >= 1
    );
  });

  if (productOverride) {
    return {
      moq: Number(productOverride.moq),
      moqSource: "product_override",
      appliedCustomerGroup: appliedGroupMeta,
    };
  }

  // 2. Group-level default MOQ
  const groupDefaultMoq = Number(group.defaultMOQ);
  if (
    group.moqEnabled === true &&
    Number.isInteger(groupDefaultMoq) &&
    groupDefaultMoq >= 1
  ) {
    return {
      moq: groupDefaultMoq,
      moqSource: "group_default",
      appliedCustomerGroup: appliedGroupMeta,
    };
  }

  // 3. Fallback default = 1
  return {
    moq: 1,
    moqSource: "default",
    appliedCustomerGroup: appliedGroupMeta,
  };
}

/**
 * Validate requested quantity against resolved MOQ for a single product line.
 */
function validateLineItemMOQ(product, requestedQuantity, user) {
  const qty = Number(requestedQuantity);
  const resolved = resolveProductMOQ(product, user);

  if (!Number.isInteger(qty) || qty < 1) {
    return {
      valid: false,
      moq: resolved.moq,
      moqSource: resolved.moqSource,
      message: "Quantity must be a positive whole number.",
    };
  }

  if (qty < resolved.moq) {
    return {
      valid: false,
      moq: resolved.moq,
      moqSource: resolved.moqSource,
      message: `Minimum order quantity for "${product?.title || "this product"}" is ${resolved.moq}.`,
    };
  }

  return {
    valid: true,
    moq: resolved.moq,
    moqSource: resolved.moqSource,
    message: null,
  };
}

module.exports = {
  resolveProductMOQ,
  validateLineItemMOQ,
};
