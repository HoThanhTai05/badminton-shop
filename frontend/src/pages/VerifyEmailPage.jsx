import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { CheckCircle2, XCircle, Loader2 } from "lucide-react";
import PageTransition from "../components/PageTransition";
import { authAPI } from "../services/api";

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [message, setMessage] = useState("Đang xác thực email của bạn...");

  useEffect(() => {
    if (!token) {
      setStatus("error");
      setMessage("Thiếu mã xác thực email.");
      return;
    }
    authAPI
      .verifyEmail(token)
      .then(({ data }) => {
        setStatus("success");
        setMessage(data.message);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(err.response?.data?.detail || "Liên kết xác thực không hợp lệ hoặc đã hết hạn.");
      });
  }, [token]);

  return (
    <PageTransition>
      <div className="mx-auto flex min-h-[70vh] max-w-md flex-col items-center justify-center px-4 py-12 text-center">
        <div className="w-full rounded-3xl border border-slate-200 bg-white p-8 shadow-sport">
          {status === "loading" && (
            <Loader2 className="mx-auto h-12 w-12 animate-spin text-navy" />
          )}
          {status === "success" && (
            <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
          )}
          {status === "error" && (
            <XCircle className="mx-auto h-14 w-14 text-sport" />
          )}

          <h1 className="mt-4 font-display text-3xl font-extrabold uppercase text-navy">
            {status === "success"
              ? "Xác thực thành công"
              : status === "error"
              ? "Xác thực thất bại"
              : "Đang xử lý"}
          </h1>
          <p className="mt-2 text-sm text-slate-600">{message}</p>

          <Link
            to="/auth"
            className="mt-6 inline-block rounded-xl bg-navy px-6 py-3 text-xs font-extrabold uppercase tracking-wider text-neon hover:bg-navy-soft"
          >
            Đi tới trang đăng nhập
          </Link>
        </div>
      </div>
    </PageTransition>
  );
}
