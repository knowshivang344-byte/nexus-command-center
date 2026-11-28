import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Cpu,
  FileText,
  FolderArchive,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Home,
  Keyboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  Shield,
  StickyNote,
  Sun,
  Terminal,
  X,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import type { SectionId } from '../types';
import { CommandPalette } from './CommandPalette';
import { QuickCaptureModal } from './QuickCaptureModal';
import { ShortcutsModal } from './ShortcutsModal';
import { ConfirmDialog, FilePreviewModal } from './ui/UIPrimitives';

interface NavGroup {
  label: string;
  items: Array<{
    id: SectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Command',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: Home },
      { id: 'timeline', label: 'Personal Timeline', icon: Compass },
    ],
  },
  {
    label: 'Career & Proof',
    items: [
      { id: 'projects', label: 'Projects', icon: FolderKanban },
      { id: 'certificates', label: 'Certificates', icon: Award },
      { id: 'resumes', label: 'Resumes', icon: FileText },
      { id: 'skills', label: 'Skills Database', icon: Cpu },
      { id: 'jobs', label: 'Job Tracker', icon: Briefcase },
    ],
  },
  {
    label: 'Knowledge & Lab',
    items: [
      { id: 'notes', label: 'Notes & Wiki', icon: StickyNote },
      { id: 'snippets', label: 'Snippets & CLI', icon: Terminal },
      { id: 'resources', label: 'Resource Library', icon: BookOpen },
      { id: 'learning', label: 'Learning Tracker', icon: GraduationCap },
      { id: 'interview', label: 'Interview Prep', icon: HelpCircle },
    ],
  },
  {
    label: 'System',
    items: [
      { id: 'vault', label: 'File Vault', icon: FolderArchive },
      { id: 'settings', label: 'Profile & Settings', icon: Settings },
    ],
  },
];

export function LayoutShell({ children }: { children: React.ReactNode }) {
  const {
    user,
    logout,
    profile,
    updateProfile,
    activeSection,
    navigate,
    toasts,
    dismissToast,
    confirmState,
    closeConfirm,
    previewFile,
    openFilePreview,
    setSearchOpen,
    setQuickCaptureOpen,
    setShortcutsOpen,
  } = useNexus();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const collapsed = profile?.sidebar_collapsed ?? false;
  const isDark = (profile?.theme ?? 'dark') === 'dark';

  const toggleTheme = async () => {
    await updateProfile({ theme: isDark ? 'light' : 'dark' });
  };

  const toggleSidebar = async () => {
    await updateProfile({ sidebar_collapsed: !collapsed });
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-3.5 flex items-center justify-between border-b border-zinc-200 dark:border-white/[0.08]">
        <button
          onClick={() => {
            navigate('dashboard');
            if (isMobile) setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 min-w-0 cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-[var(--nexus-accent)] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Shield className="w-4 h-4" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="text-left truncate">
              <div className="text-sm font-bold tracking-tight">NEXUS</div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest">Command OS</div>
            </div>
          )}
        </button>
        {!isMobile && (
          <button
            onClick={toggleSidebar}
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            {collapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
        {isMobile && (
          <button onClick={() => setMobileMenuOpen(false)} className="p-1.5 text-zinc-400 cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label} className="space-y-1">
            {(!collapsed || isMobile) && (
              <div className="px-2.5 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 dark:text-zinc-500">
                {group.label}
              </div>
            )}
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    navigate(item.id);
                    if (isMobile) setMobileMenuOpen(false);
                  }}
                  title={collapsed && !isMobile ? item.label : undefined}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-sm font-medium transition cursor-pointer ${
                    active
                      ? 'bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)]'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100 hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
                  } ${collapsed && !isMobile ? 'justify-center' : ''}`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </div>
        ))}
      </div>

      <div className="p-3 border-t border-zinc-200 dark:border-white/[0.08]">
        {(!collapsed || isMobile) ? (
          <div className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-zinc-100/80 dark:bg-white/[0.04]">
            <div className="min-w-0">
              <div className="text-xs font-semibold truncate">{profile?.name || user?.display_name || 'User'}</div>
              <div className="text-[10px] text-zinc-500 truncate">@{user?.username || 'local'}</div>
            </div>
            <button
              onClick={logout}
              title="Sign Out / Switch Account"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-zinc-200/60 dark:hover:bg-white/10 cursor-pointer shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <div className="flex justify-center">
            <button
              onClick={logout}
              title="Sign Out / Switch Account"
              className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--nexus-bg)] text-[var(--nexus-text)]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col shrink-0 border-r border-zinc-200 dark:border-white/[0.08] bg-white dark:bg-[#0d0d10] transition-all duration-200 ${
          collapsed ? 'w-[64px]' : 'w-[240px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} />
          <aside className="relative z-10 w-64 bg-white dark:bg-[#0d0d10] h-full border-r border-zinc-200 dark:border-white/[0.08]">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 shrink-0 border-b border-zinc-200 dark:border-white/[0.08] bg-white/80 dark:bg-[#0d0d10]/80 backdrop-blur-md px-4 lg:px-6 flex items-center justify-between gap-3 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 rounded-lg hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.04] text-zinc-500 hover:border-zinc-300 dark:hover:border-white/20 text-xs sm:w-72 md:w-80 transition cursor-pointer"
            >
              <Search className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate flex-1 text-left">Search workspace or run command...</span>
              <kbd className="hidden sm:inline px-1.5 py-0.5 text-[10px] rounded bg-white dark:bg-white/[0.08] border border-zinc-200 dark:border-white/10">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setQuickCaptureOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--nexus-accent)] hover:bg-[var(--nexus-accent-hover)] text-white shadow-xs transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quick Capture</span>
            </button>
            <button
              onClick={() => setShortcutsOpen(true)}
              title="Keyboard shortcuts (?)"
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Keyboard className="w-4 h-4" />
            </button>
            <button
              onClick={toggleTheme}
              title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
              className="p-2 rounded-lg text-zinc-500 hover:text-zinc-900 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Global Overlays */}
      <CommandPalette />
      <QuickCaptureModal />
      <ShortcutsModal />
      <FilePreviewModal file={previewFile} onClose={() => openFilePreview(null)} />
      <ConfirmDialog
        open={!!confirmState}
        title={confirmState?.title ?? ''}
        description={confirmState?.description ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        onConfirm={() => confirmState?.onConfirm()}
        onCancel={closeConfirm}
      />

      {/* Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[70] flex flex-col gap-2 max-w-sm">
        {toasts.map((t) => (
          <div
            key={t.id}
            onClick={() => dismissToast(t.id)}
            className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border text-xs font-medium shadow-lg backdrop-blur-md cursor-pointer ${
              t.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/40 text-rose-100'
                : 'bg-zinc-900/95 border-white/10 text-zinc-100'
            }`}
          >
            <CheckCircle2
              className={`w-4 h-4 shrink-0 ${
                t.type === 'error' ? 'text-rose-400' : 'text-emerald-400'
              }`}
            />
            <span>{t.title}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
