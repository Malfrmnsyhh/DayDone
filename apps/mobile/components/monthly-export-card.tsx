import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { ExportFormat } from '@daydone/shared';

import { ExportErrorBanner } from '@/components/export-error-banner';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { formatMonthYearIndonesian } from '@/lib/date';
import { exportMonthlyLogs, getExportErrorMessage } from '@/lib/exports-api';
import { useTheme } from '@/lib/theme-context';

const FORMAT_LABELS: Record<ExportFormat, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
};

export interface MonthlyExportCardProps {
  /** Bulan aktif (YYYY-MM) dari layar Statistik; tidak ada pemilih bulan ganda. */
  month: string;
}

/**
 * Kartu "Ekspor Rekap Bulanan" (Fase E3): mengunduh rekap bulan aktif sebagai
 * PDF atau DOCX lalu membuka share sheet native.
 */
export function MonthlyExportCard({ month }: MonthlyExportCardProps) {
  const { theme } = useTheme();
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null,
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Guard sinkron: state React baru terbaca setelah render, ref langsung.
  const isExportingRef = useRef(false);
  const isMountedRef = useRef(true);
  // Bulan terkini, agar error dari ekspor bulan lama tidak muncul setelah ganti bulan.
  const monthRef = useRef(month);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Error otomatis bersih saat pengguna mengganti bulan.
  useEffect(() => {
    monthRef.current = month;
    setErrorMessage(null);
  }, [month]);

  const handleExport = useCallback(
    async (format: ExportFormat) => {
      if (isExportingRef.current) return;
      isExportingRef.current = true;
      const requestedMonth = month;
      setExportingFormat(format);
      setErrorMessage(null);

      try {
        await exportMonthlyLogs({ month: requestedMonth, format });
      } catch (error) {
        if (isMountedRef.current && monthRef.current === requestedMonth) {
          setErrorMessage(getExportErrorMessage(error));
        }
      } finally {
        isExportingRef.current = false;
        if (isMountedRef.current) {
          setExportingFormat(null);
        }
      }
    },
    [month],
  );

  const isExporting = exportingFormat !== null;
  const monthLabel = formatMonthYearIndonesian(month);

  return (
    <BentoCard variant="white" accessibilityState={{ busy: isExporting }}>
      <View style={styles.headerRow}>
        <View
          style={[
            styles.iconBadge,
            {
              backgroundColor: theme.colors.heroPeriwinkle,
              borderColor: theme.colors.bentoPeriwinkleBorder,
              borderWidth: 1,
              borderRadius: theme.radius.md,
            },
          ]}
        >
          <MaterialIcons
            name="file-download"
            size={22}
            color={theme.colors.bentoPeriwinkleInk}
          />
        </View>
        <View style={styles.headerText}>
          <Text
            accessibilityRole="header"
            style={[theme.typography.label, { color: theme.colors.primary }]}
          >
            Ekspor Rekap Bulanan
          </Text>
          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.muted, marginTop: 2 },
            ]}
          >
            Rekap tabel logbook bulan {monthLabel}
          </Text>
        </View>
      </View>

      <View style={styles.buttonRow}>
        {(['pdf', 'docx'] as const).map((format) => {
          const isThisExporting = exportingFormat === format;
          return (
            <PillButton
              key={format}
              label={
                isThisExporting
                  ? `Menyiapkan ${FORMAT_LABELS[format]}...`
                  : `Ekspor ${FORMAT_LABELS[format]}`
              }
              variant={format === 'pdf' ? 'dark' : 'secondary'}
              disabled={isExporting}
              onPress={() => void handleExport(format)}
              accessibilityLabel={
                isThisExporting
                  ? `Menyiapkan ${FORMAT_LABELS[format]}`
                  : `Ekspor rekap ${monthLabel} sebagai ${FORMAT_LABELS[format]}`
              }
              style={styles.exportButton}
            />
          );
        })}
      </View>

      {errorMessage ? (
        <ExportErrorBanner
          message={errorMessage}
          onDismiss={() => setErrorMessage(null)}
        />
      ) : null}
    </BentoCard>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBadge: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 16,
  },
  exportButton: {
    flex: 1,
    alignSelf: 'stretch',
    paddingHorizontal: 8,
  },
});
