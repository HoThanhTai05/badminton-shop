import axios from "axios";

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("atelier_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("atelier_token");
      localStorage.removeItem("atelier_user");
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  googleLoginUrl: () => `${API_BASE_URL}/auth/google/login`,
  facebookLoginUrl: () => `${API_BASE_URL}/auth/facebook/login`,
};

export const userAPI = {
  getMe: () => api.get("/users/me"),
  updateMe: (data) => api.put("/users/me", data),
  listAllAdmin: () => api.get("/users"),
  updateAdmin: (id, data) => api.patch(`/users/${id}`, data),
};

export const categoryAPI = {
  list: () => api.get("/categories"),
  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const productAPI = {
  list: (params) => api.get("/products", { params }),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post("/products", data),
  update: (id, data) => api.put(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`),
  uploadImage: (file) => {
    const formData = new FormData();
    formData.append("file", file);
    return api.post("/products/upload", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
};

export const cartAPI = {
  get: () => api.get("/cart"),
  add: (product_id, quantity = 1) => api.post("/cart", { product_id, quantity }),
  update: (item_id, quantity) => api.put(`/cart/${item_id}`, { quantity }),
  remove: (item_id) => api.delete(`/cart/${item_id}`),
  clear: () => api.delete("/cart"),
};

export const orderAPI = {
  listMine: () => api.get("/orders/my"),
  listAllAdmin: () => api.get("/orders"),
  getDetail: (id) => api.get(`/orders/${id}`),
  createFromCart: (data) => api.post("/orders", data),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
  getAdminStats: () => api.get("/orders/admin/stats"),
};

export const paymentAPI = {
  createCheckoutSession: (data) => api.post("/payments/create-checkout-session", data),
  verifySession: (session_id) => api.post("/payments/verify-session", { session_id }),
};

export const chatbotAPI = {
  sendMessage: (message, history = []) => api.post("/chatbot", { message, history }),
};

export default api;
