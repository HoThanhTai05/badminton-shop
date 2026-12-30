import { useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Mail, Lock, User, Phone, Zap, KeyRound, Eye, EyeOff } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { useAuth } from "../context/AuthContext";
import { authAPI } from "../services/api";

export default function AuthPage() {
  const [mode, setMode] = useState("login"); // login | register | forgot
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const [loginForm, setLoginForm] = useState({ identifier: "", password: "" });
  const [regForm, setRegForm] = useState({
    username: "",
    email: "",
    full_name: "",
    phone: "",
    password: "",
  });
  const [forgotEmail, setForgotEmail] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(loginForm.identifier, loginForm.password);
      navigate(user.role === "admin" ? "/admin" : "/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Đăng nhập thất bại.");
    } finally {
      setBusy(false);
    }
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await register(regForm);
      navigate("/");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Đăng ký thất bại.");
    } finally {
      setBusy(false);
    }
  };

  const handleForgot = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await authAPI.forgotPassword(forgotEmail);
      toast.success(data.message);
      setMode("login");
      setForgotEmail("");
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể gửi yêu cầu.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-4 py-12">
        <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sport">
          {/* Header */}
          <div className="bg-navy p-6 text-center text-white">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-neon text-navy shadow-neon">
              <Zap className="h-6 w-6 fill-navy" />
            </div>
            <h1 className="mt-3 font-display text-3xl font-extrabold uppercase tracking-wider">
              SMASH<span className="text-neon">PRO</span> ACCOUNT
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              {mode === "login"
                ? "Đăng nhập để đặt hàng & theo dõi đơn"
                : mode === "register"
                ? "Tạo tài khoản mới — tự động gửi email xác thực"
                : "Nhập email để nhận liên kết đặt lại mật khẩu"}
            </p>
          </div>

          {/* Mode Tabs */}
          {mode !== "forgot" && (
            <div className="grid grid-cols-2 border-b border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setShowPassword(false);
                }}
                className={`py-3 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === "login"
                    ? "border-b-2 border-navy bg-white text-navy"
                    : "text-slate-500 hover:text-navy"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("register");
                  setShowPassword(false);
                }}
                className={`py-3 text-xs font-extrabold uppercase tracking-wider transition ${
                  mode === "register"
                    ? "border-b-2 border-navy bg-white text-navy"
                    : "text-slate-500 hover:text-navy"
                }`}
              >
                Đăng ký
              </button>
            </div>
          )}

          <div className="p-6">
            {mode === "login" && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">
                    Email hoặc Tên đăng nhập
                  </label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      required
                      value={loginForm.identifier}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, identifier: e.target.value })
                      }
                      placeholder="khachhang@badminton.vn"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-navy focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold uppercase text-slate-600">Mật khẩu</label>
                    <button
                      type="button"
                      onClick={() => setMode("forgot")}
                      className="text-xs font-semibold text-sport hover:underline"
                    >
                      Quên mật khẩu?
                    </button>
                  </div>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={loginForm.password}
                      onChange={(e) =>
                        setLoginForm({ ...loginForm, password: e.target.value })
                      }
                      placeholder="••••••••"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm focus:border-navy focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-navy"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-navy py-3 text-sm font-extrabold uppercase tracking-wider text-neon transition hover:bg-navy-soft disabled:opacity-50"
                >
                  {busy ? "Đang xử lý..." : "Đăng nhập"}
                </button>
              </form>
            )}

            {mode === "register" && (
              <form onSubmit={handleRegister} className="space-y-3.5">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-600">Username *</label>
                    <div className="relative mt-1">
                      <User className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        required
                        minLength={3}
                        value={regForm.username}
                        onChange={(e) => setRegForm({ ...regForm, username: e.target.value })}
                        placeholder="nguyenvana"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-navy focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-bold uppercase text-slate-600">Số ĐT</label>
                    <div className="relative mt-1">
                      <Phone className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={regForm.phone}
                        onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                        placeholder="0901234567"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm focus:border-navy focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Họ và tên</label>
                  <input
                    type="text"
                    value={regForm.full_name}
                    onChange={(e) => setRegForm({ ...regForm, full_name: e.target.value })}
                    placeholder="Nguyễn Văn A"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Email *</label>
                  <div className="relative mt-1">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      required
                      value={regForm.email}
                      onChange={(e) => setRegForm({ ...regForm, email: e.target.value })}
                      placeholder="ban@email.com"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm focus:border-navy focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Mật khẩu *</label>
                  <div className="relative mt-1">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={6}
                      value={regForm.password}
                      onChange={(e) => setRegForm({ ...regForm, password: e.target.value })}
                      placeholder="Tối thiểu 6 ký tự"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-10 text-sm focus:border-navy focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-navy"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-neon py-3 text-sm font-extrabold uppercase tracking-wider text-navy shadow-neon transition hover:bg-neon-dark disabled:opacity-50"
                >
                  {busy ? "Đang tạo tài khoản..." : "Đăng ký ngay"}
                </button>
              </form>
            )}

            {mode === "forgot" && (
              <form onSubmit={handleForgot} className="space-y-4">
                <div className="flex items-center gap-2 text-sm font-bold text-navy">
                  <KeyRound className="h-5 w-5 text-sport" />
                  <span>Khôi phục mật khẩu qua Email (Mailtrap)</span>
                </div>
                <div>
                  <label className="text-xs font-bold uppercase text-slate-600">Email đăng ký</label>
                  <input
                    type="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    placeholder="nhap-email-cua-ban@gmail.com"
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-navy focus:bg-white focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-xl bg-navy py-3 text-sm font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft disabled:opacity-50"
                >
                  {busy ? "Đang gửi..." : "Gửi liên kết đặt lại mật khẩu"}
                </button>
                <button
                  type="button"
                  onClick={() => setMode("login")}
                  className="w-full text-center text-xs font-bold text-slate-500 hover:text-navy"
                >
                  ← Quay lại đăng nhập
                </button>
              </form>
            )}

            {/* Social OAuth2 */}
            {mode !== "forgot" && (
              <>
                <div className="my-5 flex items-center gap-3">
                  <div className="h-px flex-1 bg-slate-200" />
                  <span className="text-[11px] font-bold uppercase text-slate-400">
                    Hoặc tiếp tục với
                  </span>
                  <div className="h-px flex-1 bg-slate-200" />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <a
                    href={authAPI.googleLoginUrl()}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span className="font-extrabold text-rose-500">G</span> Google
                  </a>
                  <a
                    href={authAPI.facebookLoginUrl()}
                    className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-50"
                  >
                    <span className="font-extrabold text-blue-600">f</span> Facebook
                  </a>
                </div>

                {/* Seed demo accounts */}
                <div className="mt-5 rounded-xl bg-slate-50 p-3 text-[11px] text-slate-500">
                  <div className="font-bold text-slate-700">Tài khoản mẫu (seed.py):</div>
                  <div>Admin: <code>admin@badminton.vn</code> / <code>Admin@123</code></div>
                  <div>Khách: <code>khachhang@badminton.vn</code> / <code>User@123</code></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </PageTransition>
  );
}