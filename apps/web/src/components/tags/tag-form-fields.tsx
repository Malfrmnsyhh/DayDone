import { MAX_KEYWORDS_PER_TAG, MAX_TAG_NAME_LENGTH } from '@daydone/shared';
import type { RefObject } from 'react';
import { cn } from '../../lib/cn.js';

function inputClass(hasError: boolean) {
  return cn(
    'min-h-[44px] w-full rounded-ds-sm border px-3.5 py-2.5 text-sm text-primary shadow-2xs transition placeholder:text-muted focus:outline-hidden focus:ring-2',
    hasError
      ? 'border-danger-solid bg-danger-bg/50 focus:border-danger-solid focus:ring-danger-solid/25'
      : 'border-border-default bg-surface-subtle/50 focus:border-accent focus:bg-card focus:ring-accent/25',
  );
}

function FieldHeader(props: { htmlFor: string; label: string; counter: string }) {
  return (
    <div className="flex items-center justify-between gap-2">
      <label
        htmlFor={props.htmlFor}
        className="text-xs font-bold uppercase tracking-wider text-secondary"
      >
        {props.label}
      </label>
      <span className="text-[11px] font-semibold tabular-nums text-muted">
        {props.counter}
      </span>
    </div>
  );
}

function FieldError(props: { id: string; message: string | null }) {
  if (!props.message) return null;
  return (
    <p id={props.id} role="alert" className="text-xs font-semibold text-danger-ink">
      {props.message}
    </p>
  );
}

export function TagNameField(props: {
  id: string;
  errorId: string;
  value: string;
  error: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <FieldHeader
        htmlFor={props.id}
        label="Nama Tag"
        counter={`${props.value.length} / ${MAX_TAG_NAME_LENGTH}`}
      />
      <input
        ref={props.inputRef}
        id={props.id}
        type="text"
        value={props.value}
        autoComplete="off"
        aria-invalid={props.error ? 'true' : 'false'}
        aria-describedby={props.error ? props.errorId : undefined}
        placeholder="Contoh: Fix Bug"
        onChange={(e) => props.onChange(e.target.value)}
        className={inputClass(Boolean(props.error))}
      />
      <FieldError id={props.errorId} message={props.error} />
    </div>
  );
}

export function TagKeywordsField(props: {
  id: string;
  errorId: string;
  value: string;
  count: number;
  preview: string[];
  error: string | null;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1.5">
      <FieldHeader
        htmlFor={props.id}
        label="Kata Kunci"
        counter={`${props.count} / ${MAX_KEYWORDS_PER_TAG}`}
      />
      <input
        id={props.id}
        type="text"
        value={props.value}
        autoComplete="off"
        aria-invalid={props.error ? 'true' : 'false'}
        aria-describedby={props.error ? props.errorId : undefined}
        placeholder="fix, bug, perbaiki (pisahkan dengan koma)"
        onChange={(e) => props.onChange(e.target.value)}
        className={inputClass(Boolean(props.error))}
      />
      <FieldError id={props.errorId} message={props.error} />
      {props.preview.length > 0 && (
        <ul aria-label="Pratinjau kata kunci" className="flex flex-wrap gap-1.5 pt-1">
          {props.preview.map((keyword) => (
            <li
              key={keyword}
              className="rounded-pill border border-border-default bg-surface-subtle px-2.5 py-0.5 text-[11px] font-medium text-secondary"
            >
              {keyword}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
