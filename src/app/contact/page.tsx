import type { Metadata } from "next";
import { MobileShell } from "@/components/mobile-shell";
import { ContactPageClient } from "@/components/contact-page-client";
import { getActiveContacts } from "@/lib/db";
import { brand } from "@/lib/brand";
import { publicSiteUrl } from "@/lib/site-url";

export const metadata: Metadata = {
  title: "پەیوەندی",
  description: `پەیوەندی بە ${brand.name} بۆ پێداویستی بارتێندەر و کۆفی باڕ لە سلێمانی.`,
  alternates: { canonical: `${publicSiteUrl()}/contact` },
};

export default async function ContactPage() {
  const contacts = await getActiveContacts();

  return (
    <MobileShell>
      <ContactPageClient contacts={contacts} />
    </MobileShell>
  );
}