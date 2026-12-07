import { describe, expect, it } from "vitest";
import { matchAutoTags } from "@daydone/shared";
import {
  initTagPickerState,
  resolvePreselectedTagIds,
  sameIdSet,
  selectTagIds,
  tagPickerReducer,
  type TagPickerState,
} from "./tag-picker-logic";

const tags = [
  { id: "fix", name: "Fix Bug", slug: "fix-bug", keywords: ["fix", "bug"] },
  { id: "meet", name: "Meeting", slug: "meeting", keywords: ["rapat"] },
  { id: "docs", name: "Docs", slug: "docs", keywords: ["dokumentasi"] },
  { id: "t4", name: "T4", slug: "t4", keywords: [] },
  { id: "t5", name: "T5", slug: "t5", keywords: [] },
  { id: "t6", name: "T6", slug: "t6", keywords: [] },
];

const select = (s: TagPickerState, desc: string) =>
  selectTagIds(s, matchAutoTags(desc, tags, 5));

describe("mode auto (buat)", () => {
  it("mengikuti deskripsi secara real-time", () => {
    const s = initTagPickerState("auto");
    expect(select(s, "")).toEqual([]);
    expect(select(s, "rapat pagi lalu fix bug")).toEqual(
      expect.arrayContaining(["fix", "meet"]),
    );
    expect(select(s, "rapat pagi")).toEqual(["meet"]);
  });

  it("uncheck eksplisit masuk dismissedIds dan tidak tercentang lagi saat mengetik", () => {
    let s = initTagPickerState("auto");
    const sel = select(s, "rapat dan fix bug");
    s = tagPickerReducer(s, { type: "toggle", id: "meet", selectedIds: sel });
    expect(s.dismissedIds).toEqual(["meet"]);
    expect(select(s, "rapat dan fix bug, rapat lagi")).not.toContain("meet");
  });

  it("klik manual tidak dilepas auto-tag walau kata kunci hilang", () => {
    let s = initTagPickerState("auto");
    s = tagPickerReducer(s, { type: "toggle", id: "docs", selectedIds: [] });
    expect(select(s, "rapat")).toEqual(["docs", "meet"]);
    expect(select(s, "")).toEqual(["docs"]);
  });

  it("klik manual pada tag yang di-dismiss menghapusnya dari dismissedIds", () => {
    let s = initTagPickerState("auto");
    s = tagPickerReducer(s, { type: "toggle", id: "meet", selectedIds: ["meet"] });
    expect(s.dismissedIds).toEqual(["meet"]);
    s = tagPickerReducer(s, { type: "toggle", id: "meet", selectedIds: [] });
    expect(s.dismissedIds).toEqual([]);
    expect(select(s, "")).toEqual(["meet"]);
  });

  it("Deteksi Ulang mengosongkan dismissedIds", () => {
    let s = initTagPickerState("auto");
    s = tagPickerReducer(s, { type: "toggle", id: "meet", selectedIds: ["meet"] });
    s = tagPickerReducer(s, { type: "redetect", autoIds: [] });
    expect(s.dismissedIds).toEqual([]);
    expect(select(s, "rapat")).toEqual(["meet"]);
  });

  it("pilihan awal (mis. ?tagId) menjadi manual", () => {
    const s = initTagPickerState("auto", ["docs"]);
    expect(select(s, "")).toEqual(["docs"]);
  });
});

describe("mode manual (ubah)", () => {
  it("tag lama dipertahankan dan tidak ditimpa deskripsi", () => {
    const s = initTagPickerState("manual", ["docs"]);
    expect(select(s, "rapat fix bug")).toEqual(["docs"]);
  });

  it("toggle melepas dan menambah tanpa dismissedIds", () => {
    let s = initTagPickerState("manual", ["docs", "meet"]);
    s = tagPickerReducer(s, { type: "toggle", id: "docs", selectedIds: ["docs", "meet"] });
    expect(s).toMatchObject({ manualIds: ["meet"], dismissedIds: [] });
  });

  it("Deteksi Otomatis mengganti pilihan dengan hasil matchAutoTags", () => {
    let s = initTagPickerState("manual", ["docs"]);
    s = tagPickerReducer(s, {
      type: "redetect",
      autoIds: matchAutoTags("rapat fix bug", tags, 5),
    });
    expect(select(s, "")).toEqual(expect.arrayContaining(["fix", "meet"]));
    expect(select(s, "")).not.toContain("docs");
  });
});

describe("batas MAX_TAGS_PER_LOG = 5", () => {
  it("menolak pilihan ke-6 dan memotong hasil akhir", () => {
    const five = ["fix", "meet", "docs", "t4", "t5"];
    let s = initTagPickerState("manual", five);
    const next = tagPickerReducer(s, { type: "toggle", id: "t6", selectedIds: five });
    expect(next).toBe(s);
    s = initTagPickerState("manual", [...five, "t6"]);
    expect(s.manualIds).toHaveLength(5);
    expect(selectTagIds(initTagPickerState("auto", five), ["t6"])).toHaveLength(5);
  });
});

describe("resolvePreselectedTagIds & sameIdSet", () => {
  it("hanya ID milik user yang dipakai", () => {
    expect(resolvePreselectedTagIds("docs", tags)).toEqual(["docs"]);
    expect(resolvePreselectedTagIds(["meet", "x"], tags)).toEqual(["meet"]);
    expect(resolvePreselectedTagIds("asing", tags)).toEqual([]);
    expect(resolvePreselectedTagIds(undefined, tags)).toEqual([]);
  });

  it("sameIdSet mengabaikan urutan", () => {
    expect(sameIdSet(["a", "b"], ["b", "a"])).toBe(true);
    expect(sameIdSet(["a"], ["a", "b"])).toBe(false);
    expect(sameIdSet([], [])).toBe(true);
  });
});
