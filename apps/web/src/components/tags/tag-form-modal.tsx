import {
  TAG_COLORS,
  createTagSchema,
  updateTagSchema,
  type CreateTagDto,
  type TagColor,
  type TagItem,
} from '@daydone/shared';
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { ApiError } from '../../api/api-error.js';
import { useCreateTag, useUpdateTag } from '../../api/tags.js';
import { TagFormModalView } from './tag-form-modal-view.js';
import {
  FOCUSABLE_SELECTOR,
  firstIssueByField,
  normalizeKeywordPreview,
  splitKeywordInput,
} from './tag-form-utils.js';

export interface TagFormModalProps {
  isOpen: boolean;
  /** Tag yang diubah; `null`/`undefined` = mode buat. */
  tag?: TagItem | null;
  onClose: () => void;
}

export function TagFormModal({ isOpen, tag, onClose }: TagFormModalProps) {
  const isEdit = Boolean(tag);
  const ids = {
    title: useId(),
    name: useId(),
    nameError: useId(),
    keywords: useId(),
    keywordsError: useId(),
  };

  const dialogRef = useRef<HTMLDivElement>(null);
  const nameInputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const isSubmittingRef = useRef(false);
  const isMountedRef = useRef(true);

  const createMutation = useCreateTag();
  const updateMutation = useUpdateTag();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const [name, setName] = useState('');
  const [color, setColor] = useState<TagColor>('periwinkle');
  const [keywordsRaw, setKeywordsRaw] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [serverErrorField, setServerErrorField] = useState<'name' | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Reset isian setiap kali modal dibuka (buat: kosong, ubah: nilai tag).
  useEffect(() => {
    if (!isOpen) return;
    setName(tag?.name ?? '');
    setColor((tag?.color as TagColor | undefined) ?? 'periwinkle');
    setKeywordsRaw(tag?.keywords.join(', ') ?? '');
    setFieldErrors({});
    setServerError(null);
    setServerErrorField(null);
    isSubmittingRef.current = false;
  }, [isOpen, tag]);

  // Fokus awal ke input nama, kembalikan fokus saat ditutup.
  useEffect(() => {
    if (!isOpen) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    nameInputRef.current?.focus();
    return () => {
      previousFocusRef.current?.focus();
    };
  }, [isOpen]);

  // Escape menutup; Tab/Shift+Tab terkunci di dalam dialog.
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPending) {
        onClose();
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isPending, onClose]);

  const keywordList = useMemo(() => splitKeywordInput(keywordsRaw), [keywordsRaw]);
  const keywordPreview = useMemo(
    () => normalizeKeywordPreview(keywordList),
    [keywordList],
  );

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmittingRef.current || isPending) return;

    setServerError(null);
    setServerErrorField(null);

    const schema = isEdit ? updateTagSchema : createTagSchema;
    const parsed = schema.safeParse({ name, color, keywords: keywordList });
    if (!parsed.success) {
      setFieldErrors(firstIssueByField(parsed.error.issues));
      return;
    }
    setFieldErrors({});

    isSubmittingRef.current = true;
    try {
      if (isEdit && tag) {
        await updateMutation.mutateAsync({ id: tag.id, dto: parsed.data });
      } else {
        await createMutation.mutateAsync(parsed.data as CreateTagDto);
      }
      if (isMountedRef.current) onClose();
    } catch (error) {
      if (!isMountedRef.current) return;
      if (error instanceof ApiError) {
        setServerError(error.message);
        if (error.code === 'TAG_NAME_CONFLICT') setServerErrorField('name');
      } else {
        setServerError('Gagal menyimpan tag. Periksa koneksi lalu coba lagi.');
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  if (!isOpen) return null;

  return (
    <TagFormModalView
      ids={ids}
      isEdit={isEdit}
      isPending={isPending}
      colors={TAG_COLORS}
      name={name}
      color={color}
      keywordsRaw={keywordsRaw}
      keywordCount={keywordList.length}
      keywordPreview={keywordPreview}
      nameError={
        fieldErrors.name ?? (serverErrorField === 'name' ? serverError : null)
      }
      keywordsError={fieldErrors.keywords ?? null}
      generalError={serverErrorField === 'name' ? null : serverError}
      dialogRef={dialogRef}
      nameInputRef={nameInputRef}
      onNameChange={setName}
      onColorChange={setColor}
      onKeywordsChange={setKeywordsRaw}
      onSubmit={handleSubmit}
      onClose={onClose}
    />
  );
}
