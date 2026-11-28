type AdminJson = { ok?: boolean; error?: string };

export async function adminUploadImage(file: File): Promise<string> {
  const formData = new FormData();
  formData.set("file", file);

  const res = await fetch("/api/admin/products/image", {
    method: "POST",
    credentials: "include",
    body: formData,
  });
  const data = (await res.json().catch(() => ({}))) as {
    ok?: boolean;
    url?: string;
    error?: string;
  };

  if (res.status === 401) {
    throw new Error("چوونەژوورەوە بەسەرچوو — دووبارە بچۆژوورەوە");
  }
  if (!res.ok || !data.ok || !data.url) {
    throw new Error(data.error ?? `هەڵەی بارکردن (${res.status})`);
  }
  return data.url;
}

export async function adminPostJson<T extends AdminJson>(
  url: string,
  body: object,
): Promise<T> {
  try {
    const res = await fetch(url, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => ({}))) as T;
    if (res.status === 401) {
      return {
        ...data,
        ok: false,
        error: "چوونەژوورەوە بەسەرچوو — دووبارە بچۆژوورەوە",
      } as T;
    }
    if (!res.ok && data.ok !== false) {
      return {
        ...data,
        ok: false,
        error: data.error ?? `هەڵەی سێرڤەر (${res.status})`,
      } as T;
    }
    return data;
  } catch {
    return { ok: false, error: "پەیوەندی سێرڤەر نییە" } as T;
  }
}

export function scrollToAdminForm(id = "admin-active-form") {
  requestAnimationFrame(() => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}