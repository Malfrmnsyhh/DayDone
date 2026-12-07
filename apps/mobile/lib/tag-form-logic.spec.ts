import { describe, expect, it, vi } from "vitest";
import {
  ErrorCode,
  MAX_KEYWORDS_PER_TAG,
  MAX_TAG_NAME_LENGTH,
} from "@daydone/shared";

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}));

import { ApiError } from "./api-client";
import {
  getTagFormServerError,
  normalizeKeywordPreview,
  splitKeywordInput,
  validateTagForm,
} from "./tag-form-logic";

describe("keyword helpers", () => {
  it("splitKeywordInput memecah koma, trim, dan membuang kosong", () => {
    expect(splitKeywordInput(" fix, bug ,, ,perbaiki ")).toEqual([
      "fix",
      "bug",
      "perbaiki",
    ]);
    expect(splitKeywordInput("   ")).toEqual([]);
  });

  it("normalizeKeywordPreview huruf kecil, rapatkan spasi, tanpa duplikat", () => {
    expect(normalizeKeywordPreview(["Code  Review", "code review", "BUG"])).toEqual(
      ["code review", "bug"],
    );
  });
});

describe("validateTagForm", () => {
  const base = { name: "Fix Bug", color: "amber" as const, keywordsRaw: "Fix, BUG" };

  it("valid (create): data ternormalisasi", () => {
    expect(validateTagForm(base, "create")).toEqual({
      valid: true,
      data: { name: "Fix Bug", color: "amber", keywords: ["fix", "bug"] },
    });
  });

  it("valid (edit): ketiga field selalu terisi", () => {
    expect(validateTagForm({ ...base, keywordsRaw: "" }, "edit")).toEqual({
      valid: true,
      data: { name: "Fix Bug", color: "amber", keywords: [] },
    });
  });

  it("menolak nama kosong, simbol saja, dan lebih dari 30 karakter", () => {
    for (const mode of ["create", "edit"] as const) {
      expect(validateTagForm({ ...base, name: "  " }, mode)).toMatchObject({
        valid: false,
        errors: { name: expect.any(String) },
      });
      expect(validateTagForm({ ...base, name: "!!!" }, mode)).toMatchObject({
        valid: false,
        errors: { name: expect.stringContaining("huruf atau angka") },
      });
      expect(
        validateTagForm(
          { ...base, name: "a".repeat(MAX_TAG_NAME_LENGTH + 1) },
          mode,
        ),
      ).toMatchObject({ valid: false, errors: { name: expect.any(String) } });
    }
  });

  it("menolak lebih dari 15 kata kunci", () => {
    const raw = Array.from({ length: MAX_KEYWORDS_PER_TAG + 1 }, (_, i) => `k${i}`).join(",");
    expect(validateTagForm({ ...base, keywordsRaw: raw }, "create")).toMatchObject({
      valid: false,
      errors: { keywords: expect.any(String) },
    });
  });
});

describe("getTagFormServerError", () => {
  it("409 TAG_NAME_CONFLICT menandai field nama", () => {
    const err = new ApiError({
      statusCode: 409,
      code: ErrorCode.TAG_NAME_CONFLICT,
    });
    expect(getTagFormServerError(err)).toEqual({
      message: err.message,
      field: "name",
    });
  });

  it("409 TAG_LIMIT_REACHED menjadi error form", () => {
    const err = new ApiError({
      statusCode: 409,
      code: ErrorCode.TAG_LIMIT_REACHED,
    });
    expect(getTagFormServerError(err)).toEqual({
      message: err.message,
      field: null,
    });
    expect(err.message.length).toBeGreaterThan(0);
  });

  it("error lain memakai pesan umum", () => {
    expect(getTagFormServerError(new Error("x")).field).toBeNull();
    expect(getTagFormServerError(new Error("x")).message).toContain("koneksi");
  });
});
