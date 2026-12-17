// Helpers for the ?next= parameter on the sign-in and register pages.

/** True if the text has a space, tab, line break or other control character. */
function hasSpaceOrControlCharacter(text: string): boolean {
  for (const char of text) {
    const code = char.charCodeAt(0)
    const isControl = code < 32 || code === 127
    const isSpace = char.trim() === ''
    if (isControl || isSpace) {
      return true
    }
  }
  return false
}

/** The sign-in page URL that brings the user back to `currentPath` afterwards. */
export function loginPathFor(currentPath: string): string {
  return `/login?next=${encodeURIComponent(currentPath)}`
}

/**
 * Returns `next` only if it is a path inside this app, otherwise "/".
 *
 * Security: without this check, a link like /login?next=https://evil.example
 * would send users to another site after they sign in (an "open redirect").
 * "//evil.example" and "/\evil.example" also count as other sites, because
 * browsers read them as "https://evil.example".
 */
export function safeNextPath(next: string | null): string {
  if (!next) {
    return '/'
  }
  if (!next.startsWith('/')) {
    return '/'
  }
  // Browsers drop tabs and line breaks from URLs, so "/\t/evil.example"
  // would become "//evil.example". Refuse any whitespace or control character.
  if (hasSpaceOrControlCharacter(next)) {
    return '/'
  }
  const secondChar = next.charAt(1)
  if (secondChar === '/' || secondChar === '\\') {
    return '/'
  }
  return next
}
