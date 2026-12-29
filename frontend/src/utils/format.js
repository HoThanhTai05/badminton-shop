export function formatVND(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Date(value).toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function resolveImageUrl(url) {
  if (!url) {
    return "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80";
  }
  if (url.startsWith("http://") || url.startsWith("https://")) {
    return url;
  }
  const apiBase = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
  const backendOrigin = apiBase.replace(/\/api\/?$/, "");
  return `${backendOrigin}${url.startsWith("/") ? url : `/${url}`}`;
}

export function slugify(text) {
  return String(text || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export const ORDER_STATUS_META = {
  pending: {
    label: "Chờ xác nhận",
    color: "bg-amber-100 text-amber-800 border-amber-200",
    stepIndex: 0,
  },
  confirmed: {
    label: "Đã xác nhận",
    color: "bg-sky-100 text-sky-800 border-sky-200",
    stepIndex: 1,
  },
  shipping: {
    label: "Đang giao hàng",
    color: "bg-indigo-100 text-indigo-800 border-indigo-200",
    stepIndex: 2,
  },
  delivered: {
    label: "Đã giao thành công",
    color: "bg-emerald-100 text-emerald-800 border-emerald-200",
    stepIndex: 3,
  },
  cancelled: {
    label: "Đã hủy",
    color: "bg-rose-100 text-rose-800 border-rose-200",
    stepIndex: -1,
  },
};

export const ORDER_TIMELINE_STEPS = [
  { key: "pending", label: "Đặt hàng" },
  { key: "confirmed", label: "Xác nhận" },
  { key: "shipping", label: "Đang giao" },
  { key: "delivered", label: "Hoàn thành" },
];

export const PAYMENT_STATUS_META = {
  pending: { label: "Chờ thanh toán", color: "bg-amber-50 text-amber-700 border-amber-200" },
  paid: { label: "Đã thanh toán", color: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  failed: { label: "Thất bại / Hủy", color: "bg-rose-50 text-rose-700 border-rose-200" },
  refunded: { label: "Đã hoàn tiền", color: "bg-slate-100 text-slate-700 border-slate-200" },
};
