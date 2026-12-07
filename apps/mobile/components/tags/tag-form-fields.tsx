import { StyleSheet, Text, TextInput, View } from 'react-native';
import {
  MAX_KEYWORDS_PER_TAG,
  MAX_TAG_NAME_LENGTH,
  type TagColor,
} from '@daydone/shared';

import { TagColorPicker } from '@/components/tags/tag-color-picker';
import { normalizeKeywordPreview, splitKeywordInput } from '@/lib/tag-form-logic';
import { useTheme } from '@/lib/theme-context';

export interface TagFormFieldsProps {
  name: string;
  color: TagColor;
  keywordsRaw: string;
  nameError?: string;
  keywordsError?: string;
  disabled: boolean;
  onNameChange: (value: string) => void;
  onColorChange: (value: TagColor) => void;
  onKeywordsChange: (value: string) => void;
}

/** Field nama, warna, dan kata kunci beserta counter, pratinjau, dan error inline. */
export function TagFormFields(props: TagFormFieldsProps) {
  const { theme } = useTheme();
  const keywords = splitKeywordInput(props.keywordsRaw);
  const preview = normalizeKeywordPreview(keywords);

  const inputStyle = (hasError: boolean) => [
    styles.input,
    theme.typography.body,
    {
      color: theme.colors.primary,
      backgroundColor: theme.colors.card,
      borderRadius: theme.radius.md,
      borderColor: hasError
        ? theme.colors.dangerSolid
        : theme.colors.borderDefault,
    },
  ];
  const label = [theme.typography.label, { color: theme.colors.primary }];
  const caption = [theme.typography.caption, { color: theme.colors.muted }];
  const errorText = [theme.typography.caption, { color: theme.colors.dangerInk }];

  return (
    <>
      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={label}>Nama Tag</Text>
          <Text style={caption}>
            {props.name.length}/{MAX_TAG_NAME_LENGTH}
          </Text>
        </View>
        <TextInput
          style={inputStyle(Boolean(props.nameError))}
          value={props.name}
          onChangeText={props.onNameChange}
          editable={!props.disabled}
          placeholder="Contoh: Fix Bug"
          placeholderTextColor={theme.colors.muted}
          accessibilityLabel="Nama tag"
        />
        {props.nameError ? (
          <Text accessibilityRole="alert" style={errorText}>
            {props.nameError}
          </Text>
        ) : null}
      </View>

      <View style={styles.field}>
        <Text style={label}>Warna</Text>
        <TagColorPicker
          value={props.color}
          onChange={props.onColorChange}
          disabled={props.disabled}
        />
      </View>

      <View style={styles.field}>
        <View style={styles.labelRow}>
          <Text style={label}>Kata Kunci (pisahkan koma)</Text>
          <Text style={caption}>
            {keywords.length}/{MAX_KEYWORDS_PER_TAG}
          </Text>
        </View>
        <TextInput
          style={inputStyle(Boolean(props.keywordsError))}
          value={props.keywordsRaw}
          onChangeText={props.onKeywordsChange}
          editable={!props.disabled}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="fix, bug, perbaiki"
          placeholderTextColor={theme.colors.muted}
          accessibilityLabel="Kata kunci tag"
        />
        {preview.length > 0 ? (
          <Text style={caption}>Tersimpan sebagai: {preview.join(', ')}</Text>
        ) : null}
        {props.keywordsError ? (
          <Text accessibilityRole="alert" style={errorText}>
            {props.keywordsError}
          </Text>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  field: { gap: 8 },
  labelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  input: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
