export function formatVND(amount) {
  const num = Number(amount || 0);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function resolveImageUrl(url) {
  if (!url) {
    return "https://images.unsplash.com/photo-1627123424574-724758594e93?auto=format&fit=crop&w=900&q=80";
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
  Pending: { label: "Chờ thanh toán", color: "bg-amber-100 text-amber-800 border-amber-200" },
  Paid: { label: "Đã thanh toán", color: "bg-emerald-100 text-emerald-800 border-emerald-200" },
  Shipping: { label: "Đang giao hàng", color: "bg-sky-100 text-sky-800 border-sky-200" },
  Completed: { label: "Hoàn thành", color: "bg-noir text-gold border-gold/40" },
  Cancelled: { label: "Đã hủy", color: "bg-rose-100 text-rose-800 border-rose-200" },
};
