import React, { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import axios from "../Components/Axios";
import { setCustomerAuth } from "../Components/store/slices/cartSlice";

const CustomerLogin = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusNotice, setStatusNotice] = useState(null);

  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { customerToken } = useSelector((state) => state.orebiReducer);

  const redirectTo = location.state?.from || "/";

  useEffect(() => {
    window.scrollTo(0, 0);
    if (customerToken) {
      navigate(redirectTo, { replace: true });
    }
  }, [customerToken, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusNotice(null);

    if (!email.trim() || !password) {
      setErrorMsg("Please enter your email and password.");
      return;
    }

    setLoading(true);
    try {
      const { data } = await axios.post("/auth/login", {
        email: email.trim(),
        password,
      });

      const user = data.user || data.success;
      const role = user?.systemRole || user?.role;

      if (role !== "customer") {
        setErrorMsg("Please use the Admin Dashboard to sign in with an administrator account.");
        setLoading(false);
        return;
      }

      dispatch(setCustomerAuth({ user, token: data.token }));
      navigate(redirectTo, { replace: true });
    } catch (error) {
      const status = error.response?.status;
      const resData = error.response?.data || {};
      const acctStatus = resData.accountStatus;

      if (status === 403 && acctStatus) {
        setStatusNotice({
          status: acctStatus,
          message: resData.error || `Account is ${acctStatus}.`,
        });
      } else {
        setErrorMsg(resData.error || "Invalid email or password.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-root min-h-screen py-16 px-4 flex items-center justify-center mt-10">
      <div className="w-full max-w-md bg-white rounded-xl shadow-xl p-6 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-2 text-center">
          Customer Login
        </h1>
        <p className="text-sm text-gray-500 text-center mb-6">
          Sign in to access your Retail or Business Partner account
        </p>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
            {errorMsg}
          </div>
        )}

        {statusNotice && (
          <div
            className={`mb-4 p-3 rounded-lg border text-sm ${
              statusNotice.status === "pending"
                ? "bg-amber-50 border-amber-200 text-amber-800"
                : "bg-red-50 border-red-200 text-red-700"
            }`}
          >
            <p className="font-semibold capitalize">
              Account Status: {statusNotice.status}
            </p>
            <p className="mt-1">{statusNotice.message}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Password
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full px-3 py-2.5 border border-gray-300 rounded-md text-sm focus:outline-none focus:border-primary"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-primary text-white py-2.5 rounded-md font-semibold hover:opacity-95 transition disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-gray-600">
          Don&apos;t have an account?{" "}
          <Link to="/register" className="text-primary font-semibold hover:underline">
            Register here
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CustomerLogin;
