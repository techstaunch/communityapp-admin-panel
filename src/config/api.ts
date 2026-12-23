export const BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/+$/, '');

const ACCESS_TOKEN_KEY = 'admin_access_token';
const REFRESH_TOKEN_KEY = 'admin_refresh_token';
const SELECTED_COMMUNITY_KEY = 'admin_selected_community';
const ADMIN_USER_KEY = 'admin_user';
const REFRESH_ENDPOINT = '/auth/refresh';
const TOKEN_REFRESH_BUFFER_MS = 60 * 1000;

export interface StoredAdminUser {
  id: string;
  mobileNumber: string;
  isVerified?: boolean;
  isApproved?: boolean;
  membershipStatus?: string;
  role?: string;
  communityId?: string;
  isNewUser?: boolean;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export const getAuthToken = (): string | null => {
  return localStorage.getItem(ACCESS_TOKEN_KEY);
};

export const setAuthToken = (token: string) => {
  localStorage.setItem(ACCESS_TOKEN_KEY, token);
};

export const getRefreshToken = (): string | null => {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
};

export const setRefreshToken = (token: string) => {
  localStorage.setItem(REFRESH_TOKEN_KEY, token);
};

export const getStoredUser = (): StoredAdminUser | null => {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? (JSON.parse(raw) as StoredAdminUser) : null;
  } catch {
    return null;
  }
};

export const setStoredUser = (user: StoredAdminUser) => {
  localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(user));
};

export const removeAuthToken = () => {
  localStorage.removeItem(ACCESS_TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  localStorage.removeItem(SELECTED_COMMUNITY_KEY);
  localStorage.removeItem(ADMIN_USER_KEY);
};

export const getSelectedCommunity = (): string | null => {
  return localStorage.getItem(SELECTED_COMMUNITY_KEY);
};

export const setSelectedCommunity = (communityId: string) => {
  localStorage.setItem(SELECTED_COMMUNITY_KEY, communityId);
};

interface RequestOptions {
  body?: any;
  headers?: Record<string, string>;
}

let refreshPromise: Promise<string | null> | null = null;

const isTokenExpiringSoon = (token: string): boolean => {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(atob(base64));
    if (typeof payload.exp !== 'number') return false;
    return payload.exp * 1000 - Date.now() <= TOKEN_REFRESH_BUFFER_MS;
  } catch {
    return false;
  }
};

const refreshAccessToken = async (): Promise<string | null> => {
  if (refreshPromise) {
    return refreshPromise;
  }

  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    return null;
  }

  refreshPromise = (async () => {
    try {
      const response = await fetch(`${BASE_URL}${REFRESH_ENDPOINT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken }),
      });

      const data = await response.json().catch(() => ({}));
      const newAccessToken = data?.data?.accessToken || data?.accessToken;
      const newRefreshToken = data?.data?.refreshToken || data?.refreshToken;

      if (!response.ok || !newAccessToken) {
        return null;
      }

      setAuthToken(newAccessToken);
      if (newRefreshToken) {
        setRefreshToken(newRefreshToken);
      }
      return newAccessToken;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
};

const makeRequest = async (endpoint: string, method: string, options: RequestOptions = {}, isRetry = false): Promise<any> => {
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const isAuthEndpoint =
    cleanEndpoint === '/auth/login' ||
    cleanEndpoint === '/auth/admin-login' ||
    cleanEndpoint === '/auth/verify-otp' ||
    cleanEndpoint === '/auth/logout' ||
    cleanEndpoint === REFRESH_ENDPOINT;

  let token = getAuthToken();

  // Proactively refresh JWT if it is expired or about to expire
  if (!isAuthEndpoint && token && isTokenExpiringSoon(token) && getRefreshToken()) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      token = refreshed;
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token && !isAuthEndpoint) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${BASE_URL}${cleanEndpoint}`, {
    method,
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  if (response.status === 401 && !isAuthEndpoint && !isRetry) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return makeRequest(endpoint, method, options, true);
    }
    removeAuthToken();
    window.location.reload();
    throw new Error('Session expired. Please log in again.');
  }

  const data = await response.json().catch(() => ({}));

  if (response.status === 401) {
    if (!isAuthEndpoint) {
      removeAuthToken();
      window.location.reload();
    }
    throw new ApiError(data.message || 'Session expired. Please log in again.', response.status);
  }

  if (!response.ok) {
    if (data.errors && Array.isArray(data.errors) && data.errors.length > 0) {
      const errorMsg = data.errors.map((e: any) => e.message).join(' | ');
      throw new ApiError(errorMsg, response.status);
    }
    throw new ApiError(data.message || 'Something went wrong', response.status);
  }

  return data;
};

export const apiGet = (endpoint: string) => makeRequest(endpoint, 'GET');
export const apiPost = (endpoint: string, body: any) => makeRequest(endpoint, 'POST', { body });
export const apiPut = (endpoint: string, body: any) => makeRequest(endpoint, 'PUT', { body });
export const apiDelete = (endpoint: string) => makeRequest(endpoint, 'DELETE');
