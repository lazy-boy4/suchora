"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
} from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteConfig } from "@/contexts/SiteConfigContext";
import { calculateOrderTotals } from "@/lib/commerce";

export interface CartItem {
  id: string;
  productId?: string;
  variantId?: string | null;
  name: string;
  subtitle: string;
  size: string;
  price: number;
  quantity: number;
  image: string;
  slug: string;
}

interface CartState {
  items: CartItem[];
  isLoading: boolean;
}

type CartAction =
  | { type: "SET_ITEMS"; payload: CartItem[] }
  | { type: "ADD_ITEM"; payload: CartItem }
  | { type: "UPDATE_QUANTITY"; payload: { id: string; quantity: number } }
  | { type: "REMOVE_ITEM"; payload: string }
  | { type: "CLEAR_CART" }
  | { type: "SET_LOADING"; payload: boolean };

interface CartContextType {
  items: CartItem[];
  isLoading: boolean;
  addItem: (item: Omit<CartItem, "quantity"> & { quantity?: number }) => void;
  updateQuantity: (id: string, quantity: number) => void;
  removeItem: (id: string) => void;
  clearCart: () => void;
  getItemCount: () => number;
  getSubtotal: () => number;
  getShipping: (zoneId?: string | null) => number;
  getTax: () => number;
  getTotal: (zoneId?: string | null) => number;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const CART_STORAGE_KEY = "suchora_cart";
const MAX_QUANTITY_PER_ITEM = 10;
const MAX_ITEMS_IN_CART = 20;

const isValidCartItem = (item: unknown): item is CartItem => {
  if (typeof item !== "object" || item === null) return false;
  const obj = item as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.name === "string" &&
    typeof obj.price === "number" &&
    obj.price >= 0 &&
    obj.price <= 500000 &&
    typeof obj.quantity === "number" &&
    obj.quantity >= 1 &&
    obj.quantity <= MAX_QUANTITY_PER_ITEM
  );
};

const loadGuestCart = (): CartItem[] => {
  if (typeof window === "undefined") return [];
  try {
    const stored = localStorage.getItem(CART_STORAGE_KEY);
    if (!stored) return [];
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidCartItem).slice(0, MAX_ITEMS_IN_CART);
  } catch {
    localStorage.removeItem(CART_STORAGE_KEY);
    return [];
  }
};

const saveGuestCart = (items: CartItem[]): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
};

const clearGuestCart = (): void => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch {
    // Ignore
  }
};

const cartReducer = (state: CartState, action: CartAction): CartState => {
  switch (action.type) {
    case "SET_ITEMS":
      return { ...state, items: action.payload, isLoading: false };

    case "ADD_ITEM": {
      const existingIndex = state.items.findIndex(
        (item) => item.id === action.payload.id
      );
      if (existingIndex >= 0) {
        const newItems = state.items.map((item, index) =>
          index === existingIndex
            ? {
                ...item,
                quantity: Math.min(
                  item.quantity + action.payload.quantity,
                  MAX_QUANTITY_PER_ITEM
                ),
              }
            : item
        );
        return { ...state, items: newItems };
      }

      if (state.items.length >= MAX_ITEMS_IN_CART) return state;
      return {
        ...state,
        items: [
          ...state.items,
          {
            ...action.payload,
            quantity: Math.max(
              1,
              Math.min(action.payload.quantity, MAX_QUANTITY_PER_ITEM)
            ),
          },
        ],
      };
    }

    case "UPDATE_QUANTITY": {
      const validQuantity = Math.max(
        1,
        Math.min(action.payload.quantity, MAX_QUANTITY_PER_ITEM)
      );
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === action.payload.id
            ? { ...item, quantity: validQuantity }
            : item
        ),
      };
    }

    case "REMOVE_ITEM":
      return {
        ...state,
        items: state.items.filter((item) => item.id !== action.payload),
      };

    case "CLEAR_CART":
      return { ...state, items: [] };

    case "SET_LOADING":
      return { ...state, isLoading: action.payload };

    default:
      return state;
  }
};

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const { config: siteConfig } = useSiteConfig();
  const [state, dispatch] = useReducer(cartReducer, {
    items: [],
    isLoading: true,
  });
  const syncedAuthRef = useRef(false);
  const guestHydratedRef = useRef(false);

  useEffect(() => {
    if (guestHydratedRef.current) return;
    guestHydratedRef.current = true;
    dispatch({ type: "SET_ITEMS", payload: loadGuestCart() });
  }, []);

  useEffect(() => {
    if (authLoading) return;

    if (!isAuthenticated) {
      if (syncedAuthRef.current) {
        syncedAuthRef.current = false;
        dispatch({ type: "SET_ITEMS", payload: loadGuestCart() });
      }
      return;
    }

    if (syncedAuthRef.current) return;
    syncedAuthRef.current = true;

    const syncServerCart = async () => {
      const guestItems = loadGuestCart();
      const uuidItems = guestItems
        .filter((i) => i.productId)
        .map((i) => ({
          productId: i.productId!,
          variantId: i.variantId ?? null,
          quantity: i.quantity,
        }));

      try {
        let res: Response;
        if (uuidItems.length > 0) {
          res = await fetch("/api/cart", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            body: JSON.stringify({ items: uuidItems }),
          });
          clearGuestCart();
        } else {
          res = await fetch("/api/cart", { credentials: "include" });
        }

        if (res.ok) {
          const body = (await res.json()) as { data?: { items?: CartItem[] } };
          dispatch({ type: "SET_ITEMS", payload: body.data?.items ?? [] });
          return;
        }
      } catch {
        // Fallback to empty/local items if DB unavailable
      }
      dispatch({ type: "SET_ITEMS", payload: guestItems });
    };

    void syncServerCart();
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (guestHydratedRef.current && !state.isLoading && !isAuthenticated) {
      saveGuestCart(state.items);
    }
  }, [state.items, state.isLoading, isAuthenticated]);

  const addItem = useCallback(
    (item: Omit<CartItem, "quantity"> & { quantity?: number }) => {
      const quantity = Math.max(
        1,
        Math.min(item.quantity ?? 1, MAX_QUANTITY_PER_ITEM)
      );
      dispatch({ type: "ADD_ITEM", payload: { ...item, quantity } });

      if (isAuthenticated && item.productId) {
        void fetch("/api/cart/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            productId: item.productId,
            variantId: item.variantId ?? null,
            quantity,
          }),
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((body: { data?: { items?: CartItem[] } } | null) => {
            if (body?.data?.items) {
              dispatch({ type: "SET_ITEMS", payload: body.data.items });
            }
          })
          .catch(() => undefined);
      }
    },
    [isAuthenticated]
  );

  const updateQuantity = useCallback(
    (id: string, quantity: number) => {
      const validQty = Math.max(1, Math.min(quantity, MAX_QUANTITY_PER_ITEM));
      const target = state.items.find((i) => i.id === id);
      dispatch({
        type: "UPDATE_QUANTITY",
        payload: { id, quantity: validQty },
      });

      if (isAuthenticated && target?.productId) {
        void fetch("/api/cart/items", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            productId: target.productId,
            variantId: target.variantId ?? null,
            quantity: validQty,
          }),
        }).catch(() => undefined);
      }
    },
    [isAuthenticated, state.items]
  );

  const removeItem = useCallback(
    (id: string) => {
      const target = state.items.find((i) => i.id === id);
      dispatch({ type: "REMOVE_ITEM", payload: id });

      if (isAuthenticated && target?.productId) {
        void fetch("/api/cart/items", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({
            productId: target.productId,
            variantId: target.variantId ?? null,
          }),
        }).catch(() => undefined);
      }
    },
    [isAuthenticated, state.items]
  );

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
    clearGuestCart();
    if (isAuthenticated) {
      void fetch("/api/cart", {
        method: "DELETE",
        credentials: "include",
      }).catch(() => undefined);
    }
  }, [isAuthenticated]);

  const totals = useMemo(
    () =>
      calculateOrderTotals({
        items: state.items.map((item) => ({
          unitPrice: item.price,
          quantity: item.quantity,
          productId: item.productId,
        })),
        siteConfig,
      }),
    [state.items, siteConfig]
  );

  const getItemCount = useCallback(
    () => state.items.reduce((sum, item) => sum + item.quantity, 0),
    [state.items]
  );

  const getSubtotal = useCallback(() => totals.subtotal, [totals.subtotal]);

  const getShipping = useCallback(
    (zoneId?: string | null) => {
      if (!zoneId) return totals.shippingCost;
      return calculateOrderTotals({
        items: state.items.map((item) => ({
          unitPrice: item.price,
          quantity: item.quantity,
          productId: item.productId,
        })),
        siteConfig,
        shippingZoneId: zoneId,
      }).shippingCost;
    },
    [state.items, siteConfig, totals.shippingCost]
  );

  const getTax = useCallback(() => totals.taxAmount, [totals.taxAmount]);

  const getTotal = useCallback(
    (zoneId?: string | null) => {
      if (!zoneId) return totals.total;
      return calculateOrderTotals({
        items: state.items.map((item) => ({
          unitPrice: item.price,
          quantity: item.quantity,
          productId: item.productId,
        })),
        siteConfig,
        shippingZoneId: zoneId,
      }).total;
    },
    [state.items, siteConfig, totals.total]
  );

  const value: CartContextType = {
    items: state.items,
    isLoading: state.isLoading,
    addItem,
    updateQuantity,
    removeItem,
    clearCart,
    getItemCount,
    getSubtotal,
    getShipping,
    getTax,
    getTotal,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
};

export const useCart = (): CartContextType => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return context;
};
