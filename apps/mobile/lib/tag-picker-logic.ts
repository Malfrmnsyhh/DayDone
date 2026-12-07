import { MAX_TAGS_PER_LOG } from "@daydone/shared";

/**
 * Mesin state TagPicker (murni, tanpa `react-native`). Pilihan akhir dihitung
 * dari state + hasil auto-tag, bukan disinkronkan lewat efek, sehingga tidak
 * ada loop render maupun `setState` saat render.
 *
 * - `auto` (mode buat): pilihan = manual + hasil auto-tag - dismissed.
 * - `manual` (mode ubah): pilihan = manual saja; tag lama tidak ditimpa.
 */
export interface TagPickerState {
  mode: "auto" | "manual";
  manualIds: string[];
  dismissedIds: string[];
}

export type TagPickerAction =
  | { type: "toggle"; id: string; selectedIds: readonly string[] }
  | { type: "redetect"; autoIds: readonly string[] };

export function initTagPickerState(
  mode: "auto" | "manual",
  initialIds: readonly string[] = [],
): TagPickerState {
  return {
    mode,
    manualIds: [...new Set(initialIds)].slice(0, MAX_TAGS_PER_LOG),
    dismissedIds: [],
  };
}

/** Pilihan akhir tag (unik, maksimal `max`). */
export function selectTagIds(
  state: TagPickerState,
  autoIds: readonly string[],
  max: number = MAX_TAGS_PER_LOG,
): string[] {
  if (state.mode === "manual") return state.manualIds.slice(0, max);
  const dismissed = new Set(state.dismissedIds);
  return [
    ...new Set([
      ...state.manualIds,
      ...autoIds.filter((id) => !dismissed.has(id)),
    ]),
  ].slice(0, max);
}

export function tagPickerReducer(
  state: TagPickerState,
  action: TagPickerAction,
): TagPickerState {
  if (action.type === "redetect") {
    return state.mode === "auto"
      ? { ...state, dismissedIds: [] }
      : { ...state, manualIds: action.autoIds.slice(0, MAX_TAGS_PER_LOG) };
  }

  const { id, selectedIds } = action;
  if (selectedIds.includes(id)) {
    const manualIds = state.manualIds.filter((x) => x !== id);
    if (state.mode === "manual") return { ...state, manualIds };
    // Uncheck eksplisit: lepas dan jangan dicentang otomatis lagi.
    return {
      ...state,
      manualIds,
      dismissedIds: state.dismissedIds.includes(id)
        ? state.dismissedIds
        : [...state.dismissedIds, id],
    };
  }

  if (selectedIds.length >= MAX_TAGS_PER_LOG) return state;
  return {
    ...state,
    manualIds: state.manualIds.includes(id)
      ? state.manualIds
      : [...state.manualIds, id],
    dismissedIds: state.dismissedIds.filter((x) => x !== id),
  };
}

/** `?tagId=` hanya dipakai bila ada di daftar tag milik pengguna. */
export function resolvePreselectedTagIds(
  param: string | string[] | undefined,
  tags: readonly { id: string }[],
): string[] {
  const candidate = Array.isArray(param) ? param[0] : param;
  return candidate && tags.some((tag) => tag.id === candidate)
    ? [candidate]
    : [];
}

/** Dua himpunan ID sama (urutan diabaikan)? Dipakai untuk `isDirty`. */
export function sameIdSet(
  a: readonly string[],
  b: readonly string[],
): boolean {
  return a.length === b.length && a.every((id) => b.includes(id));
}
