import { useAuthStore } from "../store/auth-store";

const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";

type ApiEnvelope<T> = {
  success: boolean;
  message: string;
  data: T;
  errors?: unknown[];
};

type AuthResult = {
  accessToken: string;
  user: { id: string; name: string; role: "SUPER_ADMIN" | "DALAL" | "FARMER" | "BUYER" | "STAFF" | "APMC_ADMIN" };
};

async function readApiPayload<T>(response: Response): Promise<ApiEnvelope<T>> {
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    const message = response.ok ? "API returned an unexpected response" : `API request failed: ${response.status}`;
    return { success: false, message, data: undefined as T };
  }

  try {
    return (await response.json()) as ApiEnvelope<T>;
  } catch {
    return { success: false, message: "API returned invalid JSON", data: undefined as T };
  }
}

function assertApiSuccess<T>(response: Response, payload: ApiEnvelope<T>) {
  if (!response.ok || !payload.success) {
    throw new Error(payload.message || `API request failed: ${response.status}`);
  }
}

// The refresh token lives in an httpOnly cookie sent automatically via credentials:"include" —
// this only ever needs to run once at a time even if several requests 401 concurrently.
let refreshInFlight: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = (async () => {
      try {
        const response = await fetch(`${API_URL}/auth/refresh-token`, { method: "POST", credentials: "include" });
        const payload = await readApiPayload<AuthResult>(response);
        if (!response.ok || !payload.success) return null;
        useAuthStore.getState().setSession(payload.data);
        return payload.data.accessToken;
      } catch {
        return null;
      }
    })().finally(() => {
      refreshInFlight = null;
    });
  }
  return refreshInFlight;
}

/** Attempts to restore a session from the httpOnly refresh cookie on app boot. */
export function bootstrapSession(): Promise<string | null> {
  return refreshAccessToken();
}

async function request<T>(path: string, init: RequestInit, retrying = false): Promise<Response> {
  const token = useAuthStore.getState().token;
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    credentials: "include",
    headers: {
      ...(init.headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    }
  });

  if (response.status === 401 && !retrying) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return request<T>(path, init, true);
    }
    useAuthStore.getState().logout();
  }

  return response;
}

export async function apiGet<T>(path: string): Promise<T> {
  const response = await request<T>(path, { method: "GET" });
  const payload = await readApiPayload<T>(response);
  assertApiSuccess(response, payload);
  return payload.data;
}

export async function apiPost<T>(path: string, body: unknown): Promise<T> {
  const response = await request<T>(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = await readApiPayload<T>(response);
  assertApiSuccess(response, payload);
  return payload.data;
}

export async function apiPatch<T>(path: string, body: unknown): Promise<T> {
  const response = await request<T>(path, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const payload = await readApiPayload<T>(response);
  assertApiSuccess(response, payload);
  return payload.data;
}

export async function apiDelete<T>(path: string): Promise<T> {
  const response = await request<T>(path, { method: "DELETE" });
  const payload = await readApiPayload<T>(response);
  assertApiSuccess(response, payload);
  return payload.data;
}

export async function apiBlob(path: string): Promise<Blob> {
  const response = await request(path, { method: "GET" });
  if (!response.ok) throw new Error(`Download failed: ${response.status}`);
  return response.blob();
}

export async function downloadPdf(path: string, filename: string) {
  const blob = await apiBlob(path);
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}
