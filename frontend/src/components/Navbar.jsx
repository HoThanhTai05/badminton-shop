import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  ShoppingBag,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Search,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart, setDrawerOpen } = useCart();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { label: "Trang chủ", to: "/" },
    { label: "Bộ sưu tập", to: "/shop" },
    { label: "Mũ (Nón)", to: "/shop?category=mu-non" },
    { label: "Ví da", to: "/shop?category=vi-da" },
    { label: "Nịt (Thắt lưng)", to: "/shop?category=nit-that-lung" },
  ];

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-noir/10 bg-cream/85 backdrop-blur-md">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="group flex flex-col">
          <span className="font-serif text-xl font-bold tracking-[0.25em] text-noir transition-colors group-hover:text-leather sm:text-2xl">
            ATELIER NOIR
          </span>
          <span className="text-[10px] tracking-[0.3em] text-leather/80 uppercase">
            Luxury Leather &amp; Hats
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 lg:flex">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className="text-sm font-medium tracking-wide text-noir/80 transition-colors hover:text-leather"
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => navigate("/shop")}
            aria-label="Tìm kiếm"
            className="rounded-full p-2.5 text-noir/80 transition-colors hover:bg-noir/5 hover:text-noir"
          >
            <Search className="h-5 w-5" />
          </motion.button>

          {isAdmin && (
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={() => navigate("/admin")}
              className="hidden items-center gap-1.5 rounded-full border border-gold/50 bg-noir px-3.5 py-1.5 text-xs font-semibold tracking-wider text-gold transition hover:bg-noir-soft sm:flex"
            >
              <ShieldCheck className="h-4 w-4" />
              ADMIN
            </motion.button>
          )}

          {isAuthenticated ? (
            <div className="hidden items-center gap-1.5 sm:flex">
              <motion.button
                whileTap={{ scale: 0.94 }}
                onClick={() => navigate("/profile")}
                className="flex items-center gap-2 rounded-full border border-noir/10 bg-white px-3.5 py-1.5 text-xs font-medium text-noir transition hover:border-leather"
              >
                <User className="h-4 w-4 text-leather" />
                <span className="max-w-[100px] truncate">
                  {user?.full_name || user?.username}
                </span>
              </motion.button>
              <motion.button
                whileTap={{ scale: 0.92 }}
                onClick={handleLogout}
                title="Đăng xuất"
                className="rounded-full p-2 text-noir/70 transition hover:bg-rose-50 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </motion.button>
            </div>
          ) : (
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => navigate("/auth")}
              className="hidden rounded-full border border-noir bg-noir px-4 py-2 text-xs font-semibold tracking-wider text-cream transition hover:border-gold hover:text-gold sm:inline-flex"
            >
              ĐĂNG NHẬP
            </motion.button>
          )}

          {/* Cart Trigger */}
          <motion.button
            whileTap={{ scale: 0.92 }}
            onClick={() => setDrawerOpen(true)}
            className="relative flex items-center gap-1.5 rounded-full bg-noir px-3.5 py-2 text-cream transition hover:bg-leather"
            aria-label="Mở giỏ hàng"
          >
            <ShoppingBag className="h-4 w-4 text-gold" />
            <span className="text-xs font-semibold">{cart.total_items || 0}</span>
          </motion.button>

          {/* Mobile Menu Toggle */}
          <button
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-noir lg:hidden"
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-noir/10 bg-cream lg:hidden"
          >
            <div className="flex flex-col space-y-3 px-6 py-5">
              {navItems.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-noir/90 hover:text-leather"
                >
                  {item.label}
                </Link>
              ))}
              <div className="flex flex-wrap gap-2 border-t border-noir/10 pt-4">
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full bg-noir px-4 py-2 text-xs font-semibold text-gold"
                  >
                    Admin Dashboard
                  </Link>
                )}
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="rounded-full border border-noir/20 px-4 py-2 text-xs font-medium text-noir"
                    >
                      Tài khoản &amp; Đơn hàng
                    </Link>
                    <button
                      onClick={() => {
                        setMobileOpen(false);
                        handleLogout();
                      }}
                      className="rounded-full border border-rose-200 px-4 py-2 text-xs font-medium text-rose-600"
                    >
                      Đăng xuất
                    </button>
                  </>
                ) : (
                  <Link
                    to="/auth"
                    onClick={() => setMobileOpen(false)}
                    className="rounded-full bg-noir px-5 py-2 text-xs font-semibold text-gold"
                  >
                    Đăng nhập / Đăng ký
                  </Link>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
