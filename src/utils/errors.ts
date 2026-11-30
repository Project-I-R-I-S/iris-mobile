import axios from 'axios';

/** True when `error` is an HTTP 404 from the API (as opposed to a network/5xx failure). */
export function isNotFoundError(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

/** The request never got an HTTP response: offline, DNS, server down, timeout. */
export function isNetworkError(error: unknown): boolean {
  return axios.isAxiosError(error) && !error.response;
}

/**
 * A human-readable message for an API failure: the server's own message when it
 * sent one, otherwise a sensible fallback. Field errors are joined so form
 * validation problems are visible instead of a generic "failed".
 */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Try again.'): string {
  if (!axios.isAxiosError(error)) return fallback;
  if (!error.response) return "Can't reach the server. Check your connection and try again.";
  const data = error.response.data as
    | { message?: string; fieldErrors?: Array<{ field: string; message: string }> | null }
    | undefined;
  if (data?.fieldErrors?.length) {
    return data.fieldErrors.map((f) => `${f.field}: ${f.message}`).join('\n');
  }
  if (error.response.status === 429) return 'Too many attempts. Wait a minute and try again.';
  return data?.message || fallback;
}
