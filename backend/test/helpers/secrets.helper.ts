/** Matches a password_hash key or a bcrypt hash anywhere in a response. */
const SECRET = /password_?hash|\$2[aby]\$\d{2}\$/i;

/** NFR-1: fails the test if a response body or text carries a password hash. */
export function expectNoPasswordHash(res: { text?: string; body?: unknown }): void {
  const text = res.text ?? JSON.stringify(res.body ?? '');
  expect(text).not.toMatch(SECRET);
}
