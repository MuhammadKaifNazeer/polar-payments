export const DEFAULT_AUTH_REDIRECT = "/dashboard"

// Only same-origin absolute paths are allowed. Reject protocol-relative paths
// (`//host`), backslashes (browsers normalize `/\host` to `//host`), and any
// whitespace or control characters.
const SAFE_REDIRECT_PATTERN = /^\/(?!\/)[^\s\\]*$/

/** Returns `value` when it is a safe relative path, otherwise `fallback`. */
export function resolveSafeRedirectPath(
  value: unknown,
  fallback: string = DEFAULT_AUTH_REDIRECT,
): string {
  return typeof value === "string" && SAFE_REDIRECT_PATTERN.test(value)
    ? value
    : fallback
}
