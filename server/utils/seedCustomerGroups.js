const CustomerGroup = require("../model/customerGroupModel");

const INITIAL_CUSTOMER_GROUPS = [
  {
    name: "Retail Customer",
    slug: "retail-customer",
    description: "Default retail B2C customer group with automatic approval.",
    isDefault: true,
    isActive: true,
    requiresApproval: false,
    defaultMOQ: 1,
    moqEnabled: false,
  },
  {
    name: "Retailer",
    slug: "retailer",
    description: "Retail shop partners requiring admin approval.",
    isDefault: false,
    isActive: true,
    requiresApproval: true,
    defaultMOQ: 1,
    moqEnabled: false,
  },
  {
    name: "Workshop / Mechanic",
    slug: "workshop-mechanic",
    description: "Automotive workshops and mechanics requiring admin approval.",
    isDefault: false,
    isActive: true,
    requiresApproval: true,
    defaultMOQ: 1,
    moqEnabled: false,
  },
  {
    name: "Reseller",
    slug: "reseller",
    description: "Authorized product resellers requiring admin approval.",
    isDefault: false,
    isActive: true,
    requiresApproval: true,
    defaultMOQ: 1,
    moqEnabled: false,
  },
  {
    name: "Dealer",
    slug: "dealer",
    description: "Regional dealers requiring admin approval.",
    isDefault: false,
    isActive: true,
    requiresApproval: true,
    defaultMOQ: 1,
    moqEnabled: true,
  },
  {
    name: "Distributor",
    slug: "distributor",
    description: "Large-scale wholesale distributors requiring admin approval.",
    isDefault: false,
    isActive: true,
    requiresApproval: true,
    defaultMOQ: 1,
    moqEnabled: true,
  },
];

/**
 * Safely seeds initial customer groups without creating duplicates
 * or overwriting existing admin-configured group settings.
 */
async function seedCustomerGroups() {
  try {
    for (const groupData of INITIAL_CUSTOMER_GROUPS) {
      const existing = await CustomerGroup.findOne({ slug: groupData.slug });
      if (!existing) {
        await CustomerGroup.create(groupData);
      }
    }
  } catch (error) {
    console.error("CustomerGroup seeding warning:", error.message);
  }
}

module.exports = { seedCustomerGroups, INITIAL_CUSTOMER_GROUPS };
