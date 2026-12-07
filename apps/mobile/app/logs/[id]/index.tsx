import React, { useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { MaterialIcons } from '@expo/vector-icons';
import { MAX_ATTACHMENTS } from '@daydone/shared';

import { DriveReconnectBanner } from '@/components/drive-banner';
import { TagBadge } from '@/components/tags/tag-badge';
import { BentoCard } from '@/components/ui/bento-card';
import { PillButton } from '@/components/ui/pill-button';
import { ScreenState } from '@/components/ui/screen-state';
import { useAuth } from '@/lib/auth-store';
import {
  runSequentialUploadQueue,
  type SelectedImageFile,
  uploadAttachmentXHR,
  type UploadQueueItem,
  useDeleteAttachment,
  validateSelectedImages,
} from '@/lib/attachments-api';
import { formatDateIndonesian } from '@/lib/date';
import { pickImageFromCamera, pickImagesFromGallery } from '@/lib/image-picker';
import { isNotFoundError, useDeleteLog, useLogDetail } from '@/lib/logs-api';
import { useTheme } from '@/lib/theme-context';

export default function LogDetailScreen() {
  const { theme } = useTheme();
  const { id } = useLocalSearchParams<{ id?: string | string[] }>();
  const logId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();

  const { data: log, isLoading, isError, error, refetch } = useLogDetail(logId);
  const deleteLog = useDeleteLog();
  const deleteAttachment = useDeleteAttachment();

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [validationWarnings, setValidationWarnings] = useState<string[]>([]);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<
    string | null
  >(null);

  // Menyimpan ID lampiran yang sudah pernah memicu refetch akibat signed URL kedaluwarsa
  const retriedAttachmentIdsRef = useRef<Set<string>>(new Set());

  const sortedAttachments = useMemo(() => {
    if (!log?.attachments) return [];
    return [...log.attachments].sort((a, b) => a.position - b.position);
  }, [log?.attachments]);

  const remainingQuota = Math.max(
    0,
    MAX_ATTACHMENTS - sortedAttachments.length,
  );
  const isDriveConnected = user?.driveStatus === 'CONNECTED';
  const canAddPhotos =
    isDriveConnected &&
    remainingQuota > 0 &&
    !isUploading &&
    !deleteLog.isPending;

  const selectedAttachment =
    selectedIndex !== null ? (sortedAttachments[selectedIndex] ?? null) : null;

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      retriedAttachmentIdsRef.current.clear();
      await refetch();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleImageError = (attachmentId: string) => {
    // Fail-safe: refetch detail tepat 1x per lampiran bila signed URL kedaluwarsa (> 5 menit)
    if (retriedAttachmentIdsRef.current.has(attachmentId)) {
      return;
    }
    retriedAttachmentIdsRef.current.add(attachmentId);
    void refetch();
  };

  const enqueueAndUploadFiles = async (selectedFiles: SelectedImageFile[]) => {
    if (!log || selectedFiles.length === 0) {
      return;
    }

    const validation = validateSelectedImages(
      selectedFiles,
      sortedAttachments.length,
    );
    setValidationWarnings(validation.errors);

    if (validation.accepted.length === 0) {
      return;
    }

    const batchPrefix = `${Date.now()}`;
    const newItems: UploadQueueItem[] = validation.accepted.map(
      (file, index) => ({
        id: `${batchPrefix}-${index}`,
        fileName: file.name,
        file,
        status: 'pending',
        progress: 0,
      }),
    );

    setUploadQueue((prev) => [
      ...prev.filter((item) => item.status === 'error'),
      ...newItems,
    ]);
    setIsUploading(true);

    try {
      await runSequentialUploadQueue({
        items: newItems,
        uploadFn: (file, onProgress) =>
          uploadAttachmentXHR(log.id, file, onProgress),
        onItemUpdate: (itemId, patch) => {
          setUploadQueue((prev) =>
            prev.map((item) =>
              item.id === itemId ? { ...item, ...patch } : item,
            ),
          );
        },
        onAnySuccess: () => {
          void queryClient.invalidateQueries({ queryKey: ['logs'] });
        },
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleCameraPress = async () => {
    if (!canAddPhotos) return;
    setValidationWarnings([]);
    const picked = await pickImageFromCamera();
    if (picked) {
      await enqueueAndUploadFiles([picked]);
    }
  };

  const handleGalleryPress = async () => {
    if (!canAddPhotos) return;
    setValidationWarnings([]);
    const pickedList = await pickImagesFromGallery(remainingQuota);
    if (pickedList.length > 0) {
      await enqueueAndUploadFiles(pickedList);
    }
  };

  const handleDismissQueueItem = (itemId: string) => {
    setUploadQueue((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleDeleteAttachmentPress = (attachmentId: string) => {
    Alert.alert(
      'Hapus Foto Dokumentasi?',
      'Foto ini akan dihapus dari logbook dan file aslinya di Google Drive akan dipindahkan ke Sampah (Trash).',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus Foto',
          style: 'destructive',
          onPress: async () => {
            setDeletingAttachmentId(attachmentId);
            try {
              await deleteAttachment.mutateAsync(attachmentId);
              if (selectedAttachment?.id === attachmentId) {
                setSelectedIndex(null);
              }
            } catch (err: unknown) {
              const message =
                err instanceof Error
                  ? err.message
                  : 'Gagal menghapus foto. Silakan coba lagi.';
              Alert.alert('Gagal Menghapus Foto', message);
            } finally {
              setDeletingAttachmentId(null);
            }
          },
        },
      ],
    );
  };

  const handleEditPress = () => {
    if (!log) return;
    router.push({
      pathname: '/logs/[id]/edit',
      params: { id: log.id },
    });
  };

  const handleDeletePress = () => {
    if (!log) return;

    Alert.alert(
      'Hapus Logbook?',
      'Catatan logbook ini akan dihapus permanen. Foto dokumentasi terkait di Google Drive akan dipindahkan ke Sampah.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteLog.mutateAsync(log.id);
              router.back();
            } catch (err: unknown) {
              const message =
                err instanceof Error
                  ? err.message
                  : 'Gagal menghapus logbook. Silakan coba lagi.';
              Alert.alert('Gagal Menghapus', message);
            }
          },
        },
      ],
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState variant="loading" message="Memuat detail logbook..." />
      </SafeAreaView>
    );
  }

  if (isError && isNotFoundError(error)) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState
          variant="notFound"
          title="Logbook Tidak Ditemukan"
          message="Logbook ini mungkin sudah dihapus atau tautannya tidak valid."
          actionLabel="Kembali"
          onAction={() => router.back()}
        />
      </SafeAreaView>
    );
  }

  if (isError || !log) {
    return (
      <SafeAreaView
        style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
        edges={['bottom']}
      >
        <ScreenState
          variant="error"
          title="Gagal Memuat Detail"
          message={
            error instanceof Error
              ? error.message
              : 'Terjadi kesalahan saat menghubungi server.'
          }
          actionLabel="Coba Lagi"
          onAction={() => refetch()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safeArea, { backgroundColor: theme.colors.canvas }]}
      edges={['bottom']}
    >
      <ScrollView
        contentContainerStyle={styles.container}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[theme.colors.accent]}
            tintColor={theme.colors.accent}
          />
        }
      >
        {/* Header tanggal + kuota foto */}
        <BentoCard variant="sky" rounded="hero" elevated={2}>
          <Text
            style={[theme.typography.display, { color: theme.colors.primary }]}
          >
            {formatDateIndonesian(log.date)}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.quotaPill,
                {
                  backgroundColor: theme.colors.card,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <MaterialIcons
                name="photo"
                size={14}
                color={theme.colors.secondary}
              />
              <Text
                style={[
                  theme.typography.caption,
                  { color: theme.colors.secondary },
                ]}
              >
                {sortedAttachments.length} / {MAX_ATTACHMENTS} Foto
              </Text>
            </View>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.secondary },
              ]}
            >
              Tekan lama teks untuk menyalin
            </Text>
          </View>
          {(log.tags ?? []).length > 0 ? (
            <View style={styles.tagRow}>
              {(log.tags ?? []).map((tag) => (
                <TagBadge
                  key={tag.id}
                  tag={tag}
                  onPress={() =>
                    router.push({
                      pathname: '/tags/[id]',
                      params: { id: tag.id },
                    })
                  }
                />
              ))}
            </View>
          ) : null}
        </BentoCard>

        {/* Deskripsi teks murni (selectable agar mudah disalin ke laporan magang) */}
        <BentoCard variant="white" rounded="hero">
          <Text
            style={[theme.typography.body, { color: theme.colors.primary }]}
            selectable
          >
            {log.description}
          </Text>
        </BentoCard>

        {/* Galeri Foto Dokumentasi & Unggah */}
        <BentoCard variant="white" rounded="hero">
          <View style={styles.galleryHeader}>
            <Text
              style={[
                theme.typography.label,
                { color: theme.colors.primary, flex: 1 },
              ]}
            >
              Foto Dokumentasi
            </Text>
            <View
              style={[
                styles.quotaPill,
                {
                  backgroundColor:
                    remainingQuota > 0
                      ? theme.colors.successBg
                      : theme.colors.warningBg,
                  borderRadius: theme.radius.pill,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color:
                      remainingQuota > 0
                        ? theme.colors.successInk
                        : theme.colors.warningInk,
                  },
                ]}
              >
                {remainingQuota > 0
                  ? `Sisa kuota: ${remainingQuota}`
                  : 'Kuota penuh'}
              </Text>
            </View>
          </View>

          <Text
            style={[
              theme.typography.caption,
              { color: theme.colors.muted, marginTop: 8 },
            ]}
          >
            Format JPEG, PNG, atau WebP (maks. 10 MB/foto). Metadata EXIF dan
            lokasi GPS otomatis dihapus saat unggah demi privasi.
          </Text>

          {/* Banner Rekoneksi Google Drive (langsung bisa rekoneksi dari halaman detail) */}
          <View style={styles.bannerSlot}>
            <DriveReconnectBanner />
          </View>

          <View style={styles.uploadActionsRow}>
            <PillButton
              label="Kamera"
              variant="dark"
              disabled={!canAddPhotos}
              onPress={() => void handleCameraPress()}
              accessibilityLabel="Ambil foto dari kamera"
              icon={
                <MaterialIcons
                  name="photo-camera"
                  size={16}
                  color={theme.colors.dockActive}
                />
              }
            />
            <PillButton
              label="Galeri"
              variant="secondary"
              disabled={!canAddPhotos}
              onPress={() => void handleGalleryPress()}
              accessibilityLabel="Pilih foto dari galeri"
              icon={
                <MaterialIcons
                  name="photo-library"
                  size={16}
                  color={theme.colors.primary}
                />
              }
            />
          </View>

          {remainingQuota === 0 && isDriveConnected ? (
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.warningInk, marginTop: 10 },
              ]}
            >
              Kuota {MAX_ATTACHMENTS}/{MAX_ATTACHMENTS} foto sudah penuh. Hapus
              foto lama bila ingin menambahkan foto baru.
            </Text>
          ) : null}

          {/* Peringatan Validasi Sisi Klien */}
          {validationWarnings.length > 0 ? (
            <View
              accessibilityRole="alert"
              style={[
                styles.warningBox,
                {
                  backgroundColor: theme.colors.warningBg,
                  borderRadius: theme.radius.md,
                },
              ]}
            >
              <View style={styles.warningHeaderRow}>
                <Text
                  style={[
                    theme.typography.label,
                    { color: theme.colors.warningInk, flex: 1 },
                  ]}
                >
                  Beberapa foto tidak diproses:
                </Text>
                <Pressable
                  onPress={() => setValidationWarnings([])}
                  accessibilityRole="button"
                  accessibilityLabel="Tutup pesan peringatan validasi"
                  style={styles.iconButton}
                >
                  <MaterialIcons
                    name="close"
                    size={18}
                    color={theme.colors.warningInk}
                  />
                </Pressable>
              </View>
              {validationWarnings.map((warning, idx) => (
                <Text
                  key={`${warning}-${idx}`}
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.warningInk },
                  ]}
                >
                  • {warning}
                </Text>
              ))}
            </View>
          ) : null}

          {/* Antrean Unggah Aktif (Sequential XHR Progress) */}
          {uploadQueue.length > 0 ? (
            <View style={styles.queueSection}>
              <Text
                style={[
                  theme.typography.label,
                  { color: theme.colors.primary },
                ]}
              >
                Status Unggahan
              </Text>

              {uploadQueue.map((item) => {
                const statusLabel =
                  item.status === 'pending'
                    ? 'Menunggu...'
                    : item.status === 'uploading'
                      ? `Mengunggah ${item.progress}%`
                      : item.status === 'done'
                        ? 'Selesai'
                        : 'Gagal';

                const statusColor =
                  item.status === 'done'
                    ? theme.colors.successInk
                    : item.status === 'error'
                      ? theme.colors.dangerInk
                      : theme.colors.muted;

                const fillColor =
                  item.status === 'done'
                    ? theme.colors.successSolid
                    : item.status === 'error'
                      ? theme.colors.dangerSolid
                      : theme.colors.accent;

                return (
                  <View
                    key={item.id}
                    style={[
                      styles.queueItem,
                      {
                        backgroundColor: theme.colors.surfaceSubtle,
                        borderRadius: theme.radius.md,
                      },
                    ]}
                  >
                    <View style={styles.queueItemHeader}>
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.primary, flex: 1 },
                        ]}
                      >
                        {item.fileName}
                      </Text>
                      <Text
                        // Live region supaya progres terbaca screen reader.
                        accessibilityLiveRegion="polite"
                        style={[
                          theme.typography.caption,
                          { color: statusColor },
                        ]}
                      >
                        {statusLabel}
                      </Text>
                    </View>

                    <View
                      style={[
                        styles.progressTrack,
                        { backgroundColor: theme.colors.borderSubtle },
                      ]}
                    >
                      <View
                        style={[
                          styles.progressFill,
                          {
                            backgroundColor: fillColor,
                            width: `${item.progress}%`,
                          },
                        ]}
                      />
                    </View>

                    {item.errorMessage ? (
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: theme.colors.dangerInk },
                        ]}
                      >
                        {item.errorMessage}
                      </Text>
                    ) : null}

                    {item.status === 'done' || item.status === 'error' ? (
                      <Pressable
                        onPress={() => handleDismissQueueItem(item.id)}
                        accessibilityRole="button"
                        accessibilityLabel={`Tutup status unggah ${item.fileName}`}
                        style={styles.queueDismiss}
                      >
                        <Text
                          style={[
                            theme.typography.caption,
                            { color: theme.colors.secondary },
                          ]}
                        >
                          Tutup
                        </Text>
                      </Pressable>
                    ) : null}
                  </View>
                );
              })}
            </View>
          ) : null}

          {/* Grid Thumbnail Galeri Foto */}
          {sortedAttachments.length === 0 ? (
            <Text
              style={[
                theme.typography.body,
                { color: theme.colors.muted, marginTop: 14 },
              ]}
            >
              Belum ada foto dokumentasi pada logbook ini.
            </Text>
          ) : (
            <View style={styles.galleryGrid}>
              {sortedAttachments.map((attachment, index) => {
                const isDeletingThis = deletingAttachmentId === attachment.id;

                return (
                  <View key={attachment.id} style={styles.thumbnailCard}>
                    <Pressable
                      onPress={() => setSelectedIndex(index)}
                      accessibilityRole="button"
                      accessibilityLabel={`Buka foto dokumentasi ke-${index + 1}`}
                      style={({ pressed }) => [{ opacity: pressed ? 0.8 : 1 }]}
                    >
                      <Image
                        source={{ uri: attachment.url }}
                        style={[
                          styles.thumbnail,
                          { borderRadius: theme.radius.md },
                        ]}
                        resizeMode="cover"
                        onError={() => handleImageError(attachment.id)}
                      />
                    </Pressable>

                    <Pressable
                      disabled={isDeletingThis || isUploading}
                      onPress={() => handleDeleteAttachmentPress(attachment.id)}
                      accessibilityRole="button"
                      accessibilityLabel={`Hapus foto dokumentasi ke-${index + 1}`}
                      style={({ pressed }) => [
                        styles.thumbnailDelete,
                        {
                          backgroundColor: theme.colors.dangerBg,
                          borderRadius: theme.radius.pill,
                          opacity:
                            isDeletingThis || isUploading
                              ? 0.5
                              : pressed
                                ? 0.8
                                : 1,
                        },
                      ]}
                    >
                      {isDeletingThis ? (
                        <ActivityIndicator
                          size="small"
                          color={theme.colors.dangerInk}
                        />
                      ) : (
                        <MaterialIcons
                          name="delete-outline"
                          size={18}
                          color={theme.colors.dangerInk}
                        />
                      )}
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
        </BentoCard>

        {/* Tombol Aksi */}
        <View style={styles.actionsRow}>
          <PillButton
            label="Ubah Logbook"
            variant="dark"
            disabled={deleteLog.isPending || isUploading}
            onPress={handleEditPress}
            accessibilityLabel="Ubah logbook"
            style={styles.actionButton}
            icon={
              <MaterialIcons
                name="edit"
                size={16}
                color={theme.colors.dockActive}
              />
            }
          />
          <PillButton
            label={deleteLog.isPending ? 'Menghapus...' : 'Hapus'}
            variant="danger"
            loading={deleteLog.isPending}
            disabled={deleteLog.isPending || isUploading}
            onPress={handleDeletePress}
            accessibilityLabel="Hapus logbook"
          />
        </View>
      </ScrollView>

      {/* Lightbox Modal Layar Penuh */}
      <Modal
        visible={selectedAttachment !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedIndex(null)}
      >
        <SafeAreaView style={styles.modalBackdrop}>
          <View style={styles.modalHeader}>
            <View style={styles.modalCounterPill}>
              <Text style={styles.modalCounterText}>
                {selectedIndex !== null
                  ? `${selectedIndex + 1} / ${sortedAttachments.length}`
                  : ''}
              </Text>
            </View>

            <View style={styles.modalHeaderActions}>
              {selectedAttachment ? (
                <Pressable
                  disabled={deletingAttachmentId === selectedAttachment.id}
                  onPress={() =>
                    handleDeleteAttachmentPress(selectedAttachment.id)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Hapus foto yang sedang ditampilkan"
                  style={[
                    styles.modalIconButton,
                    {
                      opacity:
                        deletingAttachmentId === selectedAttachment.id
                          ? 0.5
                          : 1,
                    },
                  ]}
                >
                  <MaterialIcons
                    name="delete-outline"
                    size={22}
                    color={theme.colors.onSolid}
                  />
                </Pressable>
              ) : null}

              <Pressable
                onPress={() => setSelectedIndex(null)}
                accessibilityRole="button"
                accessibilityLabel="Tutup tampilan penuh foto"
                style={styles.modalIconButton}
              >
                <MaterialIcons name="close" size={22} color={theme.colors.onSolid} />
              </Pressable>
            </View>
          </View>

          <View style={styles.modalImageContainer}>
            {selectedAttachment ? (
              <Image
                source={{ uri: selectedAttachment.url }}
                style={styles.modalImage}
                resizeMode="contain"
                onError={() => handleImageError(selectedAttachment.id)}
              />
            ) : null}
          </View>

          {/* Strip thumbnail: navigasi langsung ke foto mana pun */}
          {sortedAttachments.length > 1 ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.modalStrip}
            >
              {sortedAttachments.map((attachment, index) => (
                <Pressable
                  key={attachment.id}
                  onPress={() => setSelectedIndex(index)}
                  accessibilityRole="button"
                  accessibilityLabel={`Tampilkan foto ke-${index + 1}`}
                  accessibilityState={{ selected: index === selectedIndex }}
                >
                  <Image
                    source={{ uri: attachment.url }}
                    style={[
                      styles.modalStripThumb,
                      index === selectedIndex && styles.modalStripThumbActive,
                    ]}
                    resizeMode="cover"
                    onError={() => handleImageError(attachment.id)}
                  />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  container: {
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 12,
    flexWrap: 'wrap',
  },
  quotaPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  galleryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bannerSlot: {
    marginTop: 12,
  },
  uploadActionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  warningBox: {
    padding: 12,
    marginTop: 14,
    gap: 4,
  },
  warningHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconButton: {
    padding: 4,
  },
  queueSection: {
    marginTop: 16,
    gap: 10,
  },
  queueItem: {
    padding: 12,
    gap: 8,
  },
  queueItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  progressTrack: {
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
  },
  queueDismiss: {
    alignSelf: 'flex-start',
    minHeight: 32,
    justifyContent: 'center',
  },
  galleryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 16,
  },
  thumbnailCard: {
    position: 'relative',
  },
  thumbnail: {
    width: 96,
    height: 96,
  },
  thumbnailDelete: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
  },
  // Lightbox selalu memakai latar hampir hitam di kedua tema, jadi warna
  // putih di bawah ini memang konstan dan bukan sisa warna yang belum ditoken.
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  modalCounterPill: {
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
  },
  modalCounterText: {
    color: '#FFFFFF',
    fontSize: 12,
  },
  modalHeaderActions: {
    flexDirection: 'row',
    gap: 6,
  },
  modalIconButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalImage: {
    width: '100%',
    height: '100%',
  },
  modalStrip: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  modalStripThumb: {
    width: 56,
    height: 56,
    borderRadius: 12,
    opacity: 0.55,
  },
  modalStripThumbActive: {
    opacity: 1,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
});
