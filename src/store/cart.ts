"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Product } from "@/lib/types";

export type CartItem = {
  productId: string;
  quantity: number;
  colorId?: string;
};

type CartState = {
  items: CartItem[];
  add: (product: Product, colorId?: string) => void;
  remove: (productId: string, colorId?: string) => void;
  setQuantity: (productId: string, quantity: number, colorId?: string) => void;
  clear: () => void;
  count: () => number;
};

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (product, colorId) =>
        set((state) => {
          const existing = state.items.find(
            (i) => i.productId === product.id && i.colorId === colorId,
          );
          if (existing) {
            return {
              items: state.items.map((i) =>
                i.productId === product.id && i.colorId === colorId
                  ? { ...i, quantity: i.quantity + 1 }
                  : i,
              ),
            };
          }
          return {
            items: [
              ...state.items,
              { productId: product.id, quantity: 1, colorId },
            ],
          };
        }),
      remove: (productId, colorId) =>
        set((state) => ({
          items: state.items.filter(
            (i) => i.productId !== productId || i.colorId !== colorId,
          ),
        })),
      setQuantity: (productId, quantity, colorId) =>
        set((state) => ({
          items: state.items
            .map((i) =>
              i.productId === productId && i.colorId === colorId
                ? { ...i, quantity: Math.max(1, quantity) }
                : i,
            )
            .filter((i) => i.quantity > 0),
        })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
    }),
    { name: "bartender-kurd-cart" },
  ),
);