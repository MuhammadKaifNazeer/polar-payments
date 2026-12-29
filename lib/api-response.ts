/** Reads the `error` string from a JSON response body, if present. */
export function getApiErrorMessage(data: unknown): string | null {
  if (
    typeof data === "object" &&
    data !== null &&
    "error" in data &&
    typeof data.error === "string"
  ) {
    return data.error
  }
  return null
}

/** Whether a response from `POST /api/polar/sync` reports an active plan. */
export function isActiveSyncResponse(data: unknown): boolean {
  return (
    typeof data === "object" &&
    data !== null &&
    "active" in data &&
    data.active === true
  )
}
