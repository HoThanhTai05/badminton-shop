import { createContext, useContext, useEffect, useState, useCallback } from "react";
import toast from "react-hot-toast";
import { cartAPI } from "../services/api";
import { useAuth } from "./AuthContext";

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [cart, setCart] = useState({ items: [], total_items: 0, total_amount: 0 });
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      setCart({ items: [], total_items: 0, total_amount: 0 });
      return;
    }
    try {
      const { data } = await cartAPI.get();
      setCart(data);
    } catch {
      setCart({ items: [], total_items: 0, total_amount: 0 });
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchCart();
  }, [fetchCart]);

  const addToCart = async (variantId, quantity = 1, openDrawer = true) => {
    if (!isAuthenticated) {
      toast.error("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.");
      return false;
    }
    if (!variantId) {
      toast.error("Vui lòng chọn phân loại sản phẩm (trọng lượng/size).");
      return false;
    }
    setBusy(true);
    try {
      const { data } = await cartAPI.add(variantId, quantity);
      setCart(data);
      toast.success("Đã thêm vào giỏ hàng!");
      if (openDrawer) setDrawerOpen(true);
      return true;
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể thêm vào giỏ hàng.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (quantity < 1) return removeItem(itemId);
    setBusy(true);
    try {
      const { data } = await cartAPI.update(itemId, quantity);
      setCart(data);
    } catch (err) {
      toast.error(err.response?.data?.detail || "Không thể cập nhật số lượng.");
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (itemId) => {
    setBusy(true);
    try {
      const { data } = await cartAPI.remove(itemId);
      setCart(data);
      toast.success("Đã xóa sản phẩm khỏi giỏ.");
    } catch {
      toast.error("Không thể xóa sản phẩm.");
    } finally {
      setBusy(false);
    }
  };

  const clearCart = async () => {
    if (!isAuthenticated) return;
    try {
      const { data } = await cartAPI.clear();
      setCart(data);
    } catch {
      // ignore
    }
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        drawerOpen,
        setDrawerOpen,
        busy,
        fetchCart,
        addToCart,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
