import {
  createTagSchema,
  ErrorCode,
  type TagColor,
  updateTagSchema,
} from "@daydone/shared";
import { ApiError } from "./api-client";

export type TagFormField = "name" | "color" | "keywords";

export interface TagFormInput {
  name: string;
  color: TagColor;
  /** Teks mentah dipisah koma. */
  keywordsRaw: string;
}

export type TagFormValidation =
  | {
      valid: true;
      data: { name: string; color: TagColor; keywords: string[] };
    }
  | { valid: false; errors: Partial<Record<TagFormField, string>> };

/** Memecah input koma menjadi daftar kata kunci mentah (tanpa elemen kosong). */
export function splitKeywordInput(raw: string): string[] {
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Pratinjau kata kunci: transform sama dengan server (huruf kecil, tanpa duplikat). */
export function normalizeKeywordPreview(keywords: readonly string[]): string[] {
  return [
    ...new Set(keywords.map((k) => k.toLowerCase().replace(/\s+/g, " "))),
  ];
}

/**
 * Validasi form tag memakai skema Zod shared (sumber kebenaran tunggal).
 * Mode `edit` memakai `updateTagSchema`; hasil valid selalu memuat ketiga field
 * agar server menyimpan persis sesuai tampilan form.
 */
export function validateTagForm(
  input: TagFormInput,
  mode: "create" | "edit",
): TagFormValidation {
  const payload = {
    name: input.name,
    color: input.color,
    keywords: splitKeywordInput(input.keywordsRaw),
  };
  const parsed = (
    mode === "create" ? createTagSchema : updateTagSchema
  ).safeParse(payload);

  if (!parsed.success) {
    const errors: Partial<Record<TagFormField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = (issue.path[0] ?? "name") as TagFormField;
      if (!(field in errors)) errors[field] = issue.message;
    }
    return { valid: false, errors };
  }

  const data = parsed.data;
  return {
    valid: true,
    data: {
      name: data.name ?? payload.name.trim(),
      color: (data.color ?? input.color) as TagColor,
      keywords: data.keywords ?? [],
    },
  };
}

export interface TagServerError {
  message: string;
  /** Field yang ditandai bermasalah (konflik nama), atau null untuk error form. */
  field: "name" | null;
}

/** Memetakan error server (409 konflik nama / batas kuota) ke pesan inline. */
export function getTagFormServerError(error: unknown): TagServerError {
  if (error instanceof ApiError) {
    if (error.code === ErrorCode.TAG_NAME_CONFLICT) {
      return { message: error.message, field: "name" };
    }
    // TAG_LIMIT_REACHED dan error lain: pesan di level form.
    return { message: error.message, field: null };
  }
  return {
    message: "Gagal menyimpan tag. Pastikan koneksi ke server aktif.",
    field: null,
  };
}
