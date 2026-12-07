import { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { TagColor, TagItem } from '@daydone/shared';

import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { TagFormFields } from '@/components/tags/tag-form-fields';
import {
  getTagFormServerError,
  validateTagForm,
  type TagFormField,
} from '@/lib/tag-form-logic';
import { useCreateTag, useUpdateTag } from '@/lib/tags-api';
import { useTheme } from '@/lib/theme-context';

export interface TagFormModalProps {
  /** Tag yang diubah; tanpa nilai = mode buat. */
  tag?: TagItem;
  onClose: () => void;
}

/**
 * Modal layar penuh buat/ubah tag (latar `canvas`, tanpa scrim hardcoded).
 * Induk me-mount hanya saat terbuka, jadi state form selalu segar.
 */
export function TagFormModal({ tag, onClose }: TagFormModalProps) {
  const { theme } = useTheme();
  const mode = tag ? 'edit' : 'create';
  const createTag = useCreateTag();
  const updateTag = useUpdateTag();
  const isPending = createTag.isPending || updateTag.isPending;

  const [name, setName] = useState(tag?.name ?? '');
  const [color, setColor] = useState<TagColor>(tag?.color ?? 'periwinkle');
  const [keywordsRaw, setKeywordsRaw] = useState(tag?.keywords.join(', ') ?? '');
  const [errors, setErrors] = useState<Partial<Record<TagFormField, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const isSubmittingRef = useRef(false);
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const handleSubmit = async () => {
    if (isSubmittingRef.current) return;
    const result = validateTagForm({ name, color, keywordsRaw }, mode);
    if (!result.valid) {
      setErrors(result.errors);
      setFormError(null);
      return;
    }
    setErrors({});
    setFormError(null);
    isSubmittingRef.current = true;
    try {
      if (tag) {
        await updateTag.mutateAsync({ id: tag.id, dto: result.data });
      } else {
        await createTag.mutateAsync(result.data);
      }
      if (isMountedRef.current) onClose();
    } catch (error: unknown) {
      if (!isMountedRef.current) return;
      const serverError = getTagFormServerError(error);
      if (serverError.field === 'name') {
        setErrors({ name: serverError.message });
      } else {
        setFormError(serverError.message);
      }
    } finally {
      isSubmittingRef.current = false;
    }
  };

  return (
    <Modal
      visible
      animationType="slide"
      onRequestClose={() => {
        if (!isPending) onClose();
      }}
    >
      <SafeAreaView
        style={[styles.flex, { backgroundColor: theme.colors.canvas }]}
      >
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.content}
          >
            <Text style={[theme.typography.title, { color: theme.colors.primary }]}>
              {mode === 'edit' ? 'Ubah Tag' : 'Buat Tag'}
            </Text>

            {formError ? (
              <BentoCard variant="danger" accessibilityRole="alert">
                <Text style={[theme.typography.body, { color: theme.colors.dangerInk }]}>
                  {formError}
                </Text>
              </BentoCard>
            ) : null}

            <TagFormFields
              name={name}
              color={color}
              keywordsRaw={keywordsRaw}
              nameError={errors.name}
              keywordsError={errors.keywords}
              disabled={isPending}
              onNameChange={setName}
              onColorChange={setColor}
              onKeywordsChange={setKeywordsRaw}
            />

            <View style={styles.actions}>
              <PillButton
                label="Batal"
                variant="secondary"
                disabled={isPending}
                onPress={onClose}
                accessibilityLabel="Batal"
              />
              <PillButton
                label={mode === 'edit' ? 'Simpan Perubahan' : 'Buat Tag'}
                variant="dark"
                loading={isPending}
                onPress={() => void handleSubmit()}
                accessibilityLabel={
                  mode === 'edit' ? 'Simpan perubahan tag' : 'Buat tag'
                }
              />
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: 20, gap: 16 },
  actions: { flexDirection: 'row', gap: 10, justifyContent: 'flex-end' },
});
