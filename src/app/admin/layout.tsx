import type { Metadata } from "next";
import "./admin-page.css";

export const instant = false;

export const metadata: Metadata = {
  title: "بەڕێوەبەر",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <div className="admin-root">{children}</div>;
}