export type ProductTranslationStatus =
  | "translated"
  | "not_needed"
  | "not_configured"
  | "partial"
  | "failed";

type TranslationField =
  | "nameAr"
  | "nameEn"
  | "descriptionAr"
  | "descriptionEn";

type ProductTranslationInput = {
  nameCkb: string;
  nameAr?: string;
  nameEn?: string;
  descriptionCkb?: string;
  descriptionAr?: string;
  descriptionEn?: string;
};

type ProductTranslationResult = {
  status: ProductTranslationStatus;
  fields: Partial<Record<TranslationField, string>>;
};

type TranslationDependencies = {
  apiKey?: string;
  fetcher?: typeof fetch;
};

type TranslationEntry = {
  field: TranslationField;
  text: string;
};

const translationUrl = "https://translation.googleapis.com/language/translate/v2";

export function resolveProductTranslationOverride(
  submitted: string | undefined,
  previous: string | undefined,
  previousSource: string | undefined,
): string | undefined {
  if (submitted !== undefined) {
    const value = submitted.trim();
    return value || undefined;
  }

  const previousValue = previous?.trim();
  return previousValue && previousValue !== previousSource?.trim()
    ? previousValue
    : undefined;
}

async function translateTarget(
  entries: TranslationEntry[],
  target: "ar" | "en",
  apiKey: string,
  fetcher: typeof fetch,
): Promise<Partial<Record<TranslationField, string>> | undefined> {
  try {
    const response = await fetcher(translationUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
      },
      body: JSON.stringify({
        q: entries.map((entry) => entry.text),
        source: "ckb",
        target,
        format: "text",
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return undefined;

    const body = (await response.json()) as {
      data?: { translations?: { translatedText?: string }[] };
    };
    const translations = body.data?.translations;
    if (!translations || translations.length !== entries.length) return undefined;

    const result: Partial<Record<TranslationField, string>> = {};
    for (const [index, entry] of entries.entries()) {
      const translated = translations[index]?.translatedText?.trim();
      if (translated) result[entry.field] = translated;
    }
    return Object.keys(result).length ? result : undefined;
  } catch {
    return undefined;
  }
}

export async function translateProductFields(
  input: ProductTranslationInput,
  dependencies: TranslationDependencies = {},
): Promise<ProductTranslationResult> {
  const name = input.nameCkb.trim();
  const description = input.descriptionCkb?.trim();
  const targets = [
    {
      language: "ar" as const,
      entries: [
        ...(input.nameAr?.trim()
          ? []
          : [{ field: "nameAr" as const, text: name }]),
        ...(description &&
        input.descriptionAr?.trim()
          ? []
          : description
            ? [{ field: "descriptionAr" as const, text: description }]
            : []),
      ],
    },
    {
      language: "en" as const,
      entries: [
        ...(input.nameEn?.trim()
          ? []
          : [{ field: "nameEn" as const, text: name }]),
        ...(description &&
        input.descriptionEn?.trim()
          ? []
          : description
            ? [{ field: "descriptionEn" as const, text: description }]
            : []),
      ],
    },
  ].filter((target) => target.entries.length > 0);

  if (!targets.length) return { status: "not_needed", fields: {} };

  const apiKey = (dependencies.apiKey ?? process.env.GOOGLE_TRANSLATE_API_KEY)?.trim();
  if (!apiKey) return { status: "not_configured", fields: {} };

  const fetcher = dependencies.fetcher ?? fetch;
  const results = await Promise.all(
    targets.map(async ({ language, entries }) => ({
      entries,
      result: await translateTarget(entries, language, apiKey, fetcher),
    })),
  );
  const fields: Partial<Record<TranslationField, string>> = {};
  let completed = 0;
  const requested = targets.reduce((count, target) => count + target.entries.length, 0);

  for (const { entries, result } of results) {
    for (const entry of entries) {
      const translated = result?.[entry.field];
      if (translated) {
        fields[entry.field] = translated;
        completed += 1;
      }
    }
  }

  return {
    status:
      completed === requested
        ? "translated"
        : completed > 0
          ? "partial"
          : "failed",
    fields,
  };
}
