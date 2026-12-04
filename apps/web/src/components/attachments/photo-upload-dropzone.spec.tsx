import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as attachmentsApi from '../../api/attachments.js';
import { TestWrapper } from '../../test/test-utils.js';
import { PhotoUploadDropzone } from './photo-upload-dropzone.js';

describe('PhotoUploadDropzone Component', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('menolak file jika format MIME bukan JPG, PNG, atau WebP', async () => {
    render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={0}
          driveStatus="CONNECTED"
        />
      </TestWrapper>,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeInTheDocument();

    const pdfFile = new File(['dummy-content'], 'document.pdf', {
      type: 'application/pdf',
    });

    fireEvent.change(input, { target: { files: [pdfFile] } });

    await waitFor(() => {
      expect(
        screen.getByText(/Format file "document.pdf" tidak didukung/i),
      ).toBeInTheDocument();
    });
  });

  it('menolak file jika ukuran melebihi batas 10 MB', async () => {
    render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={0}
          driveStatus="CONNECTED"
        />
      </TestWrapper>,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    // Buat file fiktif 11 MB
    const hugeFile = new File([''], 'huge-photo.jpg', { type: 'image/jpeg' });
    Object.defineProperty(hugeFile, 'size', { value: 11 * 1024 * 1024 });

    fireEvent.change(input, { target: { files: [hugeFile] } });

    await waitFor(() => {
      expect(
        screen.getByText(/Ukuran file "huge-photo.jpg" melebihi batas 10 MB/i),
      ).toBeInTheDocument();
    });
  });

  it('menolak jika jumlah file melebihi sisa kuota (maksimal 5)', async () => {
    render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={4} // sisa kuota 1
          driveStatus="CONNECTED"
        />
      </TestWrapper>,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    const file1 = new File(['img1'], 'photo1.jpg', { type: 'image/jpeg' });
    const file2 = new File(['img2'], 'photo2.jpg', { type: 'image/jpeg' });

    fireEvent.change(input, { target: { files: [file1, file2] } });

    await waitFor(() => {
      expect(
        screen.getByText(/Maksimal 5 foto per logbook.*hanya dapat menambahkan 1 foto lagi/i),
      ).toBeInTheDocument();
    });
  });

  it('menonaktifkan dropzone dan menampilkan pesan saat kuota 5 sudah tercapai', () => {
    render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={5}
          driveStatus="CONNECTED"
        />
      </TestWrapper>,
    );

    expect(screen.getByText('Batas Maksimal 5 Foto Tercapai')).toBeInTheDocument();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeDisabled();
  });

  it('menonaktifkan dropzone saat status Drive belum siap', () => {
    render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={0}
          driveStatus="NOT_CONNECTED"
        />
      </TestWrapper>,
    );

    expect(screen.getByText('Akses Google Drive Diperlukan')).toBeInTheDocument();
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(input).toBeDisabled();
  });

  it('tidak membocorkan Object URL saat validasi multi-file gagal dan tidak merevoke preview selama progres XHR berjalan', async () => {
    const createObjectURLSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:preview-1');
    const revokeObjectURLSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    const uploadSpy = vi
      .spyOn(attachmentsApi, 'uploadAttachmentXHR')
      .mockImplementation(async (_logId, _file, onProgress) => {
        onProgress(50);
        return {
          id: 'att-new-1',
          fileName: 'valid.jpg',
          mimeType: 'image/jpeg',
          sizeBytes: 1200,
          width: 800,
          height: 600,
          position: 0,
          url: 'https://example.com/valid.jpg',
          urlExpiresAt: '2026-12-05T12:00:00.000Z',
        };
      });

    const { unmount } = render(
      <TestWrapper>
        <PhotoUploadDropzone
          logId="log-test-1"
          currentAttachmentCount={0}
          driveStatus="CONNECTED"
        />
      </TestWrapper>,
    );

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;

    // 1. Multi-file gagal di file ke-2 -> tidak boleh membuat Object URL sama sekali
    const validFile = new File(['ok'], 'valid.jpg', { type: 'image/jpeg' });
    const badFile = new File(['bad'], 'bad.pdf', { type: 'application/pdf' });
    fireEvent.change(input, { target: { files: [validFile, badFile] } });

    expect(createObjectURLSpy).not.toHaveBeenCalled();

    // 2. Unggah file valid -> progress berjalan 50% -> 100%, preview TIDAK di-revoke selama masih tampil
    fireEvent.change(input, { target: { files: [validFile] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Proses Unggahan (1/1 Selesai)')).toBeInTheDocument();
      expect(screen.getByRole('progressbar', { name: /Progres unggah valid\.jpg/i })).toHaveValue(100);
    });

    expect(revokeObjectURLSpy).not.toHaveBeenCalled();

    // 3. Saat unmount -> Object URL dibersihkan untuk mencegah memory leak
    unmount();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:preview-1');
  });
});

