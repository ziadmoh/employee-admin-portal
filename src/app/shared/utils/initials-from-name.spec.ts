import { initialsFromName } from './initials-from-name';

describe('initialsFromName', () => {
  it('uses the first letters of the first and last words', () => {
    expect(initialsFromName('Ahmed Mohamed')).toBe('AM');
    expect(initialsFromName('Thomas Hardy')).toBe('TH');
    expect(initialsFromName('Sara Ali Hassan')).toBe('SH');
  });

  it('takes up to two characters from a single-word name', () => {
    expect(initialsFromName('Madonna')).toBe('MA');
    expect(initialsFromName('A')).toBe('A');
  });

  it('trims whitespace and ignores empty segments', () => {
    expect(initialsFromName('  Fran   Wilson  ')).toBe('FW');
    expect(initialsFromName('   ')).toBe('');
    expect(initialsFromName('')).toBe('');
  });
});
