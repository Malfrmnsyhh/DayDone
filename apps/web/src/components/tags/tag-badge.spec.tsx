import { TAG_COLORS } from '@daydone/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TestWrapper } from '../../test/test-utils.js';
import {
  TAG_COLOR_CLASSES,
  TAG_COLOR_LABELS,
  TAG_DOT_CLASSES,
  TagBadge,
} from './tag-badge.js';

const tag = (color: (typeof TAG_COLORS)[number]) => ({
  id: `t-${color}`,
  name: `Tag ${color}`,
  color,
});

describe('TagBadge', () => {
  it('memetakan kelima TAG_COLORS ke token semantik bento & status yang benar', () => {
    expect(TAG_COLOR_CLASSES).toEqual({
      periwinkle:
        'border border-bento-periwinkle-border bg-bento-periwinkle text-bento-periwinkle-ink',
      amber:
        'border border-bento-amber-border bg-bento-amber text-bento-amber-ink',
      sky: 'border border-bento-sky-border bg-bento-sky text-bento-sky-ink',
      lilac:
        'border border-bento-lilac-border bg-bento-lilac text-bento-lilac-ink',
      emerald: 'border border-success-border bg-success-bg text-success-ink',
    });
    expect(Object.keys(TAG_COLOR_CLASSES).sort()).toEqual([...TAG_COLORS].sort());
    expect(Object.keys(TAG_DOT_CLASSES).sort()).toEqual([...TAG_COLORS].sort());
    expect(Object.keys(TAG_COLOR_LABELS).sort()).toEqual([...TAG_COLORS].sort());
  });

  it('tidak memakai warna hardcoded legacy (hanya token semantik)', () => {
    const all = [
      ...Object.values(TAG_COLOR_CLASSES),
      ...Object.values(TAG_DOT_CLASSES),
    ].join(' ');
    expect(all).not.toMatch(/\b(?:slate|gray|zinc|neutral|indigo|amber|sky|emerald)-\d{2,3}\b/);
    expect(all).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it.each([...TAG_COLORS])('merender badge warna %s dengan class tokennya', (color) => {
    render(<TagBadge tag={tag(color)} />);

    const badge = screen.getByTestId('tag-badge');
    expect(badge).toHaveTextContent(`Tag ${color}`);
    for (const cls of TAG_COLOR_CLASSES[color].split(' ')) {
      expect(badge).toHaveClass(cls);
    }
  });

  it('tanpa `to` dirender sebagai <span> non-interaktif (aman di dalam kartu tautan)', () => {
    render(<TagBadge tag={tag('amber')} />);

    const badge = screen.getByTestId('tag-badge');
    expect(badge.tagName).toBe('SPAN');
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('dengan `to` dirender sebagai tautan beraksesibilitas jelas', () => {
    render(
      <TestWrapper>
        <TagBadge tag={tag('sky')} to="/tags/t-sky" />
      </TestWrapper>,
    );

    const link = screen.getByRole('link', { name: 'Buka koleksi tag Tag sky' });
    expect(link).toHaveAttribute('href', '/tags/t-sky');
  });

  it('ukuran md lebih besar dari sm dan nama panjang dipotong (truncate)', () => {
    const { rerender } = render(<TagBadge tag={tag('lilac')} size="sm" />);
    expect(screen.getByTestId('tag-badge')).toHaveClass('text-[11px]');

    rerender(<TagBadge tag={tag('lilac')} size="md" />);
    expect(screen.getByTestId('tag-badge')).toHaveClass('text-xs');
    expect(screen.getByText('Tag lilac')).toHaveClass('truncate');
  });

  it('warna tidak dikenal (data lama) jatuh ke periwinkle tanpa crash', () => {
    render(
      <TagBadge tag={{ id: 'x', name: 'Aneh', color: 'merah' as never }} />,
    );
    expect(screen.getByTestId('tag-badge')).toHaveClass('bg-bento-periwinkle');
  });
});
