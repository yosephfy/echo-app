const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
if (!configuredUrl && !__DEV__) {
  throw new Error("EXPO_PUBLIC_API_URL is required for release builds");
}
export const BASE_URL = (configuredUrl || "http://localhost:3000").replace(/\/$/, "");
if (!/^https?:\/\//.test(BASE_URL)) {
  throw new Error("EXPO_PUBLIC_API_URL must be an HTTP(S) URL");
}

export class ApiError extends Error {
  status: number;
  code?: string;
  retryAfterSeconds?: number;
  nextPostAt?: string;
  constructor(status: number, message: string, extra: Partial<ApiError> = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extra);
  }
  get offline() {
    return this.status === 0;
  }
}

// The app counts itself offline when a request can't reach the server, and online again
// on the next answer. Screens read it to show what's saved and to say what needs a connection.
let offlineNow = false;
const offlineListeners = new Set<() => void>();
let probe: ReturnType<typeof setInterval> | null = null;
export function setOffline(v: boolean) {
  if (offlineNow === v) return;
  offlineNow = v;
  offlineListeners.forEach((l) => l());
  if (v && !probe) probe = setInterval(() => { fetch(`${BASE_URL}/`).then(() => setOffline(false), () => undefined); }, 10_000);
  if (!v && probe) { clearInterval(probe); probe = null; }
}
export const isOffline = () => offlineNow;
export function subscribeOffline(l: () => void) { offlineListeners.add(l); return () => { offlineListeners.delete(l); }; }

let token: string | null = null;
let onUnauthorized: (() => void) | null = null;
export const setApiToken = (t: string | null) => { token = t; };
export const getApiToken = () => token;
export const setUnauthorizedHandler = (fn: (() => void) | null) => { onUnauthorized = fn; };

type Options = { body?: unknown; params?: Record<string, string | number | undefined> };

async function request<T>(method: string, path: string, { body, params }: Options = {}): Promise<T> {
  let url = `${BASE_URL}${path}`;
  if (params) {
    const q = Object.entries(params)
      .filter(([, v]) => v !== undefined && v !== "")
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
      .join("&");
    if (q) url += `?${q}`;
  }
  let res: Response;
  try {
    res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    setOffline(true);
    throw new ApiError(0, "You're offline. Connect to the internet and try again.", { code: "OFFLINE" });
  }
  setOffline(false);
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    if (res.status === 401 && token && data?.code !== "WRONG_PASSWORD" && !path.startsWith("/auth/login")) {
      onUnauthorized?.();
    }
    const message = Array.isArray(data?.message) ? data.message[0] : data?.message || res.statusText;
    throw new ApiError(res.status, message, {
      code: data?.code, retryAfterSeconds: data?.retryAfterSeconds, nextPostAt: data?.nextPostAt,
    });
  }
  return data as T;
}

export const api = {
  get: <T>(path: string, params?: Options["params"]) => request<T>("GET", path, { params }),
  post: <T>(path: string, body?: unknown) => request<T>("POST", path, { body }),
  patch: <T>(path: string, body?: unknown) => request<T>("PATCH", path, { body }),
  del: <T>(path: string, body?: unknown) => request<T>("DELETE", path, { body }),
};

export function errorText(e: unknown, fallback = "Something went wrong. Try again."): string {
  return e instanceof ApiError ? e.message : fallback;
}
