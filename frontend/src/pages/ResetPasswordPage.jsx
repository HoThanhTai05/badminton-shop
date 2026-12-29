import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { KeyRound } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { authAPI } from "../services/api";

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!token) {
      toast.error("Thiếu token đặt lại mật khẩu.");
      return;
    }
    if (password !== confirm) {
      toast.error("Mật khẩu xác nhận không khớp.");
      return;
    }
    setBusy(true);
    try {
      const { data } = await authAPI.resetPassword(token, password);
      toast.success(data.message);
      navigate("/auth");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Liên kết không hợp lệ hoặc đã hết hạn.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center px-4 py-12">
        <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-sport">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy text-neon">
            <KeyRound className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-navy">
            Đặt lại mật khẩu mới
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Nhập mật khẩu mới cho tài khoản SmashPro của bạn.
          </p>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">Mật khẩu mới</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
              />
            </div>
            <div>
              <label className="text-xs font-bold uppercase text-slate-600">
                Xác nhận mật khẩu mới
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-neon py-3 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon hover:bg-neon-dark disabled:opacity-50"
            >
              {busy ? "Đang cập nhật..." : "Lưu mật khẩu mới"}
            </button>
          </form>

          <div className="mt-4 text-center">
            <Link to="/auth" className="text-xs font-bold text-slate-500 hover:text-navy">
              ← Quay lại trang đăng nhập
            </Link>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
