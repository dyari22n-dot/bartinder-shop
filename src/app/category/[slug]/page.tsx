import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MobileShell } from "@/components/mobile-shell";
import { CategoryProducts } from "@/components/category-products";
import { getActiveBrands, getActiveProducts, getStore } from "@/lib/db";
import { brandMatchesCategory } from "@/lib/brand-utils";
import { brand } from "@/lib/brand";
import { publicSiteUrl } from "@/lib/site-url";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const store = await getStore();
  const category = store.categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const title = `${category.nameCkb} لە ${brand.name}`;
  const description = `بەرهەمەکانی ${category.nameCkb} لە فرۆشگای ${brand.name} لە سلێمانی، عێراق.`;
  const canonical = `${publicSiteUrl()}/category/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { type: "website", url: canonical, title, description },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const store = await getStore();
  const category = store.categories.find((c) => c.slug === slug);
  if (!category) notFound();

  const products = (await getActiveProducts()).filter(
    (p) => p.categoryId === category.id,
  );
  const brands = (await getActiveBrands()).filter((b) =>
    brandMatchesCategory(b, category.id),
  );

  return (
    <MobileShell>
      <CategoryProducts
        category={category}
        products={products}
        brands={brands}
      />
    </MobileShell>
  );
}