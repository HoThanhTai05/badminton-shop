import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  ShoppingBag,
  User,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Search,
  Zap,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

const NAV_LINKS = [
  { to: "/shop", label: "Tất cả" },
  { to: "/shop?category=vot-cau-long", label: "Vợt cầu lông" },
  { to: "/shop?category=giay-cau-long", label: "Giày cầu lông" },
  { to: "/shop?category=qua-cau-long", label: "Quả cầu" },
  { to: "/shop?category=balo-tui-vot", label: "Balo & Túi" },
  { to: "/shop?category=phu-kien", label: "Phụ kiện" },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState("");
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchText.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : "/shop");
  };

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-navy/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-neon text-navy shadow-neon transition-transform group-hover:scale-105">
            <Zap className="h-5 w-5 fill-navy" />
          </div>
          <div className="leading-none">
            <span className="font-display text-2xl font-extrabold tracking-wider text-white">
              SMASH<span className="text-neon">PRO</span>
            </span>
            <span className="block text-[9px] font-semibold uppercase tracking-[0.25em] text-slate-400">
              Badminton Gear
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="text-xs font-semibold uppercase tracking-wider text-slate-300 transition hover:text-neon"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            onClick={() => setSearchOpen((s) => !s)}
            className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-neon"
            title="Tìm kiếm sản phẩm"
          >
            <Search className="h-5 w-5" />
          </button>

          <button
            onClick={() => setDrawerOpen(true)}
            className="relative rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-neon"
            title="Giỏ hàng"
          >
            <ShoppingBag className="h-5 w-5" />
            {cart.total_items > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-neon px-1 text-[10px] font-extrabold text-navy">
                {cart.total_items}
              </span>
            )}
          </button>

          {isAuthenticated ? (
            <div className="hidden items-center gap-2 sm:flex">
              {isAdmin && (
                <Link
                  to="/admin"
                  className="flex items-center gap-1.5 rounded-lg bg-neon/15 px-3 py-1.5 text-xs font-bold text-neon ring-1 ring-neon/30 transition hover:bg-neon hover:text-navy"
                >
                  <ShieldCheck className="h-4 w-4" />
                  Admin
                </Link>
              )}
              <Link
                to="/profile"
                className="flex items-center gap-2 rounded-lg bg-white/5 px-3 py-1.5 text-xs font-semibold text-white ring-1 ring-white/10 transition hover:bg-white/10"
              >
                <User className="h-4 w-4 text-neon" />
                <span className="max-w-[110px] truncate">
                  {user?.full_name || user?.username}
                </span>
              </Link>
              <button
                onClick={() => {
                  logout();
                  navigate("/");
                }}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-white/10 hover:text-sport"
                title="Đăng xuất"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="hidden rounded-lg bg-neon px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-navy transition hover:bg-neon-dark sm:inline-flex"
            >
              Đăng nhập
            </Link>
          )}

          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="rounded-lg p-2 text-slate-300 hover:bg-white/10 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-white/10 bg-navy-soft px-4 py-3">
          <form onSubmit={handleSearch} className="mx-auto flex max-w-2xl gap-2">
            <input
              type="text"
              autoFocus
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm vợt Yonex Astrox, giày 65Z3, cước Exbolt 65..."
              className="flex-1 rounded-lg border border-white/15 bg-navy px-4 py-2 text-sm text-white placeholder-slate-400 focus:border-neon focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-neon px-5 py-2 text-xs font-extrabold uppercase tracking-wider text-navy hover:bg-neon-dark"
            >
              Tìm kiếm
            </button>
          </form>
        </div>
      )}

      {/* Mobile Menu */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-navy-soft px-4 pb-5 pt-3 lg:hidden">
          <div className="flex flex-col gap-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-200 hover:bg-white/5 hover:text-neon"
              >
                {item.label}
              </Link>
            ))}
            <hr className="my-2 border-white/10" />
            {isAuthenticated ? (
              <>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-lg bg-neon/15 px-3 py-2 text-sm font-bold text-neon"
                  >
                    Trang Quản Trị Admin
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-white/5"
                >
                  Hồ sơ & Đơn hàng ({user?.username})
                </Link>
                <button
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                    navigate("/");
                  }}
                  className="rounded-lg px-3 py-2 text-left text-sm font-semibold text-sport hover:bg-white/5"
                >
                  Đăng xuất
                </button>
              </>
            ) : (
              <Link
                to="/auth"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg bg-neon px-4 py-2.5 text-center text-sm font-extrabold text-navy"
              >
                Đăng nhập / Đăng ký
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
