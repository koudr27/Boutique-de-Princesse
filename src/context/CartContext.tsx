import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { CartItem } from '@/src/types/store';

const STORAGE_KEY = 'bp_cart_v1';

interface CartContextValue {
  items: CartItem[];
  totalCount: number;
  subtotal: number;
  badgePulseKey: number;
  addItem: (item: Omit<CartItem, 'key'>) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clearCart: () => void;
  syncPrices: (updates: Array<{ productId: number; price: number | null }>) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function buildCartItemKey(
  productId: number,
  colorId: number | null,
  sizeId: number | null
): string {
  return `${productId}:${colorId ?? 'none'}:${sizeId ?? 'none'}`;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>(loadInitialCart);
  const [badgePulseKey, setBadgePulseKey] = useState(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [items]);

  const addItem = useCallback((incoming: Omit<CartItem, 'key'>) => {
    const key = buildCartItemKey(incoming.productId, incoming.colorId, incoming.sizeId);
    setItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.key === key);
      if (existingIdx >= 0) {
        const next = [...prev];
        next[existingIdx] = {
          ...next[existingIdx],
          quantity: Math.min(20, next[existingIdx].quantity + incoming.quantity),
          unitPrice: incoming.unitPrice,
          image: incoming.image || next[existingIdx].image,
        };
        return next;
      }
      return [...prev, { ...incoming, key }];
    });
    setBadgePulseKey((k) => k + 1);
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    if (quantity <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    const clamped = Math.min(20, Math.max(1, quantity));
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: clamped } : i)));
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const syncPrices = useCallback((updates: Array<{ productId: number; price: number | null }>) => {
    const priceMap = new Map<number, number>();
    for (const u of updates) {
      if (typeof u.price === 'number') priceMap.set(u.productId, u.price);
    }
    if (priceMap.size === 0) return;
    setItems((prev) =>
      prev.map((item) => {
        const nextPrice = priceMap.get(item.productId);
        return typeof nextPrice === 'number' && nextPrice !== item.unitPrice
          ? { ...item, unitPrice: nextPrice }
          : item;
      })
    );
  }, []);

  const totalCount = useMemo(
    () => items.reduce((acc, item) => acc + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((acc, item) => acc + item.unitPrice * item.quantity, 0),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      totalCount,
      subtotal,
      badgePulseKey,
      addItem,
      updateQuantity,
      removeItem,
      clearCart,
      syncPrices,
    }),
    [items, totalCount, subtotal, badgePulseKey, addItem, updateQuantity, removeItem, clearCart, syncPrices]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
