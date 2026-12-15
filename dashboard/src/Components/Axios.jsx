import axios from "axios";

const api = axios.create({
  baseURL: "https://server.automallbd.com/api/v1/",
  // baseURL: "http://localhost:8000/api/v1/",
});

// Attach Bearer JWT token from stored admin session
api.interceptors.request.use(
  (config) => {
    try {
      const rawUser = localStorage.getItem("user");
      if (rawUser) {
        const parsed = JSON.parse(rawUser);
        if (parsed?.token) {
          config.headers.Authorization = `Bearer ${parsed.token}`;
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Handle expired/invalid tokens (HTTP 401)
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const requestUrl = error?.config?.url || "";
    if (
      error?.response?.status === 401 &&
      !requestUrl.includes("/auth/login")
    ) {
      localStorage.removeItem("user");
      if (window.location.pathname !== "/") {
        window.location.href = "/";
      }
    }
    return Promise.reject(error);
  },
);

export default api;
