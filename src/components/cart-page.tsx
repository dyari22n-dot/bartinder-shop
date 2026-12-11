"use client";

import { useMemo, useSyncExternalStore } from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product, ProductColor } from "@/lib/types";
import { pickLocale } from "@/lib/i18n";
import { cartTotals, formatCartTotals } from "@/lib/whatsapp";
import { ProductPrice } from "./product-price";
import { useLocale } from "./locale-provider";
import { useCart } from "@/store/cart";
import { BrandLogo } from "./brand-logo";

type CartPageLine = {
  product: Product;
  color: ProductColor | undefined;
  colorId: string | undefined;
  quantity: number;
};

export function CartPage({ catalog }: { catalog: Product[] }) {
  const { locale, t } = useLocale();
  const { items, setQuantity, remove, count } = useCart();
  const hydrated = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

  const lines = useMemo((): CartPageLine[] => {
    return items
      .map((item) => {
        const product = catalog.find((p) => p.id === item.productId);
        if (!product) return null;
        const color = product.colorVariants?.find(
          (variant) => variant.id === item.colorId,
        );
        return { product, color, colorId: item.colorId, quantity: item.quantity };
      })
      .filter((line): line is CartPageLine => line !== null);
  }, [items, catalog]);

  const totals = useMemo(() => cartTotals(lines), [lines]);

  if (!hydrated) {
    return <p className="text-sm text-bk-muted">…</p>;
  }

  if (count() === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-12 text-center">
        <BrandLogo size={80} />
        <p className="text-bk-muted">{t.emptyCart}</p>
        <Link href="/categories" className="btn-primary w-full max-w-xs">
          {t.shopNow}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="text-lg font-bold text-white">{t.cart}</h1>
      <ul className="flex flex-col gap-3">
        {lines.map(({ product, color, colorId, quantity }) => (
          <li
            key={`${product.id}-${colorId ?? "default"}`}
            className="glass flex gap-3 rounded-2xl p-3"
          >
            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-bk-deep">
              {color?.imageUrl ||
              product.imageUrl ||
              product.colorVariants?.[0]?.imageUrl ? (
                <Image
                  src={
                    color?.imageUrl ??
                    product.imageUrl ??
                    product.colorVariants?.[0]?.imageUrl ??
                    ""
                  }
                  alt=""
                  fill
                  className="object-cover"
                />
              ) : (
                <BrandLogo size={56} className="p-1" />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="truncate text-sm font-semibold">
                {pickLocale(locale, product)}
              </p>
              {color ? (
                <p className="text-xs text-bk-muted">
                  {locale === "en" ? "Color" : locale === "ar" ? "اللون" : "ڕەنگ"}:{" "}
                  {color.name}
                </p>
              ) : null}
              <p className="text-xs text-bk-accent">
                <ProductPrice product={product} />
              </p>
              <div className="mt-1 flex items-center gap-2">
                <button
                  type="button"
                  className="h-8 w-8 rounded-lg bg-white/10"
                  onClick={() => setQuantity(product.id, quantity - 1, colorId)}
                >
                  −
                </button>
                <span className="text-sm">{quantity}</span>
                <button
                  type="button"
                  className="h-8 w-8 rounded-lg bg-white/10"
                  onClick={() => setQuantity(product.id, quantity + 1, colorId)}
                >
                  +
                </button>
                <button
                  type="button"
                  className="ms-auto text-xs text-red-300"
                  onClick={() => remove(product.id, colorId)}
                >
                  ×
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <div className="glass rounded-2xl p-4">
        <div className="flex justify-between text-sm">
          <span className="text-bk-muted">{t.total}</span>
          <span className="font-bold text-bk-accent">
            {formatCartTotals(totals)}
          </span>
        </div>
        <Link href="/checkout" className="btn-primary mt-4 block">
          {t.checkout}
        </Link>
      </div>
    </div>
  );
}