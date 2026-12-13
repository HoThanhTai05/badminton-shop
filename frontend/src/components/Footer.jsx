import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-gold/20 bg-noir text-cream">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 py-16 md:grid-cols-4">
        <div className="md:col-span-2">
          <p className="font-serif text-2xl font-bold tracking-[0.25em] text-gold">
            ATELIER NOIR
          </p>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-cream/70">
            Nghệ thuật chế tác phụ kiện da thật và mũ thủ công theo tinh thần tối giản đương đại.
            Mỗi thiết kế là sự giao hòa giữa chất liệu tuyển chọn và đường hoàn thiện tỉ mỉ.
          </p>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            Danh mục
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
            <li>
              <Link to="/shop?category=mu-non" className="hover:text-gold">
                Mũ (Nón) Thủ Công
              </Link>
            </li>
            <li>
              <Link to="/shop?category=vi-da" className="hover:text-gold">
                Ví Da Bò Ý Full-grain
              </Link>
            </li>
            <li>
              <Link to="/shop?category=nit-that-lung" className="hover:text-gold">
                Nịt (Thắt Lưng) Nguyên Tấm
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h4 className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">
            Dịch vụ khách hàng
          </h4>
          <ul className="mt-4 space-y-2.5 text-sm text-cream/75">
            <li>Bảo hành da thật 24 tháng</li>
            <li>Đóng gói hộp quà cao cấp</li>
            <li>Thanh toán an toàn qua Stripe</li>
            <li>128 Đồng Khởi, Quận 1, TP.HCM</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-white/10 py-6 text-center text-xs text-cream/50">
        © {new Date().getFullYear()} ATELIER NOIR. All rights reserved.
      </div>
    </footer>
  );
}
