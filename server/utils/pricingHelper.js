/**
 * Centralized Dynamic Customer Group Pricing Service
 * Single source of truth for all customer/guest price resolution.
 */

function roundCurrency(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return 0;
  return Math.round((num + Number.EPSILON) * 100) / 100;
}

function isAdminUser(user) {
  if (!user) return false;
  const role = user.systemRole || user.role;
  return role === "admin" || role === "aklogicAdmin";
}

function isEligibleCustomer(user) {
  if (!user) return false;
  const role = user.systemRole || user.role;
  if (role !== "customer") return false;
  if (user.isActive === false) return false;
  if (user.accountStatus !== "active") return false;
  if (!user.customerGroup || user.customerGroup.isActive === false) return false;
  return true;
}

/**
 * Resolve effective price for a single product and caller.
 * Priority:
 * 1. Pending/rejected/suspended/guest -> regular product.price
 * 2. Active customer with assigned CustomerGroup:
 *    a) Product-specific customPrice for that CustomerGroup
 *    b) Group default percentage discount (if pricingEnabled && defaultDiscountType === "percentage")
 *    c) Regular product.price
 */
function resolveProductPrice(product, user) {
  const regularPrice = roundCurrency(product?.price || 0);

  if (!isEligibleCustomer(user)) {
    return {
      regularPrice,
      customerPrice: regularPrice,
      appliedCustomerGroup: null,
      pricingType: "retail",
      discountPercent: 0,
    };
  }

  const group = user.customerGroup;
  const groupIdStr = String(group._id || group);
  const appliedGroupMeta = {
    _id: group._id || group,
    name: group.name || "Customer",
    slug: group.slug || "",
  };

  // 1. Check product-specific group custom price override
  const overrides = Array.isArray(product?.groupPricing)
    ? product.groupPricing
    : [];
  const customEntry = overrides.find((entry) => {
    const entryGroupId = String(
      entry?.customerGroup?._id || entry?.customerGroup || ""
    );
    return (
      entryGroupId === groupIdStr &&
      entry.isActive !== false &&
      entry.customPrice !== undefined &&
      entry.customPrice !== null &&
      Number.isFinite(Number(entry.customPrice))
    );
  });

  if (customEntry) {
    return {
      regularPrice,
      customerPrice: roundCurrency(customEntry.customPrice),
      appliedCustomerGroup: appliedGroupMeta,
      pricingType: "custom",
      discountPercent: 0,
    };
  }

  // 2. Check group-level percentage discount
  const discountVal = Number(group.defaultDiscountValue || 0);
  if (
    group.pricingEnabled === true &&
    group.defaultDiscountType === "percentage" &&
    Number.isFinite(discountVal) &&
    discountVal > 0
  ) {
    const clampedPct = Math.min(100, Math.max(0, discountVal));
    const groupPrice = roundCurrency(
      regularPrice - (regularPrice * clampedPct) / 100
    );
    return {
      regularPrice,
      customerPrice: groupPrice,
      appliedCustomerGroup: appliedGroupMeta,
      pricingType: "percentage",
      discountPercent: clampedPct,
    };
  }

  // 3. Fallback to regular retail price
  return {
    regularPrice,
    customerPrice: regularPrice,
    appliedCustomerGroup: appliedGroupMeta,
    pricingType: "retail",
    discountPercent: 0,
  };
}

/**
 * Project a product document for API output.
 * Preserves existing fields (including `discountPrice` as compare-at/MRP)
 * and strips raw `groupPricing` for non-admin callers.
 */
function projectProductForUser(productDoc, user) {
  if (!productDoc) return productDoc;
  const plain =
    typeof productDoc.toObject === "function"
      ? productDoc.toObject()
      : { ...productDoc };

  const pricing = resolveProductPrice(plain, user);
  const { resolveProductMOQ } = require("./moqHelper");
  const moqInfo = resolveProductMOQ(plain, user);

  if (!isAdminUser(user)) {
    delete plain.groupPricing;
    delete plain.groupMOQ;
  }

  return {
    ...plain,
    price: pricing.customerPrice,
    regularPrice: pricing.regularPrice,
    customerPrice: pricing.customerPrice,
    appliedCustomerGroup: pricing.appliedCustomerGroup,
    pricingType: pricing.pricingType,
    effectiveMoq: moqInfo.moq,
    moqSource: moqInfo.moqSource,
  };
}

function projectProductsForUser(products, user) {
  if (!Array.isArray(products)) return [];
  return products.map((p) => projectProductForUser(p, user));
}

module.exports = {
  roundCurrency,
  isAdminUser,
  isEligibleCustomer,
  resolveProductPrice,
  projectProductForUser,
  projectProductsForUser,
};
