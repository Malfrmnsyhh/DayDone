import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LoadingScreen } from '../loading-screen.js';
import { BrandMark } from './brand-mark.js';

describe('BrandMark Component', () => {
  it('secara default bersifat dekoratif (aria-hidden), merender gambar logo Android tanpa teks DD', () => {
    render(<BrandMark />);

    const mark = screen.getByTestId('brand-mark');
    expect(mark).toHaveAttribute('data-slot', 'brand-mark');
    expect(mark).toHaveAttribute('aria-hidden', 'true');
    expect(mark).toHaveClass('bg-brand-tile-bg', 'border-brand-tile-border');
    expect(screen.queryByText('DD')).not.toBeInTheDocument();

    const img = mark.querySelector('img');
    expect(img).not.toBeNull();
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden', 'true');
    expect(img?.getAttribute('src')).toBeTruthy();
  });

  it('mengekspose img aksesibel saat standalone (decorative=false)', () => {
    render(<BrandMark size="xl" decorative={false} label="Logo DayDone" />);

    const mark = screen.getByTestId('brand-mark');
    expect(mark).not.toHaveAttribute('aria-hidden');
    expect(mark).toHaveClass('h-12', 'w-12');

    const img = screen.getByRole('img', { name: 'Logo DayDone' });
    expect(img).toBeInTheDocument();
    expect(img).not.toHaveAttribute('aria-hidden');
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
  it('menampilkan logo DayDone standalone dengan label aksesibel dan status loading', () => {
    render(<LoadingScreen message="Memuat data..." />);

    expect(screen.getByRole('img', { name: 'Logo DayDone' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Memuat data...');
    expect(screen.queryByText('DD')).not.toBeInTheDocument();
  });
});
