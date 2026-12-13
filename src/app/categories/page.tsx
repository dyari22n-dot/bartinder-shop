import type { Metadata } from "next";
import { MobileShell } from "@/components/mobile-shell";
import { CategoriesClient } from "@/components/categories-client";
import { getStore } from "@/lib/db";
import { publicSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "بەشەکان",
  description: "بەشەکانی پێداویستی بارتێندەر و کۆفی باڕ لە سلێمانی.",
  alternates: { canonical: `${publicSiteUrl()}/categories` },
};

export default async function CategoriesPage() {
  const store = await getStore();
  return (
    <MobileShell title="Categories">
      <CategoriesClient categories={store.categories} />
    </MobileShell>
  );
}