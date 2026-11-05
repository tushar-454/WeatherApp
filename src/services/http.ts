export class ApiError extends Error {
  readonly retryable: boolean;
  constructor(message: string, retryable = false) { super(message); this.name = 'ApiError'; this.retryable = retryable; }
}
export function abortError() { const error = new Error('Request cancelled'); error.name = 'AbortError'; return error; }
export const isAbort = (error: unknown) => error instanceof Error && error.name === 'AbortError';
function delay(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (signal?.aborted) { reject(abortError()); return; }
    const cancel = () => { clearTimeout(timer); reject(abortError()); };
    const timer = setTimeout(() => { signal?.removeEventListener('abort', cancel); resolve(); }, ms);
    signal?.addEventListener('abort', cancel, { once: true });
  });
}
export async function fetchJson(url: string, signal?: AbortSignal, fetcher: typeof fetch = fetch, timeoutMs = 12000): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    if (signal?.aborted) throw abortError();
    const controller = new AbortController();
    const cancel = () => controller.abort();
    signal?.addEventListener('abort', cancel, { once: true });
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; controller.abort(); }, timeoutMs);
    try {
      const response = await fetcher(url, { signal: controller.signal });
      if (!response.ok) throw new ApiError('The weather service is temporarily unavailable. Please try again.', response.status >= 500 || response.status === 429);
      try { return await response.json(); } catch (error) { if (controller.signal.aborted) throw error; throw new ApiError('The weather service returned an unreadable response. Please try again.'); }
    } catch (error) {
      if (signal?.aborted) throw abortError();
      const failure = timedOut ? new ApiError('The request timed out. Please try again.', true) : error instanceof ApiError ? error : new ApiError('Unable to connect. Check your internet connection and try again.', true);
      if (!failure.retryable || attempt >= 1) throw failure;
    } finally { clearTimeout(timer); signal?.removeEventListener('abort', cancel); }
    await delay(600, signal);
  }
}
