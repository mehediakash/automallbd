import React, { useEffect, useState } from "react";
import {
  Tabs,
  Table,
  Input,
  Select,
  DatePicker,
  Button,
  Tag,
  Space,
  Modal,
  Drawer,
  Descriptions,
  Form,
  InputNumber,
  Switch,
  Badge,
  Popconfirm,
  message,
} from "antd";
import {
  SearchOutlined,
  EyeOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  PlusOutlined,
  EditOutlined,
} from "@ant-design/icons";
import axios from "../Components/Axios";

const { RangePicker } = DatePicker;

const STATUS_COLORS = {
  active: "green",
  pending: "orange",
  rejected: "red",
  suspended: "volcano",
};

const Customers = () => {
  const [activeTab, setActiveTab] = useState("all");

  // Customers state
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [pendingCount, setPendingCount] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Filters
  const [search, setSearch] = useState("");
  const [groupFilter, setGroupFilter] = useState(undefined);
  const [statusFilter, setStatusFilter] = useState(undefined);
  const [dateRange, setDateRange] = useState(null);
  const [sortOrder, setSortOrder] = useState("desc");

  // Groups state
  const [groups, setGroups] = useState([]);
  const [groupsLoading, setGroupsLoading] = useState(false);

  // Details drawer
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerOrders, setCustomerOrders] = useState([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  // Approve modal
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approvingCustomer, setApprovingCustomer] = useState(null);
  const [approveGroupId, setApproveGroupId] = useState(undefined);

  // Reject modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingCustomer, setRejectingCustomer] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  // Assign group modal
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [assigningCustomer, setAssigningCustomer] = useState(null);
  const [assignGroupId, setAssignGroupId] = useState(undefined);

  // Group create/edit modal
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroup, setEditingGroup] = useState(null);
  const [groupForm] = Form.useForm();

  const fetchGroups = async () => {
    setGroupsLoading(true);
    try {
      const { data } = await axios.get("/customer-groups");
      setGroups(data.groups || []);
    } catch (error) {
      message.error("Failed to fetch customer groups");
    } finally {
      setGroupsLoading(false);
    }
  };

  const fetchCustomers = async (overrideTab = activeTab, overridePage = page) => {
    setLoading(true);
    try {
      const params = {
        page: overridePage,
        limit,
        sortBy: "createdAt",
        order: sortOrder,
      };
      if (search.trim()) params.search = search.trim();
      if (groupFilter) params.customerGroup = groupFilter;
      if (overrideTab === "pending") {
        params.accountStatus = "pending";
      } else if (statusFilter) {
        params.accountStatus = statusFilter;
      }
      if (dateRange && dateRange[0] && dateRange[1]) {
        params.startDate = dateRange[0].format("YYYY-MM-DD");
        params.endDate = dateRange[1].format("YYYY-MM-DD");
      }

      const { data } = await axios.get("/customers", { params });
      setCustomers(data.customers || []);
      setTotal(data.total || 0);
      setPendingCount(data.pendingCount || 0);
    } catch (error) {
      message.error("Failed to load customers");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, []);

  useEffect(() => {
    if (activeTab !== "groups") {
      fetchCustomers(activeTab, page);
    }
  }, [activeTab, page, limit, groupFilter, statusFilter, dateRange, sortOrder]);

  const handleSearch = () => {
    setPage(1);
    fetchCustomers(activeTab, 1);
  };

  const openDetails = async (record) => {
    setDetailsOpen(true);
    setDetailsLoading(true);
    try {
      const { data } = await axios.get(`/customers/${record._id}`);
      setSelectedCustomer(data.customer);
      setCustomerOrders(data.orders || []);
    } catch (error) {
      message.error("Failed to fetch customer details");
    } finally {
      setDetailsLoading(false);
    }
  };

  const openApproveModal = (record) => {
    setApprovingCustomer(record);
    setApproveGroupId(
      record.requestedCustomerGroup?._id || record.customerGroup?._id
    );
    setApproveModalOpen(true);
  };

  const handleApproveSubmit = async () => {
    if (!approveGroupId) {
      message.warning("Please select a customer group");
      return;
    }
    try {
      const { data } = await axios.patch(
        `/customers/${approvingCustomer._id}/approve`,
        { customerGroupId: approveGroupId }
      );
      message.success(data.message || "Customer approved");
      setApproveModalOpen(false);
      fetchCustomers(activeTab, page);
      fetchGroups();
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to approve customer");
    }
  };

  const openRejectModal = (record) => {
    setRejectingCustomer(record);
    setRejectReason("");
    setRejectModalOpen(true);
  };

  const handleRejectSubmit = async () => {
    try {
      await axios.patch(`/customers/${rejectingCustomer._id}/reject`, {
        reason: rejectReason,
      });
      message.success("Customer application rejected");
      setRejectModalOpen(false);
      fetchCustomers(activeTab, page);
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to reject customer");
    }
  };

  const handleStatusToggle = async (record, nextStatus) => {
    try {
      await axios.patch(`/customers/${record._id}/status`, {
        accountStatus: nextStatus,
      });
      message.success(`Customer marked as ${nextStatus}`);
      fetchCustomers(activeTab, page);
    } catch (error) {
      message.error("Failed to update status");
    }
  };

  const openAssignModal = (record) => {
    setAssigningCustomer(record);
    setAssignGroupId(record.customerGroup?._id);
    setAssignModalOpen(true);
  };

  const handleAssignSubmit = async () => {
    try {
      const { data } = await axios.patch(
        `/customers/${assigningCustomer._id}/group`,
        { customerGroupId: assignGroupId }
      );
      message.success(data.message || "Group assigned");
      setAssignModalOpen(false);
      fetchCustomers(activeTab, page);
      fetchGroups();
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to assign group");
    }
  };

  const openGroupModal = (group = null) => {
    setEditingGroup(group);
    if (group) {
      groupForm.setFieldsValue({
        name: group.name,
        description: group.description,
        requiresApproval: group.requiresApproval,
        isActive: group.isActive,
        pricingEnabled: Boolean(group.pricingEnabled),
        defaultDiscountType: group.defaultDiscountType || "none",
        defaultDiscountValue: group.defaultDiscountValue ?? 0,
        moqEnabled: Boolean(group.moqEnabled),
        defaultMOQ: group.defaultMOQ ?? 1,
      });
    } else {
      groupForm.resetFields();
      groupForm.setFieldsValue({
        requiresApproval: true,
        isActive: true,
        pricingEnabled: false,
        defaultDiscountType: "none",
        defaultDiscountValue: 0,
        moqEnabled: false,
        defaultMOQ: 1,
      });
    }
    setGroupModalOpen(true);
  };

  const handleGroupSubmit = async (values) => {
    try {
      if (editingGroup) {
        await axios.put(`/customer-groups/${editingGroup._id}`, values);
        message.success("Customer group updated");
      } else {
        await axios.post("/customer-groups", values);
        message.success("Customer group created");
      }
      setGroupModalOpen(false);
      fetchGroups();
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to save group");
    }
  };

  const handleToggleGroupActive = async (group) => {
    try {
      await axios.patch(`/customer-groups/${group._id}/toggle`);
      message.success("Group status updated");
      fetchGroups();
    } catch (error) {
      message.error(error.response?.data?.message || "Failed to toggle group");
    }
  };

  const customerColumns = [
    {
      title: "Customer",
      key: "customer",
      render: (_, record) => (
        <div>
          <div className="font-semibold">{record.name || "N/A"}</div>
          <div className="text-xs text-gray-500">{record.email}</div>
          <div className="text-xs text-gray-500">{record.phone || "-"}</div>
        </div>
      ),
    },
    {
      title: "Business Info",
      key: "business",
      render: (_, record) => (
        <div>
          <div className="font-medium">{record.businessName || "Retail / Individual"}</div>
          {record.businessType && (
            <div className="text-xs text-gray-500">{record.businessType}</div>
          )}
        </div>
      ),
    },
    {
      title: "Current Group",
      key: "customerGroup",
      render: (_, record) => (
        <Tag color="blue">{record.customerGroup?.name || "Retail Customer"}</Tag>
      ),
    },
    {
      title: "Requested Group",
      key: "requestedCustomerGroup",
      render: (_, record) =>
        record.requestedCustomerGroup ? (
          <Tag color="purple">{record.requestedCustomerGroup.name}</Tag>
        ) : (
          <span className="text-gray-400">-</span>
        ),
    },
    {
      title: "Status",
      dataIndex: "accountStatus",
      key: "accountStatus",
      render: (status) => (
        <Tag color={STATUS_COLORS[status] || "default"}>
          {String(status || "active").toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Registered",
      dataIndex: "createdAt",
      key: "createdAt",
      render: (date) => (date ? new Date(date).toLocaleDateString() : "-"),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Space wrap size="small">
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openDetails(record)}
          >
            Details
          </Button>
          {record.accountStatus === "pending" && (
            <>
              <Button
                size="small"
                type="primary"
                icon={<CheckCircleOutlined />}
                onClick={() => openApproveModal(record)}
              >
                Approve
              </Button>
              <Button
                size="small"
                danger
                icon={<CloseCircleOutlined />}
                onClick={() => openRejectModal(record)}
              >
                Reject
              </Button>
            </>
          )}
          {record.accountStatus === "active" && (
            <>
              <Button size="small" onClick={() => openAssignModal(record)}>
                Assign Group
              </Button>
              <Popconfirm
                title="Suspend this customer account?"
                onConfirm={() => handleStatusToggle(record, "suspended")}
              >
                <Button size="small" danger>
                  Suspend
                </Button>
              </Popconfirm>
            </>
          )}
          {(record.accountStatus === "suspended" ||
            record.accountStatus === "rejected") && (
            <Button
              size="small"
              type="primary"
              onClick={() => handleStatusToggle(record, "active")}
            >
              Activate
            </Button>
          )}
        </Space>
      ),
    },
  ];

  const groupColumns = [
    {
      title: "Group Name",
      dataIndex: "name",
      key: "name",
      render: (name, record) => (
        <Space>
          <span className="font-semibold">{name}</span>
          {record.isDefault && <Tag color="gold">Default</Tag>}
        </Space>
      ),
    },
    {
      title: "Slug",
      dataIndex: "slug",
      key: "slug",
    },
    {
      title: "Approval Required",
      dataIndex: "requiresApproval",
      key: "requiresApproval",
      render: (val) => (val ? <Tag color="orange">Yes</Tag> : <Tag color="green">Auto</Tag>),
    },
    {
      title: "Default Discount",
      key: "defaultDiscount",
      render: (_, record) =>
        record.pricingEnabled && record.defaultDiscountType === "percentage" ? (
          <Tag color="blue">{record.defaultDiscountValue || 0}% Off</Tag>
        ) : (
          <span className="text-gray-400">Disabled (0%)</span>
        ),
    },
    {
      title: "Default MOQ",
      key: "defaultMOQ",
      render: (_, record) =>
        record.moqEnabled ? (
          <Tag color="purple">MOQ: {record.defaultMOQ || 1}</Tag>
        ) : (
          <span className="text-gray-400">Disabled (1)</span>
        ),
    },
    {
      title: "Customers",
      dataIndex: "customerCount",
      key: "customerCount",
    },
    {
      title: "Active",
      dataIndex: "isActive",
      key: "isActive",
      render: (val, record) => (
        <Switch
          checked={val}
          disabled={record.isDefault}
          onChange={() => handleToggleGroupActive(record)}
        />
      ),
    },
    {
      title: "Actions",
      key: "actions",
      render: (_, record) => (
        <Button
          size="small"
          icon={<EditOutlined />}
          onClick={() => openGroupModal(record)}
        >
          Edit
        </Button>
      ),
    },
  ];

  const renderFilters = (hideStatus = false) => (
    <div className="flex flex-wrap gap-3 mb-4 bg-white p-4 rounded-md shadow-sm">
      <Input
        placeholder="Search name, email, phone, business..."
        prefix={<SearchOutlined />}
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        onPressEnter={handleSearch}
        style={{ width: 260 }}
        allowClear
      />
      <Select
        placeholder="Filter by Group"
        allowClear
        value={groupFilter}
        onChange={(val) => {
          setGroupFilter(val);
          setPage(1);
        }}
        style={{ width: 190 }}
        options={groups.map((g) => ({ label: g.name, value: g._id }))}
      />
      {!hideStatus && (
        <Select
          placeholder="Filter by Status"
          allowClear
          value={statusFilter}
          onChange={(val) => {
            setStatusFilter(val);
            setPage(1);
          }}
          style={{ width: 160 }}
          options={[
            { label: "Active", value: "active" },
            { label: "Pending", value: "pending" },
            { label: "Rejected", value: "rejected" },
            { label: "Suspended", value: "suspended" },
          ]}
        />
      )}
      <RangePicker
        value={dateRange}
        onChange={(dates) => {
          setDateRange(dates);
          setPage(1);
        }}
      />
      <Select
        value={sortOrder}
        onChange={(val) => setSortOrder(val)}
        style={{ width: 140 }}
        options={[
          { label: "Newest First", value: "desc" },
          { label: "Oldest First", value: "asc" },
        ]}
      />
      <Button type="primary" onClick={handleSearch}>
        Search
      </Button>
    </div>
  );

  const tabItems = [
    {
      key: "all",
      label: "All Customers",
      children: (
        <>
          {renderFilters(false)}
          <Table
            loading={loading}
            columns={customerColumns}
            dataSource={customers}
            rowKey="_id"
            pagination={{
              current: page,
              pageSize: limit,
              total,
              onChange: (p, l) => {
                setPage(p);
                setLimit(l);
              },
            }}
          />
        </>
      ),
    },
    {
      key: "pending",
      label: (
        <Space>
          <span>Pending Approvals</span>
          <Badge count={pendingCount} />
        </Space>
      ),
      children: (
        <>
          {renderFilters(true)}
          <Table
            loading={loading}
            columns={customerColumns}
            dataSource={customers}
            rowKey="_id"
            pagination={{
              current: page,
              pageSize: limit,
              total,
              onChange: (p, l) => {
                setPage(p);
                setLimit(l);
              },
            }}
          />
        </>
      ),
    },
    {
      key: "groups",
      label: "Customer Groups",
      children: (
        <div className="bg-white p-4 rounded-md shadow-sm">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold m-0">Dynamic Customer Groups</h3>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => openGroupModal(null)}
            >
              Add Customer Group
            </Button>
          </div>
          <Table
            loading={groupsLoading}
            columns={groupColumns}
            dataSource={groups}
            rowKey="_id"
            pagination={false}
          />
        </div>
      ),
    },
  ];

  return (
    <div className="pt-4">
      <h2 className="text-xl font-bold mb-4">Customer Management</h2>
      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          setPage(1);
        }}
        items={tabItems}
      />

      {/* Customer Details Drawer */}
      <Drawer
        title="Customer Details"
        width={620}
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
      >
        {selectedCustomer && !detailsLoading ? (
          <>
            <Descriptions bordered column={1} size="small">
              <Descriptions.Item label="Name">{selectedCustomer.name || "-"}</Descriptions.Item>
              <Descriptions.Item label="Email">{selectedCustomer.email}</Descriptions.Item>
              <Descriptions.Item label="Phone">{selectedCustomer.phone || "-"}</Descriptions.Item>
              <Descriptions.Item label="Account Status">
                <Tag color={STATUS_COLORS[selectedCustomer.accountStatus]}>
                  {selectedCustomer.accountStatus?.toUpperCase()}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Current Group">
                {selectedCustomer.customerGroup?.name || "Retail Customer"}
              </Descriptions.Item>
              <Descriptions.Item label="Requested Group">
                {selectedCustomer.requestedCustomerGroup?.name || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Business Name">
                {selectedCustomer.businessName || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Contact Person">
                {selectedCustomer.contactPerson || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Business Type">
                {selectedCustomer.businessType || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Trade License">
                {selectedCustomer.tradeLicenseNumber || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Address">
                {[
                  selectedCustomer.businessAddress,
                  selectedCustomer.businessCity,
                  selectedCustomer.businessDistrict,
                ]
                  .filter(Boolean)
                  .join(", ") || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Approved By">
                {selectedCustomer.approvedBy?.email || "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Approved At">
                {selectedCustomer.approvedAt
                  ? new Date(selectedCustomer.approvedAt).toLocaleString()
                  : "-"}
              </Descriptions.Item>
              <Descriptions.Item label="Registered At">
                {new Date(selectedCustomer.createdAt).toLocaleString()}
              </Descriptions.Item>
            </Descriptions>

            <h4 className="font-semibold mt-6 mb-2">
              Recent Orders ({customerOrders.length})
            </h4>
            <Table
              size="small"
              dataSource={customerOrders}
              rowKey="_id"
              pagination={{ pageSize: 5 }}
              columns={[
                {
                  title: "Product",
                  render: (_, o) => o.product?.title || "N/A",
                },
                { title: "Qty", dataIndex: "quantity" },
                { title: "Total", dataIndex: "totalPrice", render: (v) => `৳${v}` },
                { title: "Status", dataIndex: "status" },
              ]}
            />
          </>
        ) : (
          <p>Loading...</p>
        )}
      </Drawer>

      {/* Approve Modal */}
      <Modal
        title={`Approve ${approvingCustomer?.name || approvingCustomer?.email || "Customer"}`}
        open={approveModalOpen}
        onCancel={() => setApproveModalOpen(false)}
        onOk={handleApproveSubmit}
        okText="Approve & Activate"
      >
        <p className="mb-3 text-sm text-gray-600">
          Requested Group:{" "}
          <strong>{approvingCustomer?.requestedCustomerGroup?.name || "None"}</strong>
        </p>
        <label className="block text-sm font-medium mb-1">
          Assign Customer Group
        </label>
        <Select
          style={{ width: "100%" }}
          value={approveGroupId}
          onChange={setApproveGroupId}
          options={groups
            .filter((g) => g.isActive)
            .map((g) => ({ label: g.name, value: g._id }))}
        />
      </Modal>

      {/* Reject Modal */}
      <Modal
        title="Reject Business Application"
        open={rejectModalOpen}
        onCancel={() => setRejectModalOpen(false)}
        onOk={handleRejectSubmit}
        okButtonProps={{ danger: true }}
        okText="Reject Application"
      >
        <label className="block text-sm font-medium mb-1">
          Reason (Optional)
        </label>
        <Input.TextArea
          rows={3}
          value={rejectReason}
          onChange={(e) => setRejectReason(e.target.value)}
          placeholder="Enter rejection reason..."
        />
      </Modal>

      {/* Assign Group Modal */}
      <Modal
        title={`Assign Group — ${assigningCustomer?.name || assigningCustomer?.email || ""}`}
        open={assignModalOpen}
        onCancel={() => setAssignModalOpen(false)}
        onOk={handleAssignSubmit}
        okText="Save Group"
      >
        <Select
          style={{ width: "100%" }}
          value={assignGroupId}
          onChange={setAssignGroupId}
          options={groups
            .filter((g) => g.isActive)
            .map((g) => ({ label: g.name, value: g._id }))}
        />
      </Modal>

      {/* Create / Edit Group Modal */}
      <Modal
        title={editingGroup ? "Edit Customer Group" : "Add Customer Group"}
        open={groupModalOpen}
        onCancel={() => setGroupModalOpen(false)}
        footer={null}
      >
        <Form form={groupForm} layout="vertical" onFinish={handleGroupSubmit}>
          <Form.Item
            label="Group Name"
            name="name"
            rules={[{ required: true, message: "Group name is required" }]}
          >
            <Input placeholder="e.g., Corporate Fleet" />
          </Form.Item>
          <Form.Item label="Description" name="description">
            <Input.TextArea rows={2} placeholder="Optional description" />
          </Form.Item>
          <Form.Item
            label="Requires Admin Approval"
            name="requiresApproval"
            valuePropName="checked"
          >
            <Switch disabled={editingGroup?.isDefault} />
          </Form.Item>
          <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-2">
            <Form.Item
              label="Pricing Enabled"
              name="pricingEnabled"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item
              label="Discount Type"
              name="defaultDiscountType"
            >
              <Select
                options={[
                  { label: "None", value: "none" },
                  { label: "Percentage (%)", value: "percentage" },
                ]}
              />
            </Form.Item>
            <Form.Item
              label="Default Discount (%)"
              name="defaultDiscountValue"
              rules={[
                {
                  type: "number",
                  min: 0,
                  max: 100,
                  message: "Must be 0–100%",
                },
              ]}
            >
              <InputNumber min={0} max={100} style={{ width: "100%" }} />
            </Form.Item>
          </div>
          <div className="grid grid-cols-2 gap-3 border-t pt-3 mt-2">
            <Form.Item
              label="MOQ Enabled"
              name="moqEnabled"
              valuePropName="checked"
            >
              <Switch />
            </Form.Item>
            <Form.Item
              label="Default MOQ"
              name="defaultMOQ"
              rules={[
                {
                  type: "number",
                  min: 1,
                  message: "Must be >= 1",
                },
              ]}
            >
              <InputNumber min={1} precision={0} style={{ width: "100%" }} />
            </Form.Item>
          </div>
          <Form.Item>
            <Button type="primary" htmlType="submit" block>
              {editingGroup ? "Update Group" : "Create Group"}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default Customers;
