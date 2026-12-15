import React, { useEffect, useState } from "react";
import {
  Tabs,
  Card,
  Select,
  Button,
  Descriptions,
  Tag,
  Table,
  InputNumber,
  Switch,
  Checkbox,
  Modal,
  Alert,
  message,
} from "antd";
import { DollarOutlined, EyeOutlined, ThunderboltOutlined } from "@ant-design/icons";
import axios from "../Components/Axios";

const PricingManagement = () => {
  const [products, setProducts] = useState([]);
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(false);

  // Preview state
  const [previewProductId, setPreviewProductId] = useState(undefined);
  const [previewGroupId, setPreviewGroupId] = useState(undefined);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewData, setPreviewData] = useState(null);

  // Bulk update state
  const [selectedRowKeys, setSelectedRowKeys] = useState([]);
  const [bulkGroupId, setBulkGroupId] = useState(undefined);
  const [applyPricing, setApplyPricing] = useState(false);
  const [bulkCustomPrice, setBulkCustomPrice] = useState(null);
  const [bulkCustomPriceActive, setBulkCustomPriceActive] = useState(true);
  const [applyMoq, setApplyMoq] = useState(false);
  const [bulkMoq, setBulkMoq] = useState(1);
  const [bulkMoqActive, setBulkMoqActive] = useState(true);
  const [bulkResult, setBulkResult] = useState(null);
  const [bulkLoading, setBulkLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const [prodRes, grpRes] = await Promise.all([
        axios.get("/product/allproduct"),
        axios.get("/customer-groups"),
      ]);
      setProducts(prodRes.data.data || []);
      setGroups(grpRes.data.groups || []);
    } catch (error) {
      message.error("Failed to load products or customer groups");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRunPreview = async () => {
    if (!previewProductId || !previewGroupId) {
      message.warning("Please select both a product and a customer group");
      return;
    }
    setPreviewLoading(true);
    try {
      const { data } = await axios.post("/pricing/preview", {
        productId: previewProductId,
        customerGroupId: previewGroupId,
      });
      setPreviewData(data.preview);
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to generate preview");
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleBulkSubmit = () => {
    if (selectedRowKeys.length === 0) {
      message.warning("Please select at least one product");
      return;
    }
    if (!bulkGroupId) {
      message.warning("Please select a customer group");
      return;
    }
    if (!applyPricing && !applyMoq) {
      message.warning("Please enable Custom Price and/or MOQ update");
      return;
    }
    if (applyPricing && (bulkCustomPrice === null || bulkCustomPrice < 0)) {
      message.warning("Enter a valid non-negative custom price");
      return;
    }
    if (applyMoq && (!Number.isInteger(Number(bulkMoq)) || Number(bulkMoq) < 1)) {
      message.warning("Enter a valid positive integer MOQ (>= 1)");
      return;
    }

    const targetGroup = groups.find((g) => g._id === bulkGroupId);
    Modal.confirm({
      title: "Confirm Bulk Group Update",
      content: (
        <div>
          <p>
            Apply updates to <strong>{selectedRowKeys.length}</strong> selected
            product(s) for group <strong>{targetGroup?.name}</strong>?
          </p>
          {applyPricing && (
            <p>
              • Custom Price: <strong>{bulkCustomPrice} TK</strong> (
              {bulkCustomPriceActive ? "Enabled" : "Disabled"})
            </p>
          )}
          {applyMoq && (
            <p>
              • MOQ: <strong>{bulkMoq}</strong> (
              {bulkMoqActive ? "Enabled" : "Disabled"})
            </p>
          )}
        </div>
      ),
      okText: "Apply Bulk Update",
      onOk: async () => {
        setBulkLoading(true);
        setBulkResult(null);
        try {
          const { data } = await axios.post("/pricing/bulk-update", {
            productIds: selectedRowKeys,
            customerGroupId: bulkGroupId,
            applyPricing,
            customPrice: bulkCustomPrice,
            customPriceActive: bulkCustomPriceActive,
            applyMoq,
            moq: bulkMoq,
            moqActive: bulkMoqActive,
          });
          setBulkResult(data);
          message.success(data.message);
          loadData();
        } catch (error) {
          message.error(error.response?.data?.message || "Bulk update failed");
        } finally {
          setBulkLoading(false);
        }
      },
    });
  };

  const tabItems = [
    {
      key: "preview",
      label: (
        <span>
          <EyeOutlined /> Pricing & MOQ Preview
        </span>
      ),
      children: (
        <Card title="Live Backend Pricing & MOQ Preview">
          <div className="flex flex-wrap gap-3 mb-6">
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Select Product"
              style={{ width: 320 }}
              value={previewProductId}
              onChange={setPreviewProductId}
              options={products.map((p) => ({
                label: `${p.title} (${p.price} TK)`,
                value: p._id,
              }))}
            />
            <Select
              placeholder="Select Customer Group"
              style={{ width: 240 }}
              value={previewGroupId}
              onChange={setPreviewGroupId}
              options={groups.map((g) => ({
                label: `${g.name}${g.isActive ? "" : " (Inactive)"}`,
                value: g._id,
              }))}
            />
            <Button
              type="primary"
              icon={<EyeOutlined />}
              loading={previewLoading}
              onClick={handleRunPreview}
            >
              Preview Effective Price & MOQ
            </Button>
          </div>

          {previewData && (
            <Descriptions bordered column={{ xs: 1, sm: 2 }}>
              <Descriptions.Item label="Product">
                {previewData.productTitle}
              </Descriptions.Item>
              <Descriptions.Item label="Customer Group">
                <Tag color="blue">{previewData.customerGroupName}</Tag>
                {!previewData.groupIsActive && <Tag color="red">Inactive</Tag>}
              </Descriptions.Item>
              <Descriptions.Item label="Regular Retail Price">
                {previewData.regularPrice} TK
              </Descriptions.Item>
              <Descriptions.Item label="Group Percentage Discount">
                {previewData.pricingEnabled &&
                previewData.groupDiscountType === "percentage"
                  ? `${previewData.groupDiscountValue}%`
                  : "Disabled (0%)"}
              </Descriptions.Item>
              <Descriptions.Item label="Product Custom Price">
                {previewData.customPrice !== null ? (
                  <span>
                    {previewData.customPrice} TK{" "}
                    <Tag color={previewData.customPriceActive ? "green" : "default"}>
                      {previewData.customPriceActive ? "Enabled" : "Disabled"}
                    </Tag>
                  </span>
                ) : (
                  <span className="text-gray-400">Not configured</span>
                )}
              </Descriptions.Item>
              <Descriptions.Item label="Final Effective Price">
                <span className="text-lg font-bold text-green-700">
                  {previewData.effectivePrice} TK
                </span>
              </Descriptions.Item>
              <Descriptions.Item label="Pricing Source">
                <Tag color="geekblue">{previewData.pricingType}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Effective MOQ">
                <Tag color="purple">
                  {previewData.effectiveMoq} ({previewData.moqSource})
                </Tag>
              </Descriptions.Item>
            </Descriptions>
          )}
        </Card>
      ),
    },
    {
      key: "bulk",
      label: (
        <span>
          <ThunderboltOutlined /> Bulk Pricing & MOQ
        </span>
      ),
      children: (
        <div className="space-y-4">
          <Card title="Bulk Update Configuration">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
              <div>
                <label className="block text-sm font-medium mb-1">
                  Target Customer Group
                </label>
                <Select
                  placeholder="Select Customer Group"
                  style={{ width: "100%" }}
                  value={bulkGroupId}
                  onChange={setBulkGroupId}
                  options={groups
                    .filter((g) => g.isActive)
                    .map((g) => ({ label: g.name, value: g._id }))}
                />
              </div>

              <div className="border p-3 rounded bg-gray-50">
                <Checkbox
                  checked={applyPricing}
                  onChange={(e) => setApplyPricing(e.target.checked)}
                >
                  <strong>Apply Custom Price</strong>
                </Checkbox>
                <div className="mt-2 flex items-center gap-2">
                  <InputNumber
                    disabled={!applyPricing}
                    min={0}
                    placeholder="Price (TK)"
                    value={bulkCustomPrice}
                    onChange={setBulkCustomPrice}
                    style={{ width: 130 }}
                  />
                  <Switch
                    disabled={!applyPricing}
                    checked={bulkCustomPriceActive}
                    onChange={setBulkCustomPriceActive}
                    checkedChildren="On"
                    unCheckedChildren="Off"
                  />
                </div>
              </div>

              <div className="border p-3 rounded bg-gray-50">
                <Checkbox
                  checked={applyMoq}
                  onChange={(e) => setApplyMoq(e.target.checked)}
                >
                  <strong>Apply Group MOQ</strong>
                </Checkbox>
                <div className="mt-2 flex items-center gap-2">
                  <InputNumber
                    disabled={!applyMoq}
                    min={1}
                    precision={0}
                    placeholder="MOQ"
                    value={bulkMoq}
                    onChange={setBulkMoq}
                    style={{ width: 110 }}
                  />
                  <Switch
                    disabled={!applyMoq}
                    checked={bulkMoqActive}
                    onChange={setBulkMoqActive}
                    checkedChildren="On"
                    unCheckedChildren="Off"
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-between items-center">
              <span className="text-sm text-gray-600">
                Selected Products: <strong>{selectedRowKeys.length}</strong>
              </span>
              <Button
                type="primary"
                loading={bulkLoading}
                onClick={handleBulkSubmit}
              >
                Apply to Selected Products
              </Button>
            </div>

            {bulkResult && (
              <Alert
                className="mt-4"
                type={bulkResult.failedCount > 0 ? "warning" : "success"}
                showIcon
                message={bulkResult.message}
              />
            )}
          </Card>

          <Table
            loading={loading}
            dataSource={products}
            rowKey="_id"
            rowSelection={{
              selectedRowKeys,
              onChange: setSelectedRowKeys,
            }}
            pagination={{ pageSize: 10 }}
            columns={[
              { title: "Product", dataIndex: "title", key: "title" },
              {
                title: "Regular Price",
                dataIndex: "price",
                render: (p) => `${p} TK`,
              },
              {
                title: "Group Overrides",
                render: (_, r) => (
                  <span>
                    <Tag color="blue">{(r.groupPricing || []).length} Prices</Tag>
                    <Tag color="purple">{(r.groupMOQ || []).length} MOQs</Tag>
                  </span>
                ),
              },
            ]}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="pt-4">
      <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
        <DollarOutlined /> Pricing & MOQ Management
      </h2>
      <Tabs items={tabItems} />
    </div>
  );
};

export default PricingManagement;
