import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MobileShell } from "@/components/mobile-shell";
import { BrandProducts } from "@/components/brand-products";
import { getActiveProducts, getStore } from "@/lib/db";
import { brand as shopBrand } from "@/lib/brand";
import { publicSiteUrl } from "@/lib/site-url";

type BrandPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStore();
  const brand = (store.brands ?? []).find(
    (b) => b.slug === slug || b.id === slug,
  );
  if (!brand || !brand.active) notFound();

  const title = `${brand.nameCkb} لە ${shopBrand.name}`;
  const description = `بەرهەمەکانی ${brand.nameCkb} لە فرۆشگای ${shopBrand.name} لە سلێمانی، عێراق.`;
  const canonical = `${publicSiteUrl()}/brand/${encodeURIComponent(brand.slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "website", url: canonical, title, description },
  };
}

export default async function BrandPage({ params }: BrandPageProps) {
  const { slug } = await params;
  const store = await getStore();
  const brand = (store.brands ?? []).find(
    (b) => b.slug === slug || b.id === slug,
  );
  if (!brand || !brand.active) notFound();

  const products = (await getActiveProducts()).filter(
    (p) => p.brandId === brand.id,
  );

  return (
    <MobileShell>
      <BrandProducts brand={brand} products={products} />
    </MobileShell>
  );
}