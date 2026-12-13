import type { MetadataRoute } from "next";
import { getActiveProducts, getStore } from "@/lib/db";
import { publicSiteUrl } from "@/lib/site-url";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = publicSiteUrl();
  const [store, products] = await Promise.all([getStore(), getActiveProducts()]);

  return [
    { url: siteUrl, priority: 1 },
    { url: `${siteUrl}/categories`, priority: 0.8 },
    { url: `${siteUrl}/brands`, priority: 0.8 },
    { url: `${siteUrl}/contact`, priority: 0.5 },
    ...store.categories.map((category) => ({
      url: `${siteUrl}/category/${encodeURIComponent(category.slug)}`,
      priority: 0.7,
    })),
    ...(store.brands ?? [])
      .filter((entry) => entry.active)
      .map((entry) => ({
        url: `${siteUrl}/brand/${encodeURIComponent(entry.slug)}`,
        priority: 0.6,
      })),
    ...products.map((product) => ({
      url: `${siteUrl}/product/${encodeURIComponent(product.id)}`,
      priority: 0.8,
    })),
  ];
}
