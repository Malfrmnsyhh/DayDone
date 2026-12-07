import { beforeEach, describe, expect, it, vi } from "vitest";

const apiFetch = vi.hoisted(() => vi.fn());

vi.mock("expo-secure-store", () => ({
  getItemAsync: vi.fn(),
  setItemAsync: vi.fn(),
  deleteItemAsync: vi.fn(),
}));
vi.mock("./api-client", () => ({ apiFetch }));

import {
  createTagRequest,
  deleteTagRequest,
  fetchTags,
  invalidateTagRelated,
  TAGS_QUERY_KEY,
  updateTagRequest,
} from "./tags-api";

describe("tags-api (mobile)", () => {
  beforeEach(() => {
    apiFetch.mockReset();
    apiFetch.mockResolvedValue(undefined);
  });

  it("fetchTags memanggil GET /tags", async () => {
    await fetchTags();
    expect(apiFetch).toHaveBeenCalledWith("/tags");
  });

  it("createTagRequest mengirim POST dengan body JSON", async () => {
    await createTagRequest({
      name: "Fix Bug",
      color: "amber",
      keywords: ["bug"],
    });
    expect(apiFetch).toHaveBeenCalledWith("/tags", {
      method: "POST",
      body: JSON.stringify({ name: "Fix Bug", color: "amber", keywords: ["bug"] }),
    });
  });

  it("updateTagRequest mengirim PATCH ke /tags/:id", async () => {
    await updateTagRequest({ id: "t-1", dto: { color: "sky" } });
    expect(apiFetch).toHaveBeenCalledWith("/tags/t-1", {
      method: "PATCH",
      body: JSON.stringify({ color: "sky" }),
    });
  });

  it("deleteTagRequest mengirim DELETE ke /tags/:id", async () => {
    await deleteTagRequest("t-1");
    expect(apiFetch).toHaveBeenCalledWith("/tags/t-1", { method: "DELETE" });
  });

  it("invalidateTagRelated menginvalidasi ['tags'] dan ['logs']", () => {
    const invalidateQueries = vi.fn();
    invalidateTagRelated({ invalidateQueries } as never);
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: TAGS_QUERY_KEY });
    expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ["logs"] });
    expect(invalidateQueries).toHaveBeenCalledTimes(2);
  });
});
