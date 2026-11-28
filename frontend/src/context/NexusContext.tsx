import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { apiFetch, getAuthToken, setAuthToken } from '../lib/api';
import type { ProfileSettings, SectionId, VaultFile } from '../types';

export interface AuthUser {
  id: string;
  username: string;
  display_name: string;
  role: 'owner' | 'member';
  has_password: boolean;
}

export interface ToastMessage {
  id: string;
  title: string;
  type: 'success' | 'error' | 'info';
}

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void> | void;
}

interface NexusContextValue {
  user: AuthUser | null;
  authReady: boolean;
  login: (username: string, password: string) => Promise<void>;
  register: (
    username: string,
    displayName: string,
    password: string,
    includeStarterTemplate: boolean
  ) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  profile: ProfileSettings | null;
  loadingProfile: boolean;
  refreshProfile: () => Promise<void>;
  updateProfile: (patch: Partial<ProfileSettings>) => Promise<void>;
  activeSection: SectionId;
  navigate: (section: SectionId, focusId?: string | null) => void;
  focusEntityId: string | null;
  clearFocusEntity: () => void;
  notify: (title: string, type?: ToastMessage['type']) => void;
  toasts: ToastMessage[];
  dismissToast: (id: string) => void;
  confirmAction: (opts: ConfirmOptions) => void;
  confirmState: ConfirmOptions | null;
  closeConfirm: () => void;
  previewFile: VaultFile | null;
  openFilePreview: (file: VaultFile | null) => void;
  searchOpen: boolean;
  setSearchOpen: (v: boolean) => void;
  quickCaptureOpen: boolean;
  setQuickCaptureOpen: (v: boolean) => void;
  shortcutsOpen: boolean;
  setShortcutsOpen: (v: boolean) => void;
}

const NexusContext = createContext<NexusContextValue | null>(null);

export function NexusProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<ProfileSettings | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [focusEntityId, setFocusEntityId] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confirmState, setConfirmState] = useState<ConfirmOptions | null>(null);
  const [previewFile, setPreviewFile] = useState<VaultFile | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [quickCaptureOpen, setQuickCaptureOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const notify = useCallback((title: string, type: ToastMessage['type'] = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((prev) => [...prev, { id, title, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const applyThemeAndAccent = useCallback((p: ProfileSettings) => {
    const html = document.documentElement;
    if (p.theme === 'light') {
      html.classList.remove('dark');
    } else {
      html.classList.add('dark');
    }
    html.setAttribute('data-accent', p.accent_color || 'indigo');
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!getAuthToken()) return;
    setLoadingProfile(true);
    try {
      const p = await apiFetch<ProfileSettings>('/api/profile');
      setProfile(p);
      applyThemeAndAccent(p);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load profile', 'error');
    } finally {
      setLoadingProfile(false);
    }
  }, [applyThemeAndAccent, notify]);

  const refreshUser = useCallback(async () => {
    const token = getAuthToken();
    if (!token) {
      setUser(null);
      setProfile(null);
      setAuthReady(true);
      return;
    }
    try {
      const me = await apiFetch<AuthUser>('/api/auth/me');
      setUser(me);
      await refreshProfile();
    } catch {
      setAuthToken(null);
      setUser(null);
      setProfile(null);
    } finally {
      setAuthReady(true);
    }
  }, [refreshProfile]);

  useEffect(() => {
    refreshUser();
    const onUnauthorized = () => {
      setUser(null);
      setProfile(null);
    };
    window.addEventListener('nexus:unauthorized', onUnauthorized);
    return () => window.removeEventListener('nexus:unauthorized', onUnauthorized);
  }, [refreshUser]);

  const login = useCallback(
    async (username: string, password: string) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      setActiveSection('dashboard');
      await refreshProfile();
    },
    [refreshProfile]
  );

  const register = useCallback(
    async (
      username: string,
      displayName: string,
      password: string,
      includeStarterTemplate: boolean
    ) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          username,
          display_name: displayName,
          password,
          include_starter_template: includeStarterTemplate,
        }),
      });
      setAuthToken(res.token);
      setUser(res.user);
      setActiveSection('dashboard');
      await refreshProfile();
    },
    [refreshProfile]
  );

  const logout = useCallback(() => {
    setAuthToken(null);
    setUser(null);
    setProfile(null);
    setActiveSection('dashboard');
  }, []);

  const updateProfile = useCallback(
    async (patch: Partial<ProfileSettings>) => {
      const updated = await apiFetch<ProfileSettings>('/api/profile', {
        method: 'PUT',
        body: JSON.stringify(patch),
      });
      setProfile(updated);
      applyThemeAndAccent(updated);
    },
    [applyThemeAndAccent]
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!user) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setQuickCaptureOpen(true);
      } else if (
        e.key === '?' &&
        !['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)
      ) {
        e.preventDefault();
        setShortcutsOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  const navigate = useCallback((section: SectionId, focusId?: string | null) => {
    setActiveSection(section);
    setFocusEntityId(focusId ?? null);
  }, []);

  const clearFocusEntity = useCallback(() => setFocusEntityId(null), []);
  const confirmAction = useCallback((opts: ConfirmOptions) => setConfirmState(opts), []);
  const closeConfirm = useCallback(() => setConfirmState(null), []);

  return (
    <NexusContext.Provider
      value={{
        user,
        authReady,
        login,
        register,
        logout,
        refreshUser,
        profile,
        loadingProfile,
        refreshProfile,
        updateProfile,
        activeSection,
        navigate,
        focusEntityId,
        clearFocusEntity,
        notify,
        toasts,
        dismissToast,
        confirmAction,
        confirmState,
        closeConfirm,
        previewFile,
        openFilePreview: setPreviewFile,
        searchOpen,
        setSearchOpen,
        quickCaptureOpen,
        setQuickCaptureOpen,
        shortcutsOpen,
        setShortcutsOpen,
      }}
    >
      {children}
    </NexusContext.Provider>
  );
}

export function useNexus() {
  const ctx = useContext(NexusContext);
  if (!ctx) throw new Error('useNexus must be used within NexusProvider');
  return ctx;
}
