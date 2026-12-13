import { cookies } from "next/headers";
import { connection, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { formatStoreError } from "@/lib/action-errors";
import { legacyAuthedFromJar } from "@/lib/admin-auth";
import {
  deleteProduct,
  getProductById,
  upsertProduct,
  type ProductInput,
} from "@/lib/db";
import {
  resolveProductTranslationOverride,
  translateProductFields,
} from "@/lib/product-translation";

export async function POST(request: Request) {
  await connection();
  const jar = await cookies();
  if (!legacyAuthedFromJar(jar)) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as
      | { op: "save"; product: ProductInput & { id?: string } }
      | { op: "delete"; id: string };

    if (body.op === "delete") {
      await deleteProduct(body.id);
      revalidatePath("/");
      revalidatePath("/admin");
      return NextResponse.json({ ok: true });
    }

    if (body.op === "save") {
      const p = body.product;
      if (!p.categoryId || !p.nameCkb?.trim()) {
        return NextResponse.json(
          { ok: false, error: "ناو و بەش پێویستە" },
          { status: 400 },
        );
      }
      const nameCkb = p.nameCkb.trim();
      const descriptionCkb = p.descriptionCkb?.trim();
      const previous = p.id ? await getProductById(p.id) : undefined;
      const nameAr = resolveProductTranslationOverride(
        p.nameAr,
        previous?.nameAr,
        previous?.nameCkb,
      );
      const nameEn = resolveProductTranslationOverride(
        p.nameEn,
        previous?.nameEn,
        previous?.nameCkb,
      );
      const descriptionAr = resolveProductTranslationOverride(
        p.descriptionAr,
        previous?.descriptionAr,
        previous?.descriptionCkb,
      );
      const descriptionEn = resolveProductTranslationOverride(
        p.descriptionEn,
        previous?.descriptionEn,
        previous?.descriptionCkb,
      );
      const translation = await translateProductFields({
        nameCkb,
        nameAr,
        nameEn,
        descriptionCkb,
        descriptionAr,
        descriptionEn,
      });
      const saved = await upsertProduct({
        ...p,
        nameCkb,
        nameAr: translation.fields.nameAr ?? nameAr ?? nameCkb,
        nameEn: translation.fields.nameEn ?? nameEn ?? nameCkb,
        descriptionCkb,
        ...(descriptionCkb
          ? {
              descriptionAr:
                translation.fields.descriptionAr ?? descriptionAr ?? descriptionCkb,
              descriptionEn:
                translation.fields.descriptionEn ?? descriptionEn ?? descriptionCkb,
            }
          : {}),
        priceIqd: Number(p.priceIqd) || 0,
        priceUsd:
          p.priceUsd != null && Number(p.priceUsd) > 0
            ? Number(p.priceUsd)
            : undefined,
        active: p.active ?? true,
        id: p.id,
      });
      revalidatePath("/");
      revalidatePath("/admin");
      return NextResponse.json({
        ok: true,
        product: saved,
        translationStatus: translation.status,
      });
    }

    return NextResponse.json({ ok: false, error: "invalid" }, { status: 400 });
  } catch (e) {
    console.error("[admin/products]", e);
    return NextResponse.json(
      { ok: false, error: formatStoreError(e) },
      { status: 500 },
    );
  }
}