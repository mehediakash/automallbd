import React, { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import axios from "../Components/Axios";
import DistrictSelect from "../Components/DistrictSelect";
import { setCustomerAuth } from "../Components/store/slices/cartSlice";

const CustomerRegister = () => {
  const [groups, setGroups] = useState([]);
  const [selectedGroupSlug, setSelectedGroupSlug] = useState("retail-customer");
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    businessName: "",
    contactPerson: "",
    businessType: "",
    businessAddress: "",
    businessCity: "",
    businessDistrict: "",
    tradeLicenseNumber: "",
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingSuccess, setPendingSuccess] = useState(false);

  const dispatch = useDispatch();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
    const fetchGroups = async () => {
      try {
        const { data } = await axios.get("/customer-groups/public");
        const list = data.groups || [];
        setGroups(list);
        const def = list.find((g) => g.isDefault) || list[0];
        if (def) setSelectedGroupSlug(def.slug);
      } catch (error) {
        console.error("Failed to fetch customer groups:", error);
      }
    };
    fetchGroups();
  }, []);

  const activeGroup = groups.find((g) => g.slug === selectedGroupSlug);
  const isBusinessGroup = Boolean(activeGroup?.requiresApproval);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (
      !formData.name.trim() ||
      !formData.email.trim() ||
      !formData.password ||
      !formData.phone.trim()
    ) {
      setErrorMsg("Name, email, password, and phone are required.");
      return;
    }

    if (isBusinessGroup && !formData.businessName.trim()) {
      setErrorMsg(
        "Business Name is required for business customer registration.",
      );
      return;
    }

    setLoading(true);
    try {
      const payload = {
        name: formData.name.trim(),
        email: formData.email.trim(),
        password: formData.password,
        phone: formData.phone.trim(),
        requestedCustomerGroup: selectedGroupSlug,
      };

      if (isBusinessGroup) {
        payload.businessName = formData.businessName.trim();
        payload.contactPerson = formData.contactPerson.trim();
        payload.businessType = formData.businessType.trim();
        payload.businessAddress = formData.businessAddress.trim();
        payload.businessCity = formData.businessCity.trim();
        payload.businessDistrict = formData.businessDistrict;
        payload.tradeLicenseNumber = formData.tradeLicenseNumber.trim();
      }

      const { data } = await axios.post("/auth/register", payload);

      if (data.accountStatus === "pending") {
        setPendingSuccess(true);
      } else if (data.token && data.user) {
        dispatch(setCustomerAuth({ user: data.user, token: data.token }));
        navigate("/");
      }
    } catch (error) {
      setErrorMsg(
        error.response?.data?.message ||
          "Registration failed. Please check your inputs.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (pendingSuccess) {
    return (
      <div className="bg-root min-h-screen py-16 px-4 flex items-center justify-center mt-10">
        <div className="w-full max-w-lg bg-white rounded-xl shadow-xl p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center text-2xl font-bold">
            ✓
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Application Submitted
          </h2>
          <p className="text-gray-600 text-sm mb-6">
            Thank you for registering as a{" "}
            <strong>{activeGroup?.name || "Business Partner"}</strong>. Your
            account is currently <strong>pending admin approval</strong>. Once
            approved, you can log in to access your assigned group pricing and
            MOQ terms.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              to="/"
              className="px-5 py-2.5 bg-primary text-white rounded-md font-medium text-sm"
            >
              Continue Browsing
            </Link>
            <Link
              to="/login"
              className="px-5 py-2.5 bg-gray-100 text-gray-800 rounded-md font-medium text-sm"
            >
              Go to Login
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-root min-h-screen py-16 px-4 flex items-center justify-center mt-10">
      <div className="w-full max-w-2xl bg-white rounded-xl shadow-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Create an Account
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Register as a Retail Customer or apply for a B2B Wholesale Account
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Account Type / Group */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Account Type / Customer Group{" "}
              <span className="text-red-500">*</span>
            </label>
            <select
              value={selectedGroupSlug}
              onChange={(e) => setSelectedGroupSlug(e.target.value)}
              className="w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm bg-white focus:outline-none focus:border-primary"
            >
              {groups.map((g) => (
                <option key={g._id} value={g.slug}>
                  {g.name}
                  {g.requiresApproval}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                placeholder="Your full name"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number <span className="text-red-500">*</span>
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="01XXXXXXXXX"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email Address <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleChange}
                placeholder="Create a password"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                required
              />
            </div>
          </div>

          {/* Business Fields (shown when a business group is selected) */}
          {isBusinessGroup && (
            <div className="border-t pt-4 mt-4 space-y-4">
              <h3 className="text-sm font-semibold text-gray-800 uppercase tracking-wide">
                Business Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Business Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="businessName"
                    value={formData.businessName}
                    onChange={handleChange}
                    placeholder="Company / Shop Name"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                    required={isBusinessGroup}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Contact Person
                  </label>
                  <input
                    type="text"
                    name="contactPerson"
                    value={formData.contactPerson}
                    onChange={handleChange}
                    placeholder="Primary contact person"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Business Type
                  </label>
                  <input
                    type="text"
                    name="businessType"
                    value={formData.businessType}
                    onChange={handleChange}
                    placeholder="e.g., Auto Parts Shop, Garage"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Trade License Number (Optional)
                  </label>
                  <input
                    type="text"
                    name="tradeLicenseNumber"
                    value={formData.tradeLicenseNumber}
                    onChange={handleChange}
                    placeholder="License No."
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    District
                  </label>
                  <DistrictSelect
                    value={formData.businessDistrict}
                    onChange={(dist) =>
                      setFormData({ ...formData, businessDistrict: dist })
                    }
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    City / Area
                  </label>
                  <input
                    type="text"
                    name="businessCity"
                    value={formData.businessCity}
                    onChange={handleChange}
                    placeholder="City / Thana"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Business Address
                  </label>
                  <input
                    type="text"
                    name="businessAddress"
                    value={formData.businessAddress}
                    onChange={handleChange}
                    placeholder="Shop/Office Address"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-2.5 rounded-md font-semibold hover:opacity-95 transition disabled:opacity-50 mt-2"
          >
            {loading
              ? "Submitting..."
              : isBusinessGroup
                ? "Submit Business Application"
                : "Create Retail Account"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-primary font-semibold hover:underline"
          >
            Sign in here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerRegister;
