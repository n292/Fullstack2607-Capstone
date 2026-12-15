const TOKEN_KEY = "reviewhub_token";
const API_BASE = (import.meta.env.VITE_API ?? "").replace(/\/+$/, "");
export function getToken() {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token);
  } catch {
    // Storage blocked: the user stays logged in until the page closes.
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY);
  } catch {
    
  }
}

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || "Something went wrong. Please try again.");
    this.status = status;
    this.code = body?.error?.code;
    this.fields = body?.error?.fields ?? {};
    this.existingItemId = body?.error?.existingItemId;
    this.existingReviewId = body?.error?.existingReviewId;
  }
}


export async function api(path, { method = "GET", body, signal } = {}) {
  const headers = {};
  const token = getToken();

  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    signal,
  });

  if (response.status === 204) return null;

  const data = await response.json().catch(() => null);

  if (!response.ok) throw new ApiError(response.status, data);

  return data;
}