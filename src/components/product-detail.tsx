"use client";

import Image from "next/image";
import { BrandLogo } from "./brand-logo";
import type { Product } from "@/lib/types";
import { pickLocale } from "@/lib/i18n";
import { ProductPrice } from "./product-price";
import { useLocale } from "./locale-provider";
import { useCart } from "@/store/cart";
import { useState } from "react";

function description(product: Product, locale: "ckb" | "ar" | "en") {
  if (locale === "ckb") return product.descriptionCkb;
  if (locale === "ar") return product.descriptionAr;
  return product.descriptionEn;
}

export function ProductDetail({ product }: { product: Product }) {
  const { locale, t } = useLocale();
  const add = useCart((s) => s.add);
  const name = pickLocale(locale, product);
  const desc = description(product, locale);
  const colors = product.colorVariants ?? [];
  const images =
    product.imageUrls?.length
      ? product.imageUrls
      : product.imageUrl
        ? [product.imageUrl]
        : [];
  const [selection, setSelection] = useState<{
    productId: string;
    colorId?: string;
    imageIndex: number;
  }>(() => ({
    productId: product.id,
    colorId: colors[0]?.id,
    imageIndex: 0,
  }));
  const currentSelection = selection.productId === product.id;
  const selectedColor = currentSelection
    ? selection.colorId
      ? colors.find((color) => color.id === selection.colorId) ?? colors[0]
      : undefined
    : colors[0];
  const selectedImageIndex = currentSelection ? selection.imageIndex : 0;
  const selectedImage =
    selectedColor?.imageUrl ?? images[selectedImageIndex] ?? images[0];

  return (
    <div className="flex flex-col gap-4 pb-4">
      <div className="glass relative aspect-square overflow-hidden rounded-3xl">
        {selectedImage ? (
          <Image
            src={selectedImage}
            alt={name}
            fill
            className="object-cover"
            sizes="448px"
            priority
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 bg-bk-deep/50">
            <BrandLogo size={96} className="opacity-85" />
          </div>
        )}
      </div>
      {colors.length > 0 ? (
        <div>
          <p className="mb-2 text-sm font-semibold text-white">
            ڕەنگ{selectedColor ? `: ${selectedColor.name}` : ""}
          </p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="ڕەنگی بەرهەم">
            {colors.map((color) => (
              <button
                key={color.id}
                type="button"
                className={`flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs ${
                  selectedColor?.id === color.id
                    ? "border-bk-accent text-white"
                    : "border-white/15 text-bk-muted"
                }`}
                aria-label={color.name}
                aria-pressed={selectedColor?.id === color.id}
                onClick={() =>
                  setSelection({
                    productId: product.id,
                    colorId: color.id,
                    imageIndex: 0,
                  })
                }
              >
                <span
                  className="h-4 w-4 rounded-full border border-white/30"
                  style={{ backgroundColor: color.hex }}
                />
                {color.name}
              </button>
            ))}
          </div>
        </div>
      ) : null}
      {images.length > 1 ? (
        <div className="flex gap-2 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              className={`relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 ${
                !selectedColor && index === selectedImageIndex
                  ? "border-bk-accent"
                  : "border-transparent"
              }`}
              aria-label={`وێنەی ${index + 1}`}
              aria-pressed={!selectedColor && index === selectedImageIndex}
              onClick={() =>
                setSelection({
                  productId: product.id,
                  colorId: undefined,
                  imageIndex: index,
                })
              }
            >
              <Image
                src={image}
                alt=""
                fill
                className="object-cover"
                sizes="64px"
              />
            </button>
          ))}
        </div>
      ) : null}
      <div>
        <h1 className="text-xl font-bold text-white">{name}</h1>
        <p className="mt-2 text-2xl font-bold text-bk-accent">
          <ProductPrice product={product} />
        </p>
        {desc ? (
          <p className="mt-3 text-sm leading-relaxed text-bk-muted">{desc}</p>
        ) : null}
      </div>
      <button
        type="button"
        className="btn-primary"
        onClick={() => add(product, selectedColor?.id)}
      >
        {t.addToCart}
      </button>
    </div>
  );
}