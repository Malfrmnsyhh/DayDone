import { MAX_TAGS_PER_LOG, type TagItem } from '@daydone/shared';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { TagPicker, type TagPickerProps } from './tag-picker.js';
import { computeTagSelection, sameIds } from './tag-picker-logic.js';

function makeTag(id: string, name: string, keywords: string[] = []): TagItem {
  return {
    id,
    name,
    slug: name.toLowerCase().replace(/\s+/g, '-'),
    color: 'amber',
    keywords,
    logCount: 0,
    createdAt: '2026-11-02T08:00:00.000Z',
    updatedAt: '2026-11-02T08:00:00.000Z',
  };
}

const FIX = makeTag('fix', 'Fix Bug', ['fix', 'bug']);
const MEET = makeTag('meet', 'Meeting', ['rapat']);
const DOCS = makeTag('docs', 'Docs', ['dokumentasi']);

/** Host terkontrol: meniru form yang memegang `tagIds` dan deskripsi. */
function Host(
  props: Partial<TagPickerProps> & {
    tags?: TagItem[];
    initialValue?: string[];
    initialDescription?: string;
    onValue?: (ids: string[]) => void;
  },
) {
  const [value, setValue] = useState<string[]>(props.initialValue ?? []);
  const [description, setDescription] = useState(props.initialDescription ?? '');
  return (
    <div>
      <textarea
        aria-label="deskripsi"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <TagPicker
        tags={props.tags ?? [FIX, MEET, DOCS]}
        value={value}
        mode={props.mode ?? 'auto'}
        description={description}
        initialManualIds={props.initialManualIds}
        onChange={(ids) => {
          setValue(ids);
          props.onValue?.(ids);
        }}
      />
    </div>
  );
}

const type = (text: string) =>
  fireEvent.change(screen.getByLabelText('deskripsi'), { target: { value: text } });
const chip = (name: string) => screen.getByRole('button', { name: new RegExp(name) });

describe('computeTagSelection (murni)', () => {
  it('manual dipertahankan, auto ditambahkan kecuali dismissed, unik, dibatasi max', () => {
    expect(
      computeTagSelection({
        manualIds: ['a'],
        dismissedIds: new Set(['c']),
        autoIds: ['b', 'c', 'a'],
      }),
    ).toEqual(['a', 'b']);
    expect(
      computeTagSelection({
        manualIds: [],
        dismissedIds: new Set(),
        autoIds: ['1', '2', '3', '4', '5', '6', '7'],
      }),
    ).toHaveLength(MAX_TAGS_PER_LOG);
    expect(
      computeTagSelection({ manualIds: ['x', 'y', 'z'], dismissedIds: new Set(), autoIds: [], max: 2 }),
    ).toEqual(['x', 'y']);
  });

  it('sameIds membandingkan isi dan urutan', () => {
    expect(sameIds(['a', 'b'], ['a', 'b'])).toBe(true);
    expect(sameIds(['a', 'b'], ['b', 'a'])).toBe(false);
    expect(sameIds([], ['a'])).toBe(false);
  });
});

describe('TagPicker mode auto (buat)', () => {
  it('mencentang tag otomatis dari kata kunci dan #slug saat mengetik (real-time)', () => {
    const onValue = vi.fn();
    render(<Host onValue={onValue} />);

    type('Rapat pagi lalu');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
    expect(chip('Meeting')).toHaveTextContent('otomatis');

    type('Rapat pagi lalu fix login #docs');
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('3/5 tag dipilih')).toBeInTheDocument();
  });

  it('batas kata: "prefix" tidak mencentang Fix Bug', () => {
    render(<Host />);
    type('Menambah prefix route');
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
  });

  it('dismissedIds: uncheck tag otomatis tidak tercentang lagi saat terus mengetik', () => {
    render(<Host />);

    type('Rapat pagi');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(chip('Meeting')); // user melepas
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');

    type('Rapat pagi lalu rapat lagi dan rapat terus');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');
  });

  it('klik manual pada tag dismissed memilihnya lagi dan tidak tertimpa saat mengetik', () => {
    render(<Host />);
    type('Rapat pagi');
    fireEvent.click(chip('Meeting')); // dismiss
    fireEvent.click(chip('Meeting')); // pilih manual lagi

    type('teks tanpa kata kunci apa pun');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Meeting')).not.toHaveTextContent('otomatis');
  });

  it('tag manual tidak dilepas oleh auto-tag ketika deskripsi tidak cocok', () => {
    render(<Host />);
    fireEvent.click(chip('Docs'));
    type('Rapat pagi');
    type('kosong');
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');
  });

  it('"Deteksi Ulang" mengosongkan dismissedIds sehingga auto-tag berlaku lagi', () => {
    render(<Host />);
    type('Rapat pagi');
    fireEvent.click(chip('Meeting')); // dismiss
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: /Deteksi Ulang/ }));
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true');
  });

  it('initialManualIds (mis. dari ?tagId=) terpilih sejak awal', () => {
    const onValue = vi.fn();
    render(<Host initialManualIds={['docs']} onValue={onValue} />);
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true');
    expect(onValue).toHaveBeenCalledWith(['docs']);
  });
});

describe('TagPicker mode manual (edit)', () => {
  it('tag awal dimuat apa adanya dan TIDAK ditimpa auto-tag saat form dibuka', () => {
    const onValue = vi.fn();
    render(
      <Host
        mode="manual"
        initialValue={['docs']}
        initialDescription="Rapat standup dan fix bug"
        onValue={onValue}
      />,
    );

    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'false');
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
    expect(onValue).not.toHaveBeenCalled();
  });

  it('mengetik tidak mengubah pilihan di mode manual', () => {
    const onValue = vi.fn();
    render(<Host mode="manual" initialValue={[]} onValue={onValue} />);

    type('Rapat pagi lalu fix bug');

    expect(onValue).not.toHaveBeenCalled();
    expect(screen.getByText('0/5 tag dipilih')).toBeInTheDocument();
  });

  it('"Deteksi Otomatis" mengganti pilihan dengan hasil matchAutoTags secara sadar', () => {
    render(
      <Host
        mode="manual"
        initialValue={['docs']}
        initialDescription="Rapat standup dan fix bug"
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Deteksi Otomatis/ }));

    expect(chip('Meeting')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');
    expect(chip('Docs')).toHaveAttribute('aria-pressed', 'false');
  });

  it('klik chip menambah dan melepas tag secara manual', () => {
    render(<Host mode="manual" initialValue={[]} />);

    fireEvent.click(chip('Fix Bug'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(chip('Fix Bug'));
    expect(chip('Fix Bug')).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('TagPicker batas maksimal 5 tag', () => {
  const MANY = Array.from({ length: 7 }, (_, i) => makeTag(`t${i}`, `Topik ${i}`, [`kata${i}`]));

  it('pada 5/5 chip lain nonaktif + keterangan; tag terpilih tetap bisa dilepas', () => {
    const onValue = vi.fn();
    render(
      <Host
        mode="manual"
        tags={MANY}
        initialValue={['t0', 't1', 't2', 't3', 't4']}
        onValue={onValue}
      />,
    );

    expect(screen.getByText('5/5 tag dipilih')).toBeInTheDocument();
    expect(screen.getByText(/Maksimal 5 tag/)).toBeInTheDocument();
    expect(chip('Topik 5')).toHaveAttribute('aria-disabled', 'true');
    expect(chip('Topik 6')).toHaveAttribute('aria-disabled', 'true');
    expect(chip('Topik 0')).not.toHaveAttribute('aria-disabled');

    fireEvent.click(chip('Topik 5')); // diabaikan
    expect(onValue).not.toHaveBeenCalled();

    fireEvent.click(chip('Topik 0')); // lepas -> slot kosong
    expect(onValue).toHaveBeenCalledWith(['t1', 't2', 't3', 't4']);
    expect(chip('Topik 5')).not.toHaveAttribute('aria-disabled');
  });

  it('mode auto: deskripsi yang cocok dengan 7 tag hanya memilih 5', () => {
    render(<Host tags={MANY} />);
    type(MANY.map((_, i) => `kata${i}`).join(' '));

    expect(screen.getByText('5/5 tag dipilih')).toBeInTheDocument();
    expect(chip('Topik 6')).toHaveAttribute('aria-disabled', 'true');
  });

  it('tanpa tag milik user: tampil petunjuk membuat tag', () => {
    render(<Host tags={[]} />);
    expect(screen.getByText(/Belum ada tag/)).toBeInTheDocument();
    expect(screen.queryByRole('group')).not.toBeInTheDocument();
  });
});