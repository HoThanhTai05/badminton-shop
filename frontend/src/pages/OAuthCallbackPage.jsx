import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const { handleOAuthToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      toast.error("Không nhận được mã xác thực từ nhà cung cấp.");
      navigate("/auth", { replace: true });
      return;
    }

    handleOAuthToken(token).then((profile) => {
      navigate(profile?.role === "admin" ? "/admin" : "/", { replace: true });
    });
  }, [params, handleOAuthToken, navigate]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-gold border-t-transparent" />
      <p className="mt-4 font-serif text-lg text-noir">
        Đang hoàn tất đăng nhập mạng xã hội...
      </p>
    </div>
  );
}
