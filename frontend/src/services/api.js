import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "https://eatlock-concurrency-safe-event-seat.onrender.com",
  headers: {
    "Content-Type": "application/json",
  },
});

// Automatically attach JWT token to authenticated requests
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

export default api;