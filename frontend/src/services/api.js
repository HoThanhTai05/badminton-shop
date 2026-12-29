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
  const token = localStorage.getItem("smashpro_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem("smashpro_token");
      localStorage.removeItem("smashpro_user");
    }
    return Promise.reject(error);
  }
);

export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  verifyEmail: (token) => api.post("/auth/verify-email", { token }),
  resendVerification: () => api.post("/auth/resend-verification"),
  forgotPassword: (email) => api.post("/auth/forgot-password", { email }),
  resetPassword: (token, new_password) =>
    api.post("/auth/reset-password", { token, new_password }),
  googleLoginUrl: () => `${API_BASE_URL}/auth/google/login`,
  facebookLoginUrl: () => `${API_BASE_URL}/auth/facebook/login`,
};

export const userAPI = {
  getMe: () => api.get("/users/me"),
  updateMe: (data) => api.put("/users/me", data),
  changePassword: (data) => api.post("/users/me/change-password", data),
  uploadAvatar: (file) => {
    const fd = new FormData();
    fd.append("file", file);
    return api.post("/users/me/avatar", fd, {
      headers: { "Content-Type": "multipart/form-data" },
    });
  },
  listAllAdmin: (params) => api.get("/users", { params }),
  createAdmin: (data) => api.post("/users", data),
  updateAdmin: (id, data) => api.patch(`/users/${id}`, data),
  removeAdmin: (id) => api.delete(`/users/${id}`),
};

export const addressAPI = {
  list: () => api.get("/addresses"),
  create: (data) => api.post("/addresses", data),
  update: (id, data) => api.put(`/addresses/${id}`, data),
  setDefault: (id) => api.patch(`/addresses/${id}/default`),
  remove: (id) => api.delete(`/addresses/${id}`),
};

export const categoryAPI = {
  list: () => api.get("/categories"),
  create: (data) => api.post("/categories", data),
  update: (id, data) => api.put(`/categories/${id}`, data),
  remove: (id) => api.delete(`/categories/${id}`),
};

export const brandAPI = {
  list: () => api.get("/brands"),
  create: (data) => api.post("/brands", data),
  update: (id, data) => api.put(`/brands/${id}`, data),
  remove: (id) => api.delete(`/brands/${id}`),
};

export const productAPI = {
  list: (params) => api.get("/products", { params }),
  getBySlug: (slug) => api.get(`/products/slug/${slug}`),
  getById: (id) => api.get(`/products/${id}`),
  create: (data) => api.post("/products", data),
  update: (id, data) => api.put(`/products/${id}`, data),
  remove: (id) => api.delete(`/products/${id}`),
  addVariant: (productId, data) => api.post(`/products/${productId}/variants`, data),
  updateVariant: (variantId, data) => api.patch(`/products/variants/${variantId}`, data),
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
  add: (variant_id, quantity = 1) => api.post("/cart", { variant_id, quantity }),
  update: (item_id, quantity) => api.put(`/cart/${item_id}`, { quantity }),
  remove: (item_id) => api.delete(`/cart/${item_id}`),
  clear: () => api.delete("/cart"),
};

export const couponAPI = {
  listPublic: () => api.get("/coupons/public"),
  validate: (code, order_subtotal) =>
    api.post("/coupons/validate", { code, order_subtotal }),
  listAdmin: () => api.get("/coupons"),
  create: (data) => api.post("/coupons", data),
  update: (id, data) => api.put(`/coupons/${id}`, data),
  remove: (id) => api.delete(`/coupons/${id}`),
};

export const reviewAPI = {
  listByProduct: (productId) => api.get(`/reviews/product/${productId}`),
  create: (productId, data) => api.post(`/reviews/product/${productId}`, data),
  listAdmin: () => api.get("/reviews/admin"),
  moderate: (id, is_hidden) => api.patch(`/reviews/${id}/moderate`, { is_hidden }),
  remove: (id) => api.delete(`/reviews/${id}`),
};

export const orderAPI = {
  listMine: () => api.get("/orders/my"),
  listAllAdmin: (params) => api.get("/orders", { params }),
  getDetail: (id) => api.get(`/orders/${id}`),
  createFromCart: (data) => api.post("/orders", data),
  cancelMine: (id) => api.post(`/orders/${id}/cancel`),
  updateStatus: (id, status) => api.patch(`/orders/${id}/status`, { status }),
  getAdminStats: () => api.get("/orders/admin/stats"),
};

export const paymentAPI = {
  createCheckoutSession: (data) => api.post("/payments/create-checkout-session", data),
  verifySession: (session_id) => api.post("/payments/verify-session", { session_id }),
};

export const chatbotAPI = {
  sendMessage: (message, session_id = null, history = []) =>
    api.post("/chatbot", { message, session_id, history }),
  getHistory: (session_id) => api.get(`/chatbot/history/${session_id}`),
};

export default api;
