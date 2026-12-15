import React, { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import axios from "../Components/Axios";
import DistrictSelect from "../Components/DistrictSelect";
import {
  setCustomerAuth,
  logoutCustomer,
} from "../Components/store/slices/cartSlice";

const Account = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { customerUser, customerToken } = useSelector(
    (state) => state.orebiReducer
  );

  const [profile, setProfile] = useState(customerUser || null);
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    businessName: "",
    contactPerson: "",
    businessType: "",
    businessAddress: "",
    businessCity: "",
    businessDistrict: "",
    tradeLicenseNumber: "",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  useEffect(() => {
    window.scrollTo(0, 0);
    if (!customerToken && !localStorage.getItem("automall_customer_token")) {
      navigate("/login", { state: { from: "/account" }, replace: true });
      return;
    }

    const fetchProfile = async () => {
      setLoading(true);
      try {
        const { data } = await axios.get("/auth/profile");
        const u = data.user;
        setProfile(u);
        setFormData({
          name: u.name || "",
          phone: u.phone || "",
          businessName: u.businessName || "",
          contactPerson: u.contactPerson || "",
          businessType: u.businessType || "",
          businessAddress: u.businessAddress || "",
          businessCity: u.businessCity || "",
          businessDistrict: u.businessDistrict || "",
          tradeLicenseNumber: u.tradeLicenseNumber || "",
        });
        dispatch(
          setCustomerAuth({
            user: u,
            token:
              customerToken || localStorage.getItem("automall_customer_token"),
          })
        );
      } catch (error) {
        if (error.response?.status === 401 || error.response?.status === 403) {
          dispatch(logoutCustomer());
          navigate("/login", { state: { from: "/account" }, replace: true });
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [customerToken, dispatch, navigate]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const { data } = await axios.put("/auth/profile", formData);
      setProfile(data.user);
      dispatch(
        setCustomerAuth({
          user: data.user,
          token:
            customerToken || localStorage.getItem("automall_customer_token"),
        })
      );
      setFeedback({ type: "success", text: "Profile updated successfully." });
    } catch (error) {
      setFeedback({
        type: "error",
        text: error.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = () => {
    dispatch(logoutCustomer());
    navigate("/");
  };

  if (loading) {
    return (
      <div className="bg-root min-h-screen flex items-center justify-center text-white mt-10">
        Loading account...
      </div>
    );
  }

  return (
    <div className="bg-root min-h-screen py-16 px-4 mt-10">
      <div className="container mx-auto max-w-3xl bg-white rounded-xl shadow-xl p-6 sm:p-8">
        <div className="flex flex-wrap justify-between items-center gap-4 border-b pb-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">My Account</h1>
            <p className="text-sm text-gray-500">{profile?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="px-4 py-2 rounded-md bg-gray-900 text-white text-sm font-medium hover:bg-primary transition"
          >
            Logout
          </button>
        </div>

        {/* Account Status & Customer Group Summary (Read-Only) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-lg border">
          <div>
            <span className="text-xs uppercase text-gray-500 font-semibold">
              Current Customer Group
            </span>
            <p className="text-base font-bold text-gray-900 mt-0.5">
              {profile?.customerGroup?.name || "Retail Customer"}
            </p>
          </div>
          <div>
            <span className="text-xs uppercase text-gray-500 font-semibold">
              Account Status
            </span>
            <p className="mt-0.5">
              <span
                className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase ${
                  profile?.accountStatus === "active"
                    ? "bg-green-100 text-green-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {profile?.accountStatus || "active"}
              </span>
            </p>
          </div>
        </div>

        {feedback && (
          <div
            className={`mb-4 p-3 rounded-lg border text-sm ${
              feedback.type === "success"
                ? "bg-green-50 border-green-200 text-green-700"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            {feedback.text}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Business Name
              </label>
              <input
                type="text"
                name="businessName"
                value={formData.businessName}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Trade License Number
              </label>
              <input
                type="text"
                name="tradeLicenseNumber"
                value={formData.tradeLicenseNumber}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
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
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Address
              </label>
              <input
                type="text"
                name="businessAddress"
                value={formData.businessAddress}
                onChange={handleChange}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-primary text-white rounded-md font-semibold text-sm hover:opacity-95 transition disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Account;
