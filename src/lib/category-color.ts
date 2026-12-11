export function getCategoryColor(value?: string): string | undefined {
  const color = value?.trim();
  return color && /^#[\da-f]{6}$/i.test(color) ? color : undefined;
}
