import type { ReactNode } from "react";
import { getCategoryColor } from "@/lib/category-color";

/** کارتێکی یەکسان بۆ هەموو بەشەکانی مێنوو لە ماڵەوە و پەڕەی بەش */
export function CategorySectionShell({
  children,
  color,
}: {
  children: ReactNode;
  color?: string;
}) {
  const categoryColor = getCategoryColor(color);
  return (
    <article
      className="category-section glass overflow-hidden rounded-3xl p-4"
      style={
        categoryColor
          ? {
              borderColor: `${categoryColor}66`,
              backgroundColor: `color-mix(in srgb, ${categoryColor} 5%, var(--bk-deep))`,
            }
          : undefined
      }
    >
      {children}
    </article>
  );
}

export function CategorySectionTitle({
  sortOrder,
  color,
  children,
  heading = "h2",
}: {
  sortOrder: number;
  color?: string;
  children: ReactNode;
  heading?: "h1" | "h2";
}) {
  const Title = heading;
  const categoryColor = getCategoryColor(color);
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="category-section__index"
        style={
          categoryColor
            ? {
                color: categoryColor,
                backgroundColor: `color-mix(in srgb, ${categoryColor} 18%, transparent)`,
              }
            : undefined
        }
        aria-hidden
      >
        {String(sortOrder).padStart(2, "0")}
      </span>
      <Title className="text-base font-semibold text-white">{children}</Title>
    </div>
  );
}