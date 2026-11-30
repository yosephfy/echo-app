// src/api/client.ts
import * as SecureStore from "expo-secure-store";
import { deduped } from "./dedupe";

const configuredUrl = process.env.EXPO_PUBLIC_API_URL;
if (!configuredUrl && !__DEV__) {
  throw new Error("EXPO_PUBLIC_API_URL is required for release builds");
}
export const BASE_URL = (configuredUrl || "http://localhost:3000").replace(/\/$/, "");
if (!/^https?:\/\//.test(BASE_URL)) {
  throw new Error("EXPO_PUBLIC_API_URL must be an HTTP(S) URL");
}

interface ClientOptions {
  headers?: Record<string, string>;
  body?: any;
  params?: Record<string, string | number>;
}

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(fn: (() => void) | null) {
  onUnauthorized = fn;
}

async function getToken(): Promise<string | null> {
  return SecureStore.getItemAsync("jwt");
}

function buildUrl(path: string, params?: Record<string, string | number>) {
  let url = `${BASE_URL}${path}`;
  if (params) {
    const query = new URLSearchParams(
      Object.entries(params).map(([k, v]) => [k, String(v)])
    ).toString();
    url += `?${query}`;
  }
  return url;
}

async function request<T>(
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  options: ClientOptions = {}
): Promise<T> {
  const token = await getToken();
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };

  const init: RequestInit = { method, headers };
  if (options.body != null) init.body = JSON.stringify(options.body);

  const res = await fetch(buildUrl(path, options.params), init);

  // Handle unauthorized globally
  if (res.status === 401) {
    // Let the app clear auth state & navigate away from protected screens
    onUnauthorized?.();
  }

  const text = await res.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const err = data?.message || res.statusText;
    throw new Error(err);
  }

  return data as T;
}

export const api = {
  get: <T>(path: string, params?: ClientOptions["params"]) =>
    deduped(`${path}?${JSON.stringify(params || {})}`, () =>
      request<T>("GET", path, { params })
    ),
  post: <T>(path: string, body?: ClientOptions["body"]) =>
    request<T>("POST", path, { body }),
  patch: <T>(path: string, body?: ClientOptions["body"]) =>
    request<T>("PATCH", path, { body }),
  del: <T>(path: string, params?: ClientOptions["params"]) =>
    request<T>("DELETE", path, { params }),
};
