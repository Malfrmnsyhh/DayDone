import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/lib/theme-context';

export type PillVariant =
  | 'dark'
  | 'accent'
  | 'secondary'
  | 'emerald'
  | 'danger';

export interface PillButtonProps extends Omit<PressableProps, 'style'> {
  label: string;
  variant?: PillVariant;
  /** Tampilkan spinner dan nonaktifkan tombol selama proses berjalan. */
  loading?: boolean;
  /** Ikon opsional di kiri label. */
  icon?: React.ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tombol pill tactile. `minHeight` 44 memenuhi ukuran target sentuh minimum
 * (NFR-08), dan status disabled/loading dibedakan lewat opasitas.
 */
export function PillButton({
  label,
  variant = 'dark',
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  style,
  ...rest
}: PillButtonProps) {
  const { theme } = useTheme();
  const isInactive = disabled === true || loading;

  const palette: Record<PillVariant, { background: string; ink: string }> = {
    dark: {
      background: theme.colors.actionPrimaryBg,
      ink: theme.colors.actionPrimaryInk,
    },
    accent: {
      background: theme.colors.actionPrimaryBg,
      ink: theme.colors.actionPrimaryInk,
    },
    secondary: {
      background: theme.colors.surfaceSubtle,
      ink: theme.colors.primary,
    },
    emerald: {
      background: theme.colors.successSolid,
      ink: theme.colors.successSolidInk,
    },
    danger: { background: theme.colors.dangerSolid, ink: theme.colors.onSolid },
  };

  const { background, ink } = palette[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isInactive, busy: loading }}
      disabled={isInactive}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: background,
          borderRadius: theme.radius.pill,
          paddingHorizontal: theme.spacing[5],
          opacity: isInactive ? 0.55 : pressed ? 0.85 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator size="small" color={ink} />
      ) : (
        <View style={styles.content}>
          {icon}
          <Text
            style={[
              theme.typography.label,
              { color: ink, fontFamily: theme.fontFamily.bodySemiBold },
            ]}
            numberOfLines={1}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
});
