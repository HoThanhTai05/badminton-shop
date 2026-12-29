import { Link } from "react-router-dom";
import { Zap, ShieldCheck, Truck, Award, Phone, Mail, MapPin } from "lucide-react";

export default function Footer() {
  return (
    <footer className="no-print border-t border-white/10 bg-navy text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neon text-navy">
                <Zap className="h-5 w-5 fill-navy" />
              </div>
              <span className="font-display text-2xl font-extrabold tracking-wider text-white">
                SMASH<span className="text-neon">PRO</span>
              </span>
            </Link>
            <p className="mt-4 text-sm leading-relaxed text-slate-400">
              Hệ thống bán lẻ dụng cụ cầu lông chính hãng hàng đầu Việt Nam — Yonex, Li-Ning,
              Victor, Mizuno. Đan vợt chuẩn kỹ thuật số & tư vấn AI 24/7.
            </p>
          </div>

          {/* Categories */}
          <div>
            <h4 className="font-display text-lg font-bold uppercase tracking-wider text-white">
              Danh mục sản phẩm
            </h4>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link to="/shop?category=vot-cau-long" className="hover:text-neon transition">
                  Vợt cầu lông chính hãng
                </Link>
              </li>
              <li>
                <Link to="/shop?category=giay-cau-long" className="hover:text-neon transition">
                  Giày cầu lông thi đấu
                </Link>
              </li>
              <li>
                <Link to="/shop?category=qua-cau-long" className="hover:text-neon transition">
                  Quả cầu lông vũ BWF
                </Link>
              </li>
              <li>
                <Link to="/shop?category=balo-tui-vot" className="hover:text-neon transition">
                  Balo & Túi đựng vợt
                </Link>
              </li>
              <li>
                <Link to="/shop?category=phu-kien" className="hover:text-neon transition">
                  Cước đan vợt & Quấn cán
                </Link>
              </li>
            </ul>
          </div>

          {/* Guarantees */}
          <div>
            <h4 className="font-display text-lg font-bold uppercase tracking-wider text-white">
              Cam kết SmashPro
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
                <span>100% chính hãng, tem chống giả & bảo hành điện tử</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Truck className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
                <span>Miễn phí vận chuyển toàn quốc đơn từ 1.500.000₫</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Award className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
                <span>Đan vợt máy điện tử Yonex chuẩn xác từng 0.5kg</span>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h4 className="font-display text-lg font-bold uppercase tracking-wider text-white">
              Liên hệ Showroom
            </h4>
            <ul className="mt-4 space-y-3 text-sm text-slate-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
                <span>88 Nguyễn Thị Minh Khai, Quận 1, TP. Hồ Chí Minh</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-neon" />
                <span>1900 8866 (08:00 – 21:30)</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Mail className="h-4 w-4 shrink-0 text-neon" />
                <span>support@badminton.vn</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>© {new Date().getFullYear()} SMASHPRO BADMINTON. All rights reserved.</p>
          <p>FastAPI + ReactJS + MySQL • Thanh toán Stripe &amp; COD</p>
        </div>
      </div>
    </footer>
  );
}
