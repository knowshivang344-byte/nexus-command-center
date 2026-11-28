import type { VaultFile } from '../types';

const TOKEN_KEY = 'nexus_auth_token';

export function getAuthToken(): string | null {
  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token);
    else window.localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const token = getAuthToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
    ...options,
  });
  if (res.status === 401 && !url.startsWith('/api/auth/')) {
    setAuthToken(null);
    window.dispatchEvent(new CustomEvent('nexus:unauthorized'));
  }
  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const body = await res.json();
      if (body?.detail) message = typeof body.detail === 'string' ? body.detail : JSON.stringify(body.detail);
    } catch {
      // ignore json parse failure
    }
    throw new Error(message);
  }
  return res.json() as Promise<T>;
}

export async function uploadToVault(
  file: File,
  opts?: {
    category?: string;
    folder_id?: string | null;
    tags?: string[];
    description?: string;
  }
): Promise<VaultFile> {
  const form = new FormData();
  form.append('file', file);
  form.append('category', opts?.category ?? 'Miscellaneous');
  if (opts?.folder_id) form.append('folder_id', opts.folder_id);
  form.append('tags', JSON.stringify(opts?.tags ?? []));
  form.append('description', opts?.description ?? '');

  const token = getAuthToken();
  const res = await fetch('/api/vault/upload', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: form,
  });
  if (res.status === 401) {
    setAuthToken(null);
    window.dispatchEvent(new CustomEvent('nexus:unauthorized'));
  }
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || 'Upload failed');
  }
  return res.json() as Promise<VaultFile>;
}

function withToken(path: string): string {
  const token = getAuthToken();
  return token ? `${path}?token=${encodeURIComponent(token)}` : path;
}

export function getFilePreviewUrl(fileId: string): string {
  return withToken(`/api/vault/files/${fileId}/preview`);
}

export function getFileDownloadUrl(fileId: string): string {
  return withToken(`/api/vault/files/${fileId}/download`);
}

export function getExportJsonUrl(): string {
  return withToken('/api/backup/export-json');
}

export function getBackupDownloadUrl(filename: string): string {
  return withToken(`/api/backup/download/${encodeURIComponent(filename)}`);
}

export function formatBytes(bytes: number): string {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export function getFaviconUrl(url: string): string | null {
  try {
    const parsed = new URL(url);
    return `https://www.google.com/s2/favicons?domain=${parsed.hostname}&sz=64`;
  } catch {
    return null;
  }
}
