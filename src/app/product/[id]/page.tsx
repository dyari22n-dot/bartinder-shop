import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MobileShell } from "@/components/mobile-shell";
import { ProductDetail } from "@/components/product-detail";
import { getProductById, getStore } from "@/lib/db";
import { brand } from "@/lib/brand";
import { publicSiteUrl } from "@/lib/site-url";
import type { Product } from "@/lib/types";

type ProductPageProps = {
  params: Promise<{ id: string }>;
};

function getProductDescription(product: Product): string {
  return (
    product.descriptionCkb?.trim() ||
    product.descriptionAr?.trim() ||
    product.descriptionEn?.trim() ||
    `${product.nameCkb} — ${brand.taglineCkb} لە سلێمانی.`
  );
}

function getProductImages(product: Product, siteUrl: string): string[] {
  return [product.imageUrl, ...(product.imageUrls ?? [])]
    .filter(
      (image): image is string =>
        !!image &&
        ((image.startsWith("/") && !image.startsWith("//")) ||
          /^https?:\/\//i.test(image)),
    )
    .map((image) => new URL(image, siteUrl).toString());
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product || !product.active) notFound();

  const siteUrl = publicSiteUrl();
  const canonical = `${siteUrl}/product/${encodeURIComponent(id)}`;
  const description = getProductDescription(product);
  const images = getProductImages(product, siteUrl);

  return {
    title: product.nameCkb,
    description,
    alternates: { canonical },
    openGraph: {
      type: "website",
      url: canonical,
      title: product.nameCkb,
      description,
      images,
    },
    twitter: {
      card: images.length ? "summary_large_image" : "summary",
      title: product.nameCkb,
      description,
      images,
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const product = await getProductById(id);
  if (!product || !product.active) notFound();
  const store = await getStore();
  const productBrand = (store.brands ?? []).find(
    (entry) => entry.id === product.brandId && entry.active,
  );
  const siteUrl = publicSiteUrl();
  const canonical = `${siteUrl}/product/${encodeURIComponent(id)}`;
  const images = getProductImages(product, siteUrl);
  const description = getProductDescription(product);
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.nameCkb,
    ...(description ? { description } : {}),
    ...(images.length ? { image: images } : {}),
    sku: product.id,
    ...(productBrand
      ? { brand: { "@type": "Brand", name: productBrand.nameCkb } }
      : {}),
    ...(Number.isFinite(product.priceIqd) && product.priceIqd > 0
      ? {
          offers: {
            "@type": "Offer",
            url: canonical,
            priceCurrency: "IQD",
            price: product.priceIqd,
          },
        }
      : {}),
  };

  return (
    <MobileShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\\u003c"),
        }}
      />
      <ProductDetail product={product} />
    </MobileShell>
  );
}