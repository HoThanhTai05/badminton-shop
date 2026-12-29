import { useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Loader2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function OAuthCallbackPage() {
  const [params] = useSearchParams();
  const { handleOAuthToken } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const token = params.get("token");
    if (!token) {
      navigate("/auth", { replace: true });
      return;
    }
    handleOAuthToken(token).then((profile) => {
      navigate(profile?.role === "admin" ? "/admin" : "/", { replace: true });
    });
  }, []);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center gap-3 text-navy">
      <Loader2 className="h-10 w-10 animate-spin text-neon-dark" />
      <p className="text-sm font-semibold">Đang hoàn tất đăng nhập mạng xã hội...</p>
    </div>
  );
}
