import assert from "node:assert/strict";
import { test } from "node:test";
import {
  resolveProductTranslationOverride,
  translateProductFields,
} from "./product-translation.ts";

test("translates missing Sorani fields and keeps manually entered translations", async () => {
  const requests: { body: string; key: string | null }[] = [];
  const result = await translateProductFields(
    {
      nameCkb: "ناوی بەرهەم",
      nameAr: "اسم يدوي",
      descriptionCkb: "وەسفی بەرهەم",
    },
    {
      apiKey: "test-secret",
      fetcher: async (_input, init) => {
        requests.push({
          body: String(init?.body),
          key: new Headers(init?.headers).get("X-Goog-Api-Key"),
        });
        const target = JSON.parse(String(init?.body)).target;
        return Response.json({
          data: {
            translations:
              target === "ar"
                ? [{ translatedText: "وصف المنتج" }]
                : [
                    { translatedText: "Product name" },
                    { translatedText: "Product description" },
                  ],
          },
        });
      },
    },
  );

  assert.equal(result.status, "translated");
  assert.deepEqual(result.fields, {
    descriptionAr: "وصف المنتج",
    nameEn: "Product name",
    descriptionEn: "Product description",
  });
  assert.equal(requests.length, 2);
  assert.ok(requests.every((request) => request.key === "test-secret"));
  assert.ok(requests.every((request) => JSON.parse(request.body).source === "ckb"));
});

test("reports missing credentials without calling the provider", async () => {
  let called = false;
  const result = await translateProductFields(
    { nameCkb: "ناوی بەرهەم" },
    {
      apiKey: "",
      fetcher: async () => {
        called = true;
        return Response.json({});
      },
    },
  );

  assert.equal(result.status, "not_configured");
  assert.deepEqual(result.fields, {});
  assert.equal(called, false);
});

test("does not replace explicit same-text translations", async () => {
  let called = false;
  const result = await translateProductFields(
    { nameCkb: "Lavazza", nameAr: "Lavazza", nameEn: "Lavazza" },
    {
      apiKey: "",
      fetcher: async () => {
        called = true;
        return Response.json({});
      },
    },
  );

  assert.equal(result.status, "not_needed");
  assert.equal(called, false);
});

test("reports provider failure without failing the product save", async () => {
  const result = await translateProductFields(
    { nameCkb: "ناوی بەرهەم" },
    {
      apiKey: "test-secret",
      fetcher: async () => new Response(null, { status: 403 }),
    },
  );

  assert.equal(result.status, "failed");
  assert.deepEqual(result.fields, {});
});

test("reports partial translations when only one target locale fails", async () => {
  const result = await translateProductFields(
    { nameCkb: "ناوی بەرهەم" },
    {
      apiKey: "test-secret",
      fetcher: async (_input, init) => {
        const target = JSON.parse(String(init?.body)).target;
        return target === "ar"
          ? new Response(null, { status: 503 })
          : Response.json({
              data: { translations: [{ translatedText: "Product name" }] },
            });
      },
    },
  );

  assert.equal(result.status, "partial");
  assert.deepEqual(result.fields, { nameEn: "Product name" });
});

test("preserves explicit translations and recognizes old Sorani fallback values", () => {
  assert.equal(
    resolveProductTranslationOverride(
      "Manual Arabic",
      "Old Arabic",
      "Old Sorani",
    ),
    "Manual Arabic",
  );
  assert.equal(
    resolveProductTranslationOverride(
      undefined,
      "Old Sorani",
      "Old Sorani",
    ),
    undefined,
  );
  assert.equal(
    resolveProductTranslationOverride(
      "Lavazza",
      "Lavazza",
      "Lavazza",
    ),
    "Lavazza",
  );
  assert.equal(
    resolveProductTranslationOverride(
      undefined,
      "Existing Arabic",
      "Old Sorani",
    ),
    "Existing Arabic",
  );
  assert.equal(
    resolveProductTranslationOverride(
      "",
      "Existing Arabic",
      "Old Sorani",
    ),
    undefined,
  );
});
