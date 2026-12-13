import type { Metadata } from "next";
import { MobileShell } from "@/components/mobile-shell";
import { CheckoutPage } from "@/components/checkout-page";
import { getActiveProducts } from "@/lib/db";

export const metadata: Metadata = {
  title: "تەواوکردنی داواکاری",
  robots: { index: false, follow: false },
};

export default async function CheckoutRoute() {
  const products = await getActiveProducts();
  return (
    <MobileShell title="Checkout">
      <CheckoutPage catalog={products} />
    </MobileShell>
  );
}