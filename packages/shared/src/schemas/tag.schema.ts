import { z } from 'zod';
import {
  MAX_KEYWORDS_PER_TAG,
  MAX_TAG_KEYWORD_LENGTH,
  MAX_TAG_NAME_LENGTH,
  TAG_COLORS,
} from '../constants.js';
import { normalizeTagSlug } from '../tags.js';

const tagNameSchema = z
  .string({ error: 'Nama tag wajib diisi' })
  .trim()
  .min(1, 'Nama tag wajib diisi')
  .max(MAX_TAG_NAME_LENGTH, `Nama tag maksimal ${MAX_TAG_NAME_LENGTH} karakter`)
  .refine((name) => normalizeTagSlug(name).length > 0, {
    message: 'Nama tag harus memuat minimal satu huruf atau angka',
  });

const tagColorSchema = z.enum(TAG_COLORS, {
  error: `Warna tag harus salah satu dari: ${TAG_COLORS.join(', ')}`,
});

/** Kata kunci: di-trim, huruf kecil, spasi dirapatkan, tanpa duplikat/kosong. */
const tagKeywordsSchema = z
  .array(
    z
      .string()
      .trim()
      .min(1, 'Kata kunci tidak boleh kosong')
      .max(
        MAX_TAG_KEYWORD_LENGTH,
        `Kata kunci maksimal ${MAX_TAG_KEYWORD_LENGTH} karakter`,
      ),
  )
  .max(
    MAX_KEYWORDS_PER_TAG,
    `Kata kunci maksimal ${MAX_KEYWORDS_PER_TAG} per tag`,
  )
  .transform((keywords) => [
    ...new Set(keywords.map((k) => k.toLowerCase().replace(/\s+/g, ' '))),
  ]);

export const createTagSchema = z.object({
  name: tagNameSchema,
  color: tagColorSchema.default('periwinkle'),
  keywords: tagKeywordsSchema.default([]),
});

export const updateTagSchema = z
  .object({
    name: tagNameSchema.optional(),
    color: tagColorSchema.optional(),
    keywords: tagKeywordsSchema.optional(),
  })
  .refine((data) => Object.values(data).some((value) => value !== undefined), {
    message: 'Minimal satu field harus diisi',
  });

export type CreateTagDto = z.infer<typeof createTagSchema>;
export type UpdateTagDto = z.infer<typeof updateTagSchema>;
