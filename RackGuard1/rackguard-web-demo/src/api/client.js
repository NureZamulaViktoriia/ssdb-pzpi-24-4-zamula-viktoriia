const TOKEN_KEY = 'rackguard_demo_token';
const USER_KEY = 'rackguard_demo_user';

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/+$/, '');

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export function getToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

export function getSavedUser() {
  const raw = sessionStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveSession(token, user) {
  sessionStorage.setItem(TOKEN_KEY, token);
  sessionStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearSession() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

export class ApiError extends Error {
  constructor({ status, code, source, message, messages, timestamp }) {
    super(message || 'Помилка запиту');
    this.status = status;
    this.code = code;
    this.source = source;
    this.messages = messages || [];
    this.timestamp = timestamp || new Date().toISOString();
  }
}

export async function apiRequest(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body !== undefined && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  const token = getToken();
  if (token && !options.skipAuth) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError({
      status: 0,
      code: 0,
      source: 'network',
      message: 'Не вдалося з’єднатися із сервером API. Перевірте, чи запущений бекенд.',
      messages: [],
    });
  }

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { message: text };
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !options.skipAuth) {
      clearSession();
      if (unauthorizedHandler) unauthorizedHandler();
    }
    throw new ApiError({
      status: response.status,
      code: data?.code ?? response.status,
      source: data?.source || (response.status === 409 ? 'db' : 'api'),
      message: data?.message || `Помилка HTTP ${response.status}`,
      messages: Array.isArray(data?.messages) ? data.messages : data?.message ? [data.message] : [],
      timestamp: data?.timestamp,
    });
  }

  return data;
}
