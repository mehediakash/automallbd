import React, { useState } from "react";
import { Select, InputNumber, Button, Switch, Table, Tag, Space, message } from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";

/**
 * Reusable Admin editor for Product-Specific Group Custom Pricing and Group MOQ.
 */
const GroupPricingMoqEditor = ({
  regularPrice,
  groups = [],
  groupPricing = [],
  onChangeGroupPricing,
  groupMOQ = [],
  onChangeGroupMOQ,
}) => {
  const [selectedPriceGroup, setSelectedPriceGroup] = useState(undefined);
  const [customPriceInput, setCustomPriceInput] = useState(null);

  const [selectedMoqGroup, setSelectedMoqGroup] = useState(undefined);
  const [moqInput, setMoqInput] = useState(1);

  const activeGroups = groups.filter((g) => g.isActive !== false);

  const getGroupName = (groupRef) => {
    const id = String(groupRef?._id || groupRef || "");
    const found = groups.find((g) => String(g._id) === id);
    return found?.name || groupRef?.name || "Unknown Group";
  };

  // --- Custom Pricing Handlers ---
  const handleAddPricing = () => {
    if (!selectedPriceGroup) {
      message.warning("Select a customer group first");
      return;
    }
    if (customPriceInput === null || customPriceInput === undefined || Number(customPriceInput) < 0) {
      message.warning("Enter a valid non-negative custom price");
      return;
    }
    const exists = groupPricing.some(
      (e) => String(e.customerGroup?._id || e.customerGroup) === String(selectedPriceGroup)
    );
    if (exists) {
      message.warning("This customer group already has a custom price entry");
      return;
    }

    onChangeGroupPricing([
      ...groupPricing,
      {
        customerGroup: selectedPriceGroup,
        customPrice: Number(customPriceInput),
        isActive: true,
      },
    ]);
    setSelectedPriceGroup(undefined);
    setCustomPriceInput(null);
  };

  const handleUpdatePricingField = (groupId, field, value) => {
    onChangeGroupPricing(
      groupPricing.map((item) =>
        String(item.customerGroup?._id || item.customerGroup) === String(groupId)
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const handleRemovePricing = (groupId) => {
    onChangeGroupPricing(
      groupPricing.filter(
        (item) => String(item.customerGroup?._id || item.customerGroup) !== String(groupId)
      )
    );
  };

  // --- Group MOQ Handlers ---
  const handleAddMoq = () => {
    if (!selectedMoqGroup) {
      message.warning("Select a customer group first");
      return;
    }
    const val = Number(moqInput);
    if (!Number.isInteger(val) || val < 1) {
      message.warning("Enter a valid positive integer MOQ (>= 1)");
      return;
    }
    const exists = groupMOQ.some(
      (e) => String(e.customerGroup?._id || e.customerGroup) === String(selectedMoqGroup)
    );
    if (exists) {
      message.warning("This customer group already has an MOQ entry");
      return;
    }

    onChangeGroupMOQ([
      ...groupMOQ,
      {
        customerGroup: selectedMoqGroup,
        moq: val,
        isActive: true,
      },
    ]);
    setSelectedMoqGroup(undefined);
    setMoqInput(1);
  };

  const handleUpdateMoqField = (groupId, field, value) => {
    onChangeGroupMOQ(
      groupMOQ.map((item) =>
        String(item.customerGroup?._id || item.customerGroup) === String(groupId)
          ? { ...item, [field]: value }
          : item
      )
    );
  };

  const handleRemoveMoq = (groupId) => {
    onChangeGroupMOQ(
      groupMOQ.filter(
        (item) => String(item.customerGroup?._id || item.customerGroup) !== String(groupId)
      )
    );
  };

  return (
    <div className="border rounded-md p-4 my-4 bg-gray-50 space-y-6">
      <div className="flex justify-between items-center border-b pb-2">
        <h3 className="text-base font-semibold m-0">
          Customer Group Pricing & MOQ Overrides (Optional)
        </h3>
        <Tag color="blue">
          Regular Price: {regularPrice ? `${regularPrice} TK` : "Not set"}
        </Tag>
      </div>

      {/* Product-Specific Group Custom Pricing */}
      <div>
        <h4 className="text-sm font-medium mb-2">
          Product-Specific Custom Group Prices
        </h4>
        <Space wrap className="mb-3">
          <Select
            placeholder="Select Customer Group"
            style={{ width: 210 }}
            value={selectedPriceGroup}
            onChange={setSelectedPriceGroup}
            options={activeGroups.map((g) => ({ label: g.name, value: g._id }))}
          />
          <InputNumber
            placeholder="Custom Price (TK)"
            min={0}
            value={customPriceInput}
            onChange={setCustomPriceInput}
            style={{ width: 150 }}
          />
          <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddPricing}>
            Add Custom Price
          </Button>
        </Space>

        {groupPricing.length > 0 && (
          <Table
            size="small"
            pagination={false}
            rowKey={(r) => String(r.customerGroup?._id || r.customerGroup)}
            dataSource={groupPricing}
            columns={[
              {
                title: "Customer Group",
                render: (_, r) => <Tag color="geekblue">{getGroupName(r.customerGroup)}</Tag>,
              },
              {
                title: "Custom Price (TK)",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <InputNumber
                      min={0}
                      value={r.customPrice}
                      onChange={(val) =>
                        handleUpdatePricingField(gid, "customPrice", val ?? 0)
                      }
                    />
                  );
                },
              },
              {
                title: "Enabled",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <Switch
                      checked={r.isActive !== false}
                      onChange={(checked) =>
                        handleUpdatePricingField(gid, "isActive", checked)
                      }
                    />
                  );
                },
              },
              {
                title: "Remove",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <Button
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemovePricing(gid)}
                    />
                  );
                },
              },
            ]}
          />
        )}
      </div>

      {/* Product-Specific Group MOQ */}
      <div className="border-t pt-4">
        <h4 className="text-sm font-medium mb-2">
          Product-Specific Group MOQ Overrides
        </h4>
        <Space wrap className="mb-3">
          <Select
            placeholder="Select Customer Group"
            style={{ width: 210 }}
            value={selectedMoqGroup}
            onChange={setSelectedMoqGroup}
            options={activeGroups.map((g) => ({ label: g.name, value: g._id }))}
          />
          <InputNumber
            placeholder="MOQ"
            min={1}
            precision={0}
            value={moqInput}
            onChange={setMoqInput}
            style={{ width: 120 }}
          />
          <Button type="dashed" icon={<PlusOutlined />} onClick={handleAddMoq}>
            Add Group MOQ
          </Button>
        </Space>

        {groupMOQ.length > 0 && (
          <Table
            size="small"
            pagination={false}
            rowKey={(r) => String(r.customerGroup?._id || r.customerGroup)}
            dataSource={groupMOQ}
            columns={[
              {
                title: "Customer Group",
                render: (_, r) => <Tag color="purple">{getGroupName(r.customerGroup)}</Tag>,
              },
              {
                title: "MOQ Qty",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <InputNumber
                      min={1}
                      precision={0}
                      value={r.moq}
                      onChange={(val) =>
                        handleUpdateMoqField(gid, "moq", val || 1)
                      }
                    />
                  );
                },
              },
              {
                title: "Enabled",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <Switch
                      checked={r.isActive !== false}
                      onChange={(checked) =>
                        handleUpdateMoqField(gid, "isActive", checked)
                      }
                    />
                  );
                },
              },
              {
                title: "Remove",
                render: (_, r) => {
                  const gid = String(r.customerGroup?._id || r.customerGroup);
                  return (
                    <Button
                      size="small"
                      danger
                      icon={<DeleteOutlined />}
                      onClick={() => handleRemoveMoq(gid)}
                    />
                  );
                },
              },
            ]}
          />
        )}
      </div>
    </div>
  );
};

export default GroupPricingMoqEditor;
