import axios from "axios";

const Axios = axios.create({
  // baseURL: "http://localhost:8000/api/v1/",
  baseURL: "https://server.automallbd.com/api/v1/",
});

Axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("automall_customer_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

Axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || "";
    if (error?.response?.status === 401 && !url.includes("/auth/login")) {
      localStorage.removeItem("automall_customer_token");
      localStorage.removeItem("automall_customer_user");
    }
    return Promise.reject(error);
  },
);

Axios.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("automall_customer_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

Axios.interceptors.response.use(
  (response) => response,
  (error) => {
    const url = error?.config?.url || "";
    if (error?.response?.status === 401 && !url.includes("/auth/login")) {
      localStorage.removeItem("automall_customer_token");
      localStorage.removeItem("automall_customer_user");
    }
    return Promise.reject(error);
  },
);

export default Axios;
