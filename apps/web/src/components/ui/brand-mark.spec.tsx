import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingScreen } from '../loading-screen.js';
import { BrandMark, DAYDONE_MONOGRAM_PATH } from './brand-mark.js';

describe('BrandMark Component', () => {
  it('secara default bersifat dekoratif (aria-hidden) dan memakai path vektor kanonis tanpa elemen teks', () => {
    render(<BrandMark />);

    const mark = screen.getByTestId('brand-mark');
    expect(mark).toHaveAttribute('data-slot', 'brand-mark');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).not.toHaveAttribute('role');
    expect(mark).not.toHaveAttribute('aria-label');
    expect(mark).toHaveClass('bg-logo-bg', 'border-logo-border', 'text-logo-ink');

    const svg = mark.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(mark.querySelector('text')).toBeNull();

    const path = mark.querySelector('path');
    expect(path).toHaveAttribute('d', DAYDONE_MONOGRAM_PATH);
    expect(path).toHaveAttribute('fill', 'currentColor');
  });

  it('mengekspose role="img" dan aria-label saat standalone (decorative=false)', () => {
    render(<BrandMark size="xl" decorative={false} label="Logo DayDone" />);

    const img = screen.getByRole('img', { name: 'Logo DayDone' });
    expect(img).toBeInTheDocument();
    expect(img).not.toHaveAttribute('aria-hidden');
    expect(img).toHaveClass('h-12', 'w-12');
    expect(img.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('mendukung skala ukuran sm, md, lg, dan xl', () => {
    const { rerender } = render(<BrandMark size="sm" />);
    expect(screen.getByTestId('brand-mark')).toHaveClass('h-9', 'w-9');

    rerender(<BrandMark size="md" />);
    expect(screen.getByTestId('brand-mark')).toHaveClass('h-10', 'w-10');

    rerender(<BrandMark size="lg" />);
    expect(screen.getByTestId('brand-mark')).toHaveClass('h-11', 'w-11');

    rerender(<BrandMark size="xl" />);
    expect(screen.getByTestId('brand-mark')).toHaveClass('h-12', 'w-12');
  });
});

describe('LoadingScreen BrandMark integration', () => {
  it('menampilkan BrandMark standalone dengan label aksesibel dan status loading', () => {
    render(<LoadingScreen message="Memuat data..." />);

    expect(screen.getByRole('img', { name: 'Logo DayDone' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Memuat data...');
    expect(screen.queryByText('DD')).not.toBeInTheDocument();
  });
});
