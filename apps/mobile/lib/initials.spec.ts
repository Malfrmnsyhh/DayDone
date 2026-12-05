import { describe, expect, it } from 'vitest';
import { getFirstName, getInitials } from './initials';

describe('getInitials', () => {
  it('mengambil dua inisial pertama dari nama lengkap', () => {
    expect(getInitials('Muhammad Akmal Firmansyah')).toBe('MA');
  });

  it('menangani nama satu kata', () => {
    expect(getInitials('Akmal')).toBe('A');
  });

  it('mengabaikan spasi berlebih', () => {
    expect(getInitials('  Akmal   Firmansyah  ')).toBe('AF');
  });

  it('memakai tanda tanya bila nama kosong atau tidak ada', () => {
    expect(getInitials('')).toBe('?');
    expect(getInitials('   ')).toBe('?');
    expect(getInitials(null)).toBe('?');
    expect(getInitials(undefined)).toBe('?');
  });

  it('selalu huruf kapital', () => {
    expect(getInitials('akmal firmansyah')).toBe('AF');
  });
});

describe('getFirstName', () => {
  it('mengambil kata pertama dari nama', () => {
    expect(getFirstName('Muhammad Akmal Firmansyah')).toBe('Muhammad');
  });

  it('memakai fallback bila nama kosong', () => {
    expect(getFirstName('')).toBe('Mahasiswa');
    expect(getFirstName(null)).toBe('Mahasiswa');
    expect(getFirstName(undefined, 'Teman')).toBe('Teman');
  });
});
