import React, { useMemo, useReducer, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreventRemove } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import type { CreateLogDto, TagItem } from '@daydone/shared';
import {
  MAX_DESCRIPTION_LENGTH,
  MAX_TAGS_PER_LOG,
  matchAutoTags,
} from '@daydone/shared';

import { TagPicker } from '@/components/tags/tag-picker';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import {
  formatDateIndonesian,
  getTodayLocalDateString,
  isValidDateString,
  shiftLocalDateString,
} from '@/lib/date';
import {
  type LogDateConflictInfo,
  type LogFormValidationErrors,
  validateLogFormInput,
} from '@/lib/logs-api';
import {
  initTagPickerState,
  sameIdSet,
  selectTagIds,
  tagPickerReducer,
} from '@/lib/tag-picker-logic';
import { useTheme } from '@/lib/theme-context';

// Identitas stabil agar `useMemo` auto-tag tidak dihitung ulang tiap render.
const NO_TAGS: readonly TagItem[] = [];
const NO_TAGS_IDS: readonly string[] = [];

export interface LogFormProps {
  mode: 'create' | 'edit';
  initialDate: string;
  initialDescription?: string;
  /** Daftar tag milik user; harus sudah dimuat sebelum form dirender. */
  tags?: readonly TagItem[];
  /**
   * Tag awal. Dibekukan saat mount, jadi refetch detail di mode edit tidak
   * menimpa perubahan tag yang belum disimpan (setara `initializedLogIdRef` web).
   */
  initialTagIds?: readonly string[];
  isSubmitting: boolean;
  conflictError: LogDateConflictInfo | null;
  submitError: string | null;
  onClearServerError: () => void;
  onSubmit: (data: CreateLogDto) => Promise<boolean>;
  onOpenConflictLog: (existingLogId: string) => void;
}

export function LogForm({
  mode,
  initialDate,
  initialDescription = '',
  tags = NO_TAGS,
  initialTagIds = NO_TAGS_IDS,
  isSubmitting,
  conflictError,
  submitError,
  onClearServerError,
  onSubmit,
  onOpenConflictLog,
}: LogFormProps) {
  const { theme } = useTheme();
  const today = getTodayLocalDateString();
  const yesterday = shiftLocalDateString(today, -1);

  const [date, setDate] = useState(initialDate);
  const [description, setDescription] = useState(initialDescription);
  const [fieldErrors, setFieldErrors] = useState<LogFormValidationErrors>({});
  const [isGuardBypassed, setIsGuardBypassed] = useState(false);

  // Mode buat: auto-tag real-time. Mode ubah: tag lama dipertahankan.
  const [baselineTagIds] = useState<readonly string[]>(initialTagIds);
  const [tagState, dispatchTag] = useReducer(
    tagPickerReducer,
    undefined,
    () => initTagPickerState(mode === 'create' ? 'auto' : 'manual', initialTagIds),
  );
  const autoIds = useMemo(
    () =>
      matchAutoTags(
        description,
        tags.map(({ id, name, slug, keywords }) => ({ id, name, slug, keywords })),
        MAX_TAGS_PER_LOG,
      ),
    [description, tags],
  );
  const selectedTagIds = selectTagIds(tagState, autoIds);

  const isDirty =
    date !== initialDate ||
    description !== initialDescription ||
    !sameIdSet(selectedTagIds, baselineTagIds);
  const isDateValid = isValidDateString(date);
  const canStepForward = isDateValid && date < today;
  const canStepBackward = isDateValid;

  // Proteksi unsaved changes saat user menekan Back atau keluar dari layar
  const disablePrevention = usePreventRemove(
    isDirty && !isGuardBypassed,
    ({ repeat }) => {
      Alert.alert(
        'Buang perubahan?',
        'Perubahan yang kamu ketik pada logbook belum disimpan. Yakin ingin meninggalkan halaman ini?',
        [
          { text: 'Lanjut Menulis', style: 'cancel' },
          {
            text: 'Tinggalkan',
            style: 'destructive',
            onPress: () => {
              setIsGuardBypassed(true);
              repeat();
            },
          },
        ],
      );
    },
  );

  const handleDateChange = (nextDate: string) => {
    setDate(nextDate);
    if (fieldErrors.date) {
      setFieldErrors((prev) => ({ ...prev, date: undefined }));
    }
    if (conflictError || submitError) {
      onClearServerError();
    }
  };

  const handleDescriptionChange = (nextDesc: string) => {
    setDescription(nextDesc);
    if (fieldErrors.description) {
      setFieldErrors((prev) => ({ ...prev, description: undefined }));
    }
    if (submitError) {
      onClearServerError();
    }
  };

  const handleStepDate = (deltaDays: number) => {
    if (!isDateValid) {
      handleDateChange(today);
      return;
    }

    const nextDate = shiftLocalDateString(date, deltaDays);
    if (nextDate > today) {
      return;
    }
    handleDateChange(nextDate);
  };

  const handleOpenConflict = (existingLogId: string) => {
    setIsGuardBypassed(true);
    disablePrevention();
    onOpenConflictLog(existingLogId);
  };

  const handlePressSubmit = async () => {
    if (isSubmitting) {
      return;
    }

    const validation = validateLogFormInput({ date, description }, today);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      return;
    }

    setFieldErrors({});
    setIsGuardBypassed(true);
    disablePrevention();
    // `tagIds` selalu eksplisit (termasuk []), agar server tidak auto-tag ulang
    // atau mempertahankan tag yang sudah dilepas user.
    const succeeded = await onSubmit({
      ...validation.data,
      tagIds: selectedTagIds,
    });
    if (!succeeded) {
      setIsGuardBypassed(false);
    }
  };

  const charCount = description.length;
  const isOverLimit = charCount > MAX_DESCRIPTION_LENGTH;
  const isNearLimit = !isOverLimit && charCount >= MAX_DESCRIPTION_LENGTH - 500;

  const counterColor = isOverLimit
    ? theme.colors.dangerInk
    : isNearLimit
      ? theme.colors.warningInk
      : theme.colors.muted;

  const counterBackground = isOverLimit
    ? theme.colors.dangerBg
    : isNearLimit
      ? theme.colors.warningBg
      : theme.colors.surfaceSubtle;

  /** Pintasan tanggal berbentuk pill dengan state aktif. */
  const renderShortcut = (
    label: string,
    value: string,
    accessibilityLabel: string,
  ) => {
    const isActive = date === value;

    return (
      <Pressable
        onPress={() => handleDateChange(value)}
        disabled={isSubmitting}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityState={{ selected: isActive, disabled: isSubmitting }}
        style={({ pressed }) => [
          styles.shortcut,
          {
            backgroundColor: isActive
              ? theme.colors.selectedBg
              : theme.colors.surfaceSubtle,
            borderColor: isActive
              ? theme.colors.selectedBorder
              : theme.colors.borderDefault,
            borderWidth: 1,
            borderRadius: theme.radius.pill,
            opacity: isSubmitting ? 0.55 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <Text
          style={[
            theme.typography.label,
            {
              color: isActive
                ? theme.colors.selectedInk
                : theme.colors.primary,
            },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['bottom']}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          {/* Callout Konflik 409 LOG_DATE_CONFLICT */}
          {conflictError ? (
            <BentoCard variant="danger" accessibilityRole="alert">
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.dangerInk },
                ]}
              >
                Tanggal Sudah Memiliki Logbook
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.dangerInk, marginTop: 6 },
                ]}
              >
                {conflictError.message}
              </Text>
              {conflictError.existingLogId ? (
                <PillButton
                  label="Buka logbook tanggal itu"
                  variant="danger"
                  onPress={() =>
                    handleOpenConflict(conflictError.existingLogId as string)
                  }
                  accessibilityLabel="Buka logbook tanggal itu"
                  style={styles.alertAction}
                  icon={
                    <MaterialIcons
                      name="arrow-forward"
                      size={16}
                      color={theme.colors.onSolid}
                    />
                  }
                />
              ) : null}
            </BentoCard>
          ) : null}

          {/* Callout Error Umum */}
          {!conflictError && submitError ? (
            <BentoCard variant="danger" accessibilityRole="alert">
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.dangerInk },
                ]}
              >
                Gagal Menyimpan
              </Text>
              <Text
                style={[
                  theme.typography.body,
                  { color: theme.colors.dangerInk, marginTop: 6 },
                ]}
              >
                {submitError}
              </Text>
            </BentoCard>
          ) : null}

          {/* Tanggal logbook — tetap bisa diubah di mode edit (US-07) */}
          <BentoCard variant="white" rounded="hero">
            <Text
              style={[theme.typography.label, { color: theme.colors.primary }]}
            >
              Tanggal Logbook
            </Text>
            <Text
              style={[
                theme.typography.title,
                {
                  color: isDateValid
                    ? theme.colors.primary
                    : theme.colors.dangerInk,
                  marginTop: 4,
                },
              ]}
            >
              {isDateValid
                ? formatDateIndonesian(date)
                : 'Format tanggal belum valid (YYYY-MM-DD)'}
            </Text>

            <View style={styles.shortcutRow}>
              {renderShortcut('Hari Ini', today, 'Pilih tanggal hari ini')}
              {renderShortcut('Kemarin', yesterday, 'Pilih tanggal kemarin')}
            </View>

            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => handleStepDate(-1)}
                disabled={!canStepBackward || isSubmitting}
                accessibilityRole="button"
                accessibilityLabel="Mundur 1 hari"
                style={({ pressed }) => [
                  styles.stepperButton,
                  {
                    backgroundColor: theme.colors.surfaceSubtle,
                    borderRadius: theme.radius.pill,
                    opacity:
                      !canStepBackward || isSubmitting
                        ? 0.45
                        : pressed
                          ? 0.8
                          : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name="chevron-left"
                  size={22}
                  color={theme.colors.primary}
                />
              </Pressable>

              <TextInput
                style={[
                  styles.dateInput,
                  theme.typography.body,
                  {
                    color: theme.colors.primary,
                    backgroundColor: theme.colors.card,
                    borderRadius: theme.radius.md,
                    borderColor: fieldErrors.date
                      ? theme.colors.dangerSolid
                      : theme.colors.borderSubtle,
                  },
                ]}
                value={date}
                onChangeText={handleDateChange}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={theme.colors.muted}
                autoCapitalize="none"
                autoCorrect={false}
                maxLength={10}
                editable={!isSubmitting}
                accessibilityLabel="Input tanggal format YYYY-MM-DD"
              />

              <Pressable
                onPress={() => handleStepDate(1)}
                disabled={!canStepForward || isSubmitting}
                accessibilityRole="button"
                accessibilityLabel="Maju 1 hari"
                style={({ pressed }) => [
                  styles.stepperButton,
                  {
                    backgroundColor: theme.colors.surfaceSubtle,
                    borderRadius: theme.radius.pill,
                    opacity:
                      !canStepForward || isSubmitting
                        ? 0.45
                        : pressed
                          ? 0.8
                          : 1,
                  },
                ]}
              >
                <MaterialIcons
                  name="chevron-right"
                  size={22}
                  color={theme.colors.primary}
                />
              </Pressable>
            </View>

            {fieldErrors.date ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.dangerInk, marginTop: 8 },
                ]}
              >
                {fieldErrors.date}
              </Text>
            ) : (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.muted, marginTop: 8 },
                ]}
              >
                Maksimal hari ini ({today}) menurut zona waktu perangkat.
              </Text>
            )}
          </BentoCard>

          {/* Deskripsi kegiatan + counter karakter */}
          <BentoCard variant="white" rounded="hero">
            <View style={styles.descHeader}>
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.primary, flex: 1 },
                ]}
              >
                Deskripsi Kegiatan Magang
              </Text>
              <View
                style={[
                  styles.counterPill,
                  {
                    backgroundColor: counterBackground,
                    borderRadius: theme.radius.pill,
                  },
                ]}
              >
                <Text
                  style={[theme.typography.caption, { color: counterColor }]}
                >
                  {charCount} / {MAX_DESCRIPTION_LENGTH}
                </Text>
              </View>
            </View>

            <TextInput
              style={[
                styles.descriptionInput,
                theme.typography.body,
                {
                  color: theme.colors.primary,
                  backgroundColor: theme.colors.canvas,
                  borderRadius: theme.radius.md,
                  borderColor: fieldErrors.description
                    ? theme.colors.dangerSolid
                    : theme.colors.borderSubtle,
                },
              ]}
              value={description}
              onChangeText={handleDescriptionChange}
              placeholder="Catat aktivitas, fitur yang dikerjakan, kendala, atau hal baru yang kamu pelajari hari ini..."
              placeholderTextColor={theme.colors.muted}
              multiline
              textAlignVertical="top"
              editable={!isSubmitting}
              accessibilityLabel="Deskripsi kegiatan magang"
            />

            {fieldErrors.description ? (
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.dangerInk, marginTop: 8 },
                ]}
              >
                {fieldErrors.description}
              </Text>
            ) : null}
          </BentoCard>

          <BentoCard variant="white" rounded="hero">
            <TagPicker
              tags={tags}
              selectedIds={selectedTagIds}
              autoIds={autoIds}
              manualIds={tagState.manualIds}
              mode={tagState.mode}
              disabled={isSubmitting}
              onToggle={(id) =>
                dispatchTag({ type: 'toggle', id, selectedIds: selectedTagIds })
              }
              onRedetect={() => dispatchTag({ type: 'redetect', autoIds })}
            />
          </BentoCard>

          <PillButton
            label={
              isSubmitting
                ? 'Menyimpan...'
                : mode === 'edit'
                  ? 'Simpan Perubahan'
                  : 'Simpan Logbook'
            }
            variant="dark"
            fullWidth
            loading={isSubmitting}
            onPress={() => void handlePressSubmit()}
            accessibilityLabel={
              mode === 'edit' ? 'Simpan perubahan logbook' : 'Simpan logbook'
            }
            style={styles.submitButton}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  container: {
    padding: 16,
    paddingBottom: 36,
    gap: 14,
  },
  alertAction: {
    marginTop: 12,
  },
  shortcutRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
  },
  shortcut: {
    minHeight: 40,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
  },
  stepperButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateInput: {
    flex: 1,
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
    textAlign: 'center',
  },
  descHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  counterPill: {
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  descriptionInput: {
    minHeight: 180,
    padding: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  submitButton: {
    minHeight: 48,
  },
});
