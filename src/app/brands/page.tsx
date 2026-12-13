import type { Metadata } from "next";
import { MobileShell } from "@/components/mobile-shell";
import { BrandsClient } from "@/components/brands-client";
import { getActiveBrands, getStore } from "@/lib/db";
import { publicSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "براندەکان",
  description: "براندەکانی پێداویستی بارتێندەر و کۆفی باڕ لە سلێمانی.",
  alternates: { canonical: `${publicSiteUrl()}/brands` },
};

export default async function BrandsPage() {
  const store = await getStore();
  const brands = await getActiveBrands();

  return (
    <MobileShell>
      <BrandsClient brands={brands} categories={store.categories} />
    </MobileShell>
  );
}