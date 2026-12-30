import type { TagColor } from '@daydone/shared';
import { AlertCircle, Loader2 } from 'lucide-react';
import type { FormEvent, RefObject } from 'react';
import { Button } from '../ui/button.js';
import { TagBadge } from './tag-badge.js';
import { TagColorPicker } from './tag-color-picker.js';
import { TagKeywordsField, TagNameField } from './tag-form-fields.js';

export interface TagFormModalViewProps {
  ids: {
    title: string;
    name: string;
    nameError: string;
    keywords: string;
    keywordsError: string;
  };
  isEdit: boolean;
  isPending: boolean;
  colors: readonly TagColor[];
  name: string;
  color: TagColor;
  keywordsRaw: string;
  keywordCount: number;
  keywordPreview: string[];
  nameError: string | null;
  keywordsError: string | null;
  generalError: string | null;
  dialogRef: RefObject<HTMLDivElement | null>;
  nameInputRef: RefObject<HTMLInputElement | null>;
  onNameChange: (value: string) => void;
  onColorChange: (value: TagColor) => void;
  onKeywordsChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
}

export function TagFormModalView(props: TagFormModalViewProps) {
  const { ids, isEdit, isPending, name, color } = props;
  const previewTag = { id: 'preview', name: name.trim() || 'Pratinjau', color };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={ids.title}
      className="fixed inset-0 z-50 flex items-center justify-center overscroll-contain p-4"
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={() => !isPending && props.onClose()}
      />

      <div
        ref={props.dialogRef}
        className="dd-overlay-elevated relative z-10 max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-hero border border-border-default bg-card p-6 sm:p-7"
      >
        <h2 id={ids.title} className="font-display text-lg font-bold leading-snug text-primary">
          {isEdit ? 'Ubah Tag' : 'Buat Tag Baru'}
        </h2>
        <p className="mt-1 text-xs text-muted">
          Kata kunci membantu DayDone memberi tag otomatis pada catatan Anda.
        </p>

        <form noValidate onSubmit={props.onSubmit} className="mt-5 space-y-5">
          {props.generalError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-ds-md border border-danger-solid/40 bg-danger-bg p-3.5 text-xs font-semibold text-danger-ink"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger-solid" aria-hidden="true" />
              <span>{props.generalError}</span>
            </div>
          )}

          <TagNameField
            id={ids.name}
            errorId={ids.nameError}
            value={name}
            error={props.nameError}
            inputRef={props.nameInputRef}
            onChange={props.onNameChange}
          />

          <TagColorPicker colors={props.colors} value={color} onChange={props.onColorChange} />

          <TagKeywordsField
            id={ids.keywords}
            errorId={ids.keywordsError}
            value={props.keywordsRaw}
            count={props.keywordCount}
            preview={props.keywordPreview}
            error={props.keywordsError}
            onChange={props.onKeywordsChange}
          />

          <div className="flex items-center gap-2 text-xs text-muted">
            <span>Pratinjau:</span>
            <TagBadge tag={previewTag} size="md" />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-border-subtle pt-5">
            <Button variant="secondary" size="sm" disabled={isPending} onClick={props.onClose}>
              Batal
            </Button>
            <Button type="submit" variant="dark" size="sm" disabled={isPending}>
              {isPending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              <span>{isPending ? 'Menyimpan...' : isEdit ? 'Simpan Perubahan' : 'Buat Tag'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
