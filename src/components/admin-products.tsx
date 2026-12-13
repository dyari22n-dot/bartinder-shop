"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import type { Brand, Category, Product, ProductColor } from "@/lib/types";
import { adminPostJson, adminUploadImage, scrollToAdminForm } from "@/lib/admin-api";
import { reloadAdmin } from "@/lib/admin-mutate";
import { parsePriceIqdText, parsePriceUsdText } from "@/lib/price-input";
import { formatIqd, formatUsd } from "@/lib/whatsapp";

type ProductColorDraft = ProductColor & { file?: File };

export function AdminProducts({
  categories,
  products,
  brands,
}: {
  categories: Category[];
  products: Product[];
  brands: Brand[];
}) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busyImage, setBusyImage] = useState(false);
  const [moreFields, setMoreFields] = useState(false);
  const [pendingFiles, setPendingFiles] = useState<File[]>([]);
  const [colorDrafts, setColorDrafts] = useState<ProductColorDraft[]>([]);
  const [priceText, setPriceText] = useState("");
  const [usdText, setUsdText] = useState("");
  const [editing, setEditing] = useState<Partial<Product> & { isNew?: boolean }>(
    {},
  );

  const showForm = Boolean(editing.isNew || editing.id);

  const syncPriceText = (iqd: number | undefined) => {
    setPriceText(iqd && iqd > 0 ? String(iqd) : "");
  };

  const syncUsdText = (usd: number | undefined) => {
    setUsdText(usd != null && usd > 0 ? String(usd) : "");
  };

  const openForm = (next: Partial<Product> & { isNew?: boolean }) => {
    setEditing(next);
    setError(null);
    setSuccess(null);
    scrollToAdminForm();
  };

  const startNew = (categoryId?: string) => {
    setPendingFiles([]);
    setColorDrafts([]);
    setMoreFields(false);
    syncPriceText(0);
    syncUsdText(undefined);
    openForm({
      isNew: true,
      categoryId: categoryId ?? categories[0]?.id ?? "",
      nameCkb: "",
      priceIqd: 0,
      imageUrl: "",
      imageUrls: [],
      active: true,
      descriptionCkb: "",
    });
  };

  const uploadImage = async (file: File) => {
    return adminUploadImage(file);
  };

  const save = () =>
    start(async () => {
      setError(null);
      if (!editing.categoryId || !editing.nameCkb?.trim()) {
        setError("ناو + بەش پێویستە");
        return;
      }
      const priceIqd = priceText.trim()
        ? parsePriceIqdText(priceText)
        : Number(editing.priceIqd) || 0;
      const priceUsd = usdText.trim()
        ? parsePriceUsdText(usdText)
        : Number(editing.priceUsd) || 0;
      if (priceIqd <= 0 && priceUsd <= 0) {
        setError("نرخ بنووسە (ژمارەی ئینگلیزی 123 یان عەرەبی ١٢٣)");
        return;
      }
      if (
        colorDrafts.some(
          (color) => !color.name.trim() || (!color.file && !color.imageUrl.trim()),
        )
      ) {
        setError("هەموو ڕەنگێک ناو و وێنەی تایبەتی دەوێت");
        return;
      }
      setBusyImage(
        pendingFiles.length > 0 || colorDrafts.some((color) => Boolean(color.file)),
      );
      try {
        const uploadedUrls = await Promise.all(pendingFiles.map(uploadImage));
        const imageUrls = [...(editing.imageUrls ?? []), ...uploadedUrls];
        const imageUrl = imageUrls[0] || editing.imageUrl?.trim() || undefined;
        const colorVariants = await Promise.all(
          colorDrafts.map(async ({ file, ...color }) => ({
            ...color,
            name: color.name.trim(),
            imageUrl: file ? await uploadImage(file) : color.imageUrl.trim(),
          })),
        );
        const name = editing.nameCkb.trim();
        const desc = editing.descriptionCkb?.trim();
        const previousProduct = editing.id
          ? products.find((product) => product.id === editing.id)
          : undefined;
        const changedTranslation = (
          value: string | undefined,
          previous: string | undefined,
        ) =>
          value !== undefined && value.trim() !== previous?.trim()
            ? value.trim()
            : undefined;
        const res = await adminPostJson<{
          ok?: boolean;
          error?: string;
          translationStatus?: "translated" | "not_needed" | "not_configured" | "partial" | "failed";
        }>("/api/admin/products", {
          op: "save",
          product: {
            id: editing.isNew ? undefined : editing.id,
            categoryId: editing.categoryId,
            brandId: editing.brandId || undefined,
            nameCkb: name,
            nameAr: changedTranslation(editing.nameAr, previousProduct?.nameAr),
            nameEn: changedTranslation(editing.nameEn, previousProduct?.nameEn),
            descriptionCkb: desc || undefined,
            descriptionAr: changedTranslation(
              editing.descriptionAr,
              previousProduct?.descriptionAr,
            ),
            descriptionEn: changedTranslation(
              editing.descriptionEn,
              previousProduct?.descriptionEn,
            ),
            priceIqd,
            priceUsd: priceUsd > 0 ? priceUsd : undefined,
            imageUrl,
            imageUrls,
            colorVariants,
            active: editing.active ?? true,
          },
        });
        if (!res.ok) {
          setError(res.error ?? "هەڵە");
          setSuccess(null);
          return;
        }
        setSuccess(
          res.translationStatus === "not_configured"
            ? "پاشەکەوت کرا؛ وەرگێڕانی خۆکار چالاک نییە — GOOGLE_TRANSLATE_API_KEY ڕێکبخە"
            : res.translationStatus === "failed" ||
                res.translationStatus === "partial"
              ? "پاشەکەوت کرا؛ وەرگێڕان سەرنەکەوت یان تەواو نەبوو — کلیلی API و quota بپشکنە و دووبارە هەوڵبدە"
              : res.translationStatus === "translated"
                ? "پاشەکەوت کرا و وەرگێڕانی پێویست بۆ عەرەبی/ئینگلیزی کرا ✓"
                : "پاشەکەوت کرا ✓",
        );
        setEditing({});
        setPendingFiles([]);
        setColorDrafts([]);
        setPriceText("");
        setUsdText("");
        setTimeout(() => reloadAdmin(), 400);
      } catch (e) {
        setError(e instanceof Error ? e.message : "هەڵە");
      } finally {
        setBusyImage(false);
      }
    });

  return (
    <section className="glass mb-6 rounded-2xl p-4">
      <p className="mb-0.5 text-[10px] font-semibold text-bk-accent">هەنگاو ٣</p>
      <h2 className="mb-1 text-sm font-bold text-bk-accent">بەرهەم — خێرا</h2>
      <p className="mb-3 text-xs text-bk-muted">
        ناو و وردەکاریی کوردی بنووسە — عەرەبی/ئینگلیزی خۆکار وەردەگێڕدرێن
      </p>

      {categories.length === 0 ? (
        <p className="mb-3 rounded-xl border border-amber-400/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-100">
          پێش بەرهەم، لە <strong>هەنگاو ١ · بەشەکان</strong> لانیکەم یەک بەش زیاد
          بکە — دووبارە بگەڕێرەوە بۆ ئێرە.
        </p>
      ) : null}

      {categories.length > 0 ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {categories.slice(0, 6).map((c) => (
            <button
              key={c.id}
              type="button"
              className="rounded-full border border-white/15 px-3 py-1.5 text-[11px] text-white"
              onClick={() => startNew(c.id)}
            >
              + {c.nameCkb}
            </button>
          ))}
        </div>
      ) : null}

      <button
        type="button"
        className="btn-outline mb-3 w-full text-xs"
        onClick={() => startNew()}
      >
        + بەرهەمی نوێ
      </button>

      {error ? (
        <p className="mb-2 rounded-lg border border-red-400/40 bg-red-500/10 px-2 py-1.5 text-xs text-red-200">
          {error}
        </p>
      ) : null}
      {success ? (
        <p className="mb-2 rounded-lg border border-emerald-400/40 bg-emerald-500/10 px-2 py-1.5 text-xs text-emerald-200">
          {success}
        </p>
      ) : null}

      {showForm ? (
        <div
          id="admin-active-form"
          className="mb-3 flex flex-col gap-2 rounded-xl border border-bk-accent/30 bg-white/5 p-3"
        >
          <select
            value={editing.categoryId ?? ""}
            onChange={(e) =>
              setEditing((s) => ({ ...s, categoryId: e.target.value }))
            }
          >
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nameCkb}
              </option>
            ))}
          </select>
          <div className="rounded-lg border border-bk-accent/40 bg-bk-accent/10 p-2">
            <label className="mb-1 block text-xs font-bold text-bk-accent">
              نرخ IQD (دینار) *
            </label>
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder="15000 یان ١٥٠٠٠"
              className="text-base font-semibold"
              value={priceText}
              onChange={(e) => {
                setPriceText(e.target.value);
                setEditing((s) => ({
                  ...s,
                  priceIqd: parsePriceIqdText(e.target.value),
                }));
              }}
            />
            {priceText ? (
              <p className="mt-1 text-sm font-semibold text-bk-accent">
                {formatIqd(parsePriceIqdText(priceText))}
              </p>
            ) : (
              <p className="mt-1 text-[10px] text-bk-muted">
                لانیکەم یەکێک: IQD یان $
              </p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-white/90">
              نرخ $ (دۆلار)
            </label>
            <input
              type="text"
              inputMode="decimal"
              autoComplete="off"
              placeholder="12 یان 12.5"
              value={usdText}
              onChange={(e) => {
                setUsdText(e.target.value);
                setEditing((s) => ({
                  ...s,
                  priceUsd: parsePriceUsdText(e.target.value) || undefined,
                }));
              }}
            />
            {usdText ? (
              <p className="mt-1 text-sm font-semibold text-white/90">
                {formatUsd(parsePriceUsdText(usdText))}
              </p>
            ) : null}
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-white">ناو (کوردی) *</label>
            <input
              placeholder="تەنها لێرە بنووسە"
              value={editing.nameCkb ?? ""}
              onChange={(e) => setEditing((s) => ({ ...s, nameCkb: e.target.value }))}
            />
            <p className="mt-1 text-[10px] text-bk-muted">
              عەرەبی و ئینگلیزی پێویست نییە — لە فرۆشگا هەمان ناو دەردەکەوێت
            </p>
          </div>
          <div>
            <label className="mb-1 block text-[10px] text-bk-muted">
              زانیاری بەرهەم (ئارەزوومەندانە)
            </label>
            <textarea
              rows={3}
              placeholder="قەبارە، تام، تێبینی… کڕیار لە وردەکاری بەرهەم دەبینێت"
              className="resize-y text-xs"
              value={editing.descriptionCkb ?? ""}
              onChange={(e) =>
                setEditing((s) => ({ ...s, descriptionCkb: e.target.value }))
              }
            />
          </div>
          <div className="flex gap-2">
            <label className="btn-outline flex-1 cursor-pointer text-center text-xs">
              وێنە لە ئامێر هەڵبژێرە
              <input
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                disabled={busyImage || pending}
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length) {
                    setPendingFiles((current) => [...current, ...files]);
                    setError(null);
                  }
                  e.target.value = "";
                }}
              />
            </label>
            <label className="btn-outline flex-1 cursor-pointer text-center text-xs">
              وێنە بە کامێرا بگرە
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                disabled={busyImage || pending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    setPendingFiles((current) => [...current, file]);
                    setError(null);
                  }
                  e.target.value = "";
                }}
              />
            </label>
          </div>
          {((editing.imageUrls?.length ?? 0) > 0 || pendingFiles.length > 0) ? (
            <ul className="grid grid-cols-3 gap-2">
              {(editing.imageUrls ?? []).map((url, index) => (
                <li key={`${url}-${index}`} className="relative">
                  <div className="relative aspect-square overflow-hidden rounded-xl">
                    <Image
                      src={url}
                      alt=""
                      fill
                      className="object-cover"
                      unoptimized
                    />
                  </div>
                  <button
                    type="button"
                    className="absolute right-1 top-1 rounded-full bg-black/75 px-2 py-1 text-[10px] text-white"
                    aria-label="سڕینەوەی وێنە"
                    onClick={() =>
                      setEditing((current) => {
                        const imageUrls = (current.imageUrls ?? []).filter(
                          (_, imageIndex) => imageIndex !== index,
                        );
                        return {
                          ...current,
                          imageUrls,
                          imageUrl: imageUrls[0] ?? "",
                        };
                      })
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
              {pendingFiles.map((file, index) => (
                <li
                  key={`${file.name}-${file.lastModified}-${index}`}
                  className="relative flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-white/10 p-2 text-center text-[10px] text-bk-accent"
                >
                  <span className="line-clamp-3">{file.name}</span>
                  <button
                    type="button"
                    className="absolute right-1 top-1 rounded-full bg-black/75 px-2 py-1 text-[10px] text-white"
                    aria-label="سڕینەوەی وێنەی هەڵبژێردراو"
                    onClick={() =>
                      setPendingFiles((current) =>
                        current.filter((_, fileIndex) => fileIndex !== index),
                      )
                    }
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="rounded-xl border border-white/10 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-white">ڕەنگ و وێنەی بەرهەم</p>
                <p className="text-[10px] text-bk-muted">
                  بۆ هەر ڕەنگێک ناو، پەلێت و یەک وێنە دابنێ
                </p>
              </div>
              <button
                type="button"
                className="btn-outline text-[10px]"
                onClick={() =>
                  setColorDrafts((current) => [
                    ...current,
                    {
                      id: crypto.randomUUID(),
                      name: "",
                      hex: "#000000",
                      imageUrl: "",
                    },
                  ])
                }
              >
                + ڕەنگ
              </button>
            </div>
            {colorDrafts.length > 0 ? (
              <ul className="flex flex-col gap-3">
                {colorDrafts.map((color, index) => (
                  <li
                    key={color.id}
                    className="flex flex-col gap-2 rounded-lg bg-white/5 p-2"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        aria-label={`پەلێتی ڕەنگ ${index + 1}`}
                        className="h-10 w-12 shrink-0 cursor-pointer p-1"
                        value={color.hex || "#000000"}
                        onChange={(event) =>
                          setColorDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, hex: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                      <input
                        type="text"
                        placeholder="ناوی ڕەنگ"
                        aria-label={`ناوی ڕەنگ ${index + 1}`}
                        value={color.name}
                        onChange={(event) =>
                          setColorDrafts((current) =>
                            current.map((item, itemIndex) =>
                              itemIndex === index
                                ? { ...item, name: event.target.value }
                                : item,
                            ),
                          )
                        }
                      />
                      <button
                        type="button"
                        className="shrink-0 text-red-300"
                        aria-label={`سڕینەوەی ڕەنگ ${index + 1}`}
                        onClick={() =>
                          setColorDrafts((current) =>
                            current.filter((_, itemIndex) => itemIndex !== index),
                          )
                        }
                      >
                        ×
                      </button>
                    </div>
                    <label className="btn-outline cursor-pointer text-center text-[10px]">
                      {color.file?.name ||
                        (color.imageUrl ? "گۆڕینی وێنەی ڕەنگ" : "وێنەی ڕەنگ هەڵبژێرە")}
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        className="sr-only"
                        disabled={busyImage || pending}
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          if (file) {
                            setColorDrafts((current) =>
                              current.map((item, itemIndex) =>
                                itemIndex === index ? { ...item, file } : item,
                              ),
                            );
                            setError(null);
                          }
                          event.target.value = "";
                        }}
                      />
                    </label>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
          <button
            type="button"
            className="text-[11px] text-bk-muted underline"
            onClick={() => setMoreFields((v) => !v)}
          >
            {moreFields ? "کەمتر ▲" : "زیاتر (براند · لینک · ناوی جیاواز) ▼"}
          </button>
          {moreFields ? (
            <>
              <p className="text-[10px] text-bk-muted">
                خانەکان بەتاڵ بهێڵە بۆ وەرگێڕانی خۆکار؛ دەستکارییەکانت دەپارێزرێن
              </p>
              <input
                placeholder="الاسم عربي (ئارەزوومەندانە)"
                value={editing.nameAr ?? ""}
                onChange={(e) =>
                  setEditing((s) => ({ ...s, nameAr: e.target.value }))
                }
              />
              <input
                placeholder="English (optional)"
                value={editing.nameEn ?? ""}
                onChange={(e) =>
                  setEditing((s) => ({ ...s, nameEn: e.target.value }))
                }
              />
              <textarea
                rows={2}
                placeholder="الشرح بالعربية (ئارەزوومەندانە)"
                value={editing.descriptionAr ?? ""}
                onChange={(e) =>
                  setEditing((s) => ({ ...s, descriptionAr: e.target.value }))
                }
              />
              <textarea
                rows={2}
                placeholder="English description (optional)"
                value={editing.descriptionEn ?? ""}
                onChange={(e) =>
                  setEditing((s) => ({ ...s, descriptionEn: e.target.value }))
                }
              />
              <select
                value={editing.brandId ?? ""}
                onChange={(e) =>
                  setEditing((s) => ({
                    ...s,
                    brandId: e.target.value || undefined,
                  }))
                }
              >
                <option value="">— براند —</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nameCkb}
                  </option>
                ))}
              </select>
              <input
                placeholder="لینکی وێنە"
                value={editing.imageUrl ?? ""}
                onChange={(e) => {
                  const imageUrl = e.target.value;
                  setEditing((current) => {
                    const urls = current.imageUrls ?? [];
                    const imageUrls = imageUrl
                      ? [imageUrl, ...urls.slice(1)]
                      : urls.slice(1);
                    return { ...current, imageUrl, imageUrls };
                  });
                }}
              />
            </>
          ) : null}
          <div className="flex gap-2">
            <button
              type="button"
              className="btn-primary flex-1 text-xs"
              disabled={pending || busyImage}
              onClick={() => void save()}
            >
              پاشەکەوت
            </button>
            <button
              type="button"
              className="btn-outline flex-1 text-xs"
              onClick={() => {
                setEditing({});
                setPendingFiles([]);
              }}
            >
              پاشگەز
            </button>
          </div>
        </div>
      ) : null}

      <ul className="flex max-h-64 flex-col gap-2 overflow-y-auto">
        {products.length === 0 ? (
          <li className="text-center text-xs text-bk-muted">هێشتا بەرهەم نییە</li>
        ) : (
          products.map((p) => {
            const cat = categories.find((c) => c.id === p.categoryId);
            return (
              <li
                key={p.id}
                className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-2 py-2 text-xs"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.nameCkb}</p>
                  <p className="font-semibold text-bk-accent">
                    {[
                      p.priceIqd > 0 ? formatIqd(p.priceIqd) : null,
                      p.priceUsd != null && p.priceUsd > 0
                        ? formatUsd(p.priceUsd)
                        : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "— نرخ نییە"}
                  </p>
                  <p className="text-bk-muted">
                    {cat ? cat.nameCkb : ""}
                    {p.descriptionCkb
                      ? ` · ${p.descriptionCkb.slice(0, 48)}${p.descriptionCkb.length > 48 ? "…" : ""}`
                      : ""}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    className="text-bk-accent"
                    onClick={() => {
                      setMoreFields(Boolean(p.descriptionAr || p.brandId));
                      setPendingFiles([]);
                      setColorDrafts(
                        (p.colorVariants ?? []).map((color) => ({ ...color })),
                      );
                      syncPriceText(p.priceIqd);
                      syncUsdText(p.priceUsd);
                      const imageUrls =
                        p.imageUrls ?? (p.imageUrl ? [p.imageUrl] : []);
                      openForm({
                        ...p,
                        imageUrl: imageUrls[0] ?? "",
                        imageUrls,
                      });
                    }}
                  >
                    دەستکاری
                  </button>
                  <button
                    type="button"
                    className="text-red-300"
                    disabled={pending}
                    onClick={() =>
                      start(async () => {
                        const res = await adminPostJson<{ ok?: boolean; error?: string }>(
                          "/api/admin/products",
                          { op: "delete", id: p.id },
                        );
                        if (!res.ok) setError(res.error ?? "سڕینەوە سەرنەکەوتی");
                        else reloadAdmin();
                      })
                    }
                  >
                    سڕینەوە
                  </button>
                </div>
              </li>
            );
          })
        )}
      </ul>
      {pending || busyImage ? (
        <p className="mt-2 text-center text-xs text-bk-accent">…</p>
      ) : null}
    </section>
  );
}