const CustomerGroup = require("../model/customerGroupModel");
const userModel = require("../model/userModel");

function toSlug(name) {
  return String(name)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

async function getPublicCustomerGroups(req, res) {
  try {
    const groups = await CustomerGroup.find({ isActive: true })
      .select("name slug description isDefault requiresApproval")
      .sort({ isDefault: -1, name: 1 });

    return res.status(200).json({
      success: true,
      groups,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load customer groups",
    });
  }
}

async function getAllCustomerGroups(req, res) {
  try {
    const groups = await CustomerGroup.find().sort({ isDefault: -1, name: 1 });
    const counts = await userModel.aggregate([
      { $match: { systemRole: "customer", customerGroup: { $ne: null } } },
      { $group: { _id: "$customerGroup", count: { $sum: 1 } } },
    ]);

    const countMap = {};
    for (const item of counts) {
      countMap[String(item._id)] = item.count;
    }

    const enriched = groups.map((g) => ({
      ...g.toObject(),
      customerCount: countMap[String(g._id)] || 0,
    }));

    return res.status(200).json({
      success: true,
      groups: enriched,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to load customer groups",
    });
  }
}

async function createCustomerGroup(req, res) {
  try {
    const {
      name,
      slug,
      description = "",
      requiresApproval = true,
      defaultDiscountType = "none",
      defaultDiscountValue = 0,
      pricingEnabled = false,
      defaultMOQ = 1,
      moqEnabled = false,
    } = req.body || {};

    if (!name || !String(name).trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Group name is required" });
    }

    if (!["percentage", "none"].includes(defaultDiscountType)) {
      return res.status(400).json({
        success: false,
        message: "defaultDiscountType must be 'percentage' or 'none'",
      });
    }

    const pct = Number(defaultDiscountValue);
    if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
      return res.status(400).json({
        success: false,
        message: "defaultDiscountValue must be between 0 and 100",
      });
    }

    const moqNum = Number(defaultMOQ);
    if (!Number.isInteger(moqNum) || moqNum < 1) {
      return res.status(400).json({
        success: false,
        message: "defaultMOQ must be a positive integer (>= 1)",
      });
    }

    const normalizedName = String(name).trim();
    const normalizedSlug = slug ? toSlug(slug) : toSlug(normalizedName);

    const existing = await CustomerGroup.findOne({
      $or: [{ name: normalizedName }, { slug: normalizedSlug }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A customer group with this name or slug already exists",
      });
    }

    const group = await CustomerGroup.create({
      name: normalizedName,
      slug: normalizedSlug,
      description: String(description).trim(),
      isDefault: false,
      isActive: true,
      requiresApproval: Boolean(requiresApproval),
      defaultDiscountType,
      defaultDiscountValue:
        defaultDiscountType === "none"
          ? 0
          : Math.round((pct + Number.EPSILON) * 100) / 100,
      pricingEnabled: Boolean(pricingEnabled),
      defaultMOQ: moqNum,
      moqEnabled: Boolean(moqEnabled),
    });

    return res.status(201).json({
      success: true,
      message: "Customer group created successfully",
      group,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to create customer group",
    });
  }
}

async function updateCustomerGroup(req, res) {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      requiresApproval,
      isActive,
      defaultDiscountType,
      defaultDiscountValue,
      pricingEnabled,
      defaultMOQ,
      moqEnabled,
    } = req.body || {};

    const group = await CustomerGroup.findById(id);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    if (group.isDefault && isActive === false) {
      return res.status(400).json({
        success: false,
        message: "Default Retail Customer group cannot be deactivated",
      });
    }

    if (
      defaultDiscountType !== undefined &&
      !["percentage", "none"].includes(defaultDiscountType)
    ) {
      return res.status(400).json({
        success: false,
        message: "defaultDiscountType must be 'percentage' or 'none'",
      });
    }

    if (defaultDiscountValue !== undefined) {
      const pct = Number(defaultDiscountValue);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return res.status(400).json({
          success: false,
          message: "defaultDiscountValue must be between 0 and 100",
        });
      }
      group.defaultDiscountValue =
        Math.round((pct + Number.EPSILON) * 100) / 100;
    }

    if (defaultMOQ !== undefined) {
      const moqNum = Number(defaultMOQ);
      if (!Number.isInteger(moqNum) || moqNum < 1) {
        return res.status(400).json({
          success: false,
          message: "defaultMOQ must be a positive integer (>= 1)",
        });
      }
      group.defaultMOQ = moqNum;
    }

    if (name !== undefined && String(name).trim()) {
      group.name = String(name).trim();
    }
    if (description !== undefined) {
      group.description = String(description).trim();
    }
    if (requiresApproval !== undefined && !group.isDefault) {
      group.requiresApproval = Boolean(requiresApproval);
    }
    if (isActive !== undefined && !group.isDefault) {
      group.isActive = Boolean(isActive);
    }
    if (defaultDiscountType !== undefined) {
      group.defaultDiscountType = defaultDiscountType;
      if (defaultDiscountType === "none" && defaultDiscountValue === undefined) {
        group.defaultDiscountValue = 0;
      }
    }
    if (pricingEnabled !== undefined) {
      group.pricingEnabled = Boolean(pricingEnabled);
    }
    if (moqEnabled !== undefined) {
      group.moqEnabled = Boolean(moqEnabled);
    }

    await group.save();

    return res.status(200).json({
      success: true,
      message: "Customer group updated successfully",
      group,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update customer group",
    });
  }
}

async function toggleCustomerGroupStatus(req, res) {
  try {
    const { id } = req.params;
    const group = await CustomerGroup.findById(id);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    if (group.isDefault) {
      return res.status(400).json({
        success: false,
        message: "Default Retail Customer group cannot be deactivated",
      });
    }

    group.isActive = !group.isActive;
    await group.save();

    return res.status(200).json({
      success: true,
      message: `Customer group ${group.isActive ? "activated" : "deactivated"}`,
      group,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to toggle customer group status",
    });
  }
}

async function updateGroupPricing(req, res) {
  try {
    const { id } = req.params;
    const { defaultDiscountType, defaultDiscountValue, pricingEnabled } =
      req.body || {};

    const group = await CustomerGroup.findById(id);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    if (
      defaultDiscountType !== undefined &&
      !["percentage", "none"].includes(defaultDiscountType)
    ) {
      return res.status(400).json({
        success: false,
        message: "defaultDiscountType must be 'percentage' or 'none'",
      });
    }

    if (defaultDiscountValue !== undefined) {
      const pct = Number(defaultDiscountValue);
      if (!Number.isFinite(pct) || pct < 0 || pct > 100) {
        return res.status(400).json({
          success: false,
          message: "defaultDiscountValue must be between 0 and 100",
        });
      }
      group.defaultDiscountValue = Math.round((pct + Number.EPSILON) * 100) / 100;
    }

    if (defaultDiscountType !== undefined) {
      group.defaultDiscountType = defaultDiscountType;
      if (defaultDiscountType === "none" && defaultDiscountValue === undefined) {
        group.defaultDiscountValue = 0;
      }
    }

    if (pricingEnabled !== undefined) {
      group.pricingEnabled = Boolean(pricingEnabled);
    }

    await group.save();

    return res.status(200).json({
      success: true,
      message: "Customer group pricing configuration updated",
      group,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update group pricing",
    });
  }
}

async function updateGroupMOQ(req, res) {
  try {
    const { id } = req.params;
    const { defaultMOQ, moqEnabled } = req.body || {};

    const group = await CustomerGroup.findById(id);
    if (!group) {
      return res
        .status(404)
        .json({ success: false, message: "Customer group not found" });
    }

    if (defaultMOQ !== undefined) {
      const moqNum = Number(defaultMOQ);
      if (!Number.isInteger(moqNum) || moqNum < 1) {
        return res.status(400).json({
          success: false,
          message: "defaultMOQ must be a positive integer (>= 1)",
        });
      }
      group.defaultMOQ = moqNum;
    }

    if (moqEnabled !== undefined) {
      group.moqEnabled = Boolean(moqEnabled);
    }

    await group.save();

    return res.status(200).json({
      success: true,
      message: "Customer group MOQ configuration updated",
      group,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message || "Failed to update group MOQ",
    });
  }
}

module.exports = {
  getPublicCustomerGroups,
  getAllCustomerGroups,
  createCustomerGroup,
  updateCustomerGroup,
  toggleCustomerGroupStatus,
  updateGroupPricing,
  updateGroupMOQ,
};
