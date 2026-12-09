import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it('accepts a relative in-app path with query', () => {
    expect(safeReturnUrl('/employees/3?search=a')).toBe('/employees/3?search=a');
  });

  it('rejects protocol-relative and backslash paths', () => {
    expect(safeReturnUrl('//evil.com')).toBeNull();
    expect(safeReturnUrl('/\\evil.com')).toBeNull();
  });

  it('rejects absolute URLs and schemes', () => {
    expect(safeReturnUrl('https://evil.com')).toBeNull();
    expect(safeReturnUrl('javascript:alert(1)')).toBeNull();
  });

  it('rejects leading whitespace', () => {
    expect(safeReturnUrl(' /x')).toBeNull();
  });

  it('rejects encoded protocol-relative paths after decoding', () => {
    expect(safeReturnUrl('%2F%2Fevil.com')).toBeNull();
  });

  it('rejects the sign-in route', () => {
    expect(safeReturnUrl('/sign-in')).toBeNull();
    expect(safeReturnUrl('/sign-in?reason=auth')).toBeNull();
  });

  it('rejects empty strings and non-strings', () => {
    expect(safeReturnUrl('')).toBeNull();
    expect(safeReturnUrl(null)).toBeNull();
    expect(safeReturnUrl(undefined)).toBeNull();
    expect(safeReturnUrl(12)).toBeNull();
  });

  it('rejects values longer than 2000 characters', () => {
    expect(safeReturnUrl(`/${'a'.repeat(2000)}`)).toBeNull();
  });

  it('rejects paths that contain a backslash anywhere', () => {
    expect(safeReturnUrl('/employees\\x')).toBeNull();
  });
});
