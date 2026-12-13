import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import toast from "react-hot-toast";
import { Lock, Mail, User, Phone } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";

export default function AuthPage() {
  const [mode, setMode] = useState("login");
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    identifier: "",
    username: "",
    email: "",
    full_name: "",
    phone: "",
    password: "",
  });

  const { login, register } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "login") {
        const u = await login(form.identifier, form.password);
        navigate(u.role === "admin" ? "/admin" : "/");
      } else {
        await register({
          username: form.username,
          email: form.email,
          full_name: form.full_name,
          phone: form.phone || null,
          password: form.password,
        });
        navigate("/");
      }
    } catch (err) {
      toast.error(err.response?.data?.detail || "Thao tác thất bại, vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[75vh] max-w-md items-center px-6 py-14">
        <div className="w-full rounded-3xl border border-noir/10 bg-white p-8 shadow-luxury">
          <div className="text-center">
            <p className="font-serif text-2xl font-bold tracking-[0.2em] text-noir">
              ATELIER NOIR
            </p>
            <p className="mt-1 text-xs text-noir/55">
              {mode === "login"
                ? "Đăng nhập tài khoản thành viên"
                : "Tạo tài khoản mới nhận ưu đãi thành viên"}
            </p>
          </div>

          {/* Tabs */}
          <div className="mt-6 grid grid-cols-2 rounded-xl bg-cream p-1">
            {[
              { id: "login", label: "Đăng nhập" },
              { id: "register", label: "Đăng ký" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setMode(tab.id)}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === tab.id ? "bg-noir text-gold shadow-sm" : "text-noir/60"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {mode === "login" ? (
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir/40" />
                <input
                  required
                  type="text"
                  value={form.identifier}
                  onChange={(e) => setForm({ ...form, identifier: e.target.value })}
                  placeholder="Username hoặc Email"
                  className="w-full rounded-xl border border-noir/15 bg-cream py-3 pl-10 pr-4 text-xs outline-none focus:border-gold"
                />
              </div>
            ) : (
              <>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir/40" />
                  <input
                    required
                    type="text"
                    value={form.username}
                    onChange={(e) => setForm({ ...form, username: e.target.value })}
                    placeholder="Tên đăng nhập (username)"
                    className="w-full rounded-xl border border-noir/15 bg-cream py-3 pl-10 pr-4 text-xs outline-none focus:border-gold"
                  />
                </div>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir/40" />
                  <input
                    required
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="Địa chỉ Email"
                    className="w-full rounded-xl border border-noir/15 bg-cream py-3 pl-10 pr-4 text-xs outline-none focus:border-gold"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    required
                    type="text"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder="Họ và tên"
                    className="w-full rounded-xl border border-noir/15 bg-cream px-3.5 py-3 text-xs outline-none focus:border-gold"
                  />
                  <div className="relative">
                    <Phone className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-noir/40" />
                    <input
                      type="text"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="Số điện thoại"
                      className="w-full rounded-xl border border-noir/15 bg-cream py-3 pl-9 pr-3 text-xs outline-none focus:border-gold"
                    />
                  </div>
                </div>
              </>
            )}

            <div className="relative">
              <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-noir/40" />
              <input
                required
                minLength={6}
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                className="w-full rounded-xl border border-noir/15 bg-cream py-3 pl-10 pr-4 text-xs outline-none focus:border-gold"
              />
            </div>

            <motion.button
              whileTap={{ scale: 0.97 }}
              disabled={submitting}
              type="submit"
              className="w-full rounded-xl bg-noir py-3.5 text-xs font-bold tracking-[0.18em] text-gold shadow-gold transition hover:bg-noir-soft disabled:opacity-50"
            >
              {submitting
                ? "ĐANG XỬ LÝ..."
                : mode === "login"
                ? "ĐĂNG NHẬP"
                : "TẠO TÀI KHOẢN"}
            </motion.button>
          </form>

          {/* OAuth2 Social Login */}
          <div className="my-6 flex items-center gap-3 text-[11px] text-noir/40">
            <span className="h-px flex-1 bg-noir/10" />
            HOẶC TIẾP TỤC VỚI
            <span className="h-px flex-1 bg-noir/10" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <motion.a
              whileTap={{ scale: 0.96 }}
              href={authAPI.googleLoginUrl()}
              className="flex items-center justify-center gap-2 rounded-xl border border-noir/15 bg-white py-2.5 text-xs font-semibold text-noir transition hover:border-gold hover:bg-cream"
            >
              Google
            </motion.a>
            <motion.a
              whileTap={{ scale: 0.96 }}
              href={authAPI.facebookLoginUrl()}
              className="flex items-center justify-center gap-2 rounded-xl border border-noir/15 bg-white py-2.5 text-xs font-semibold text-[#1877F2] transition hover:border-[#1877F2] hover:bg-sky-50/40"
            >
              Facebook
            </motion.a>
          </div>
        </div>
      </div>
    </PageTransition>
  );
}
