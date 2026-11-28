import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Briefcase,
  Code2,
  Compass,
  Cpu,
  FileText,
  FolderArchive,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Home,
  Plus,
  Search,
  Settings,
  StickyNote,
  Terminal,
  X,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch } from '../lib/api';
import type { SectionId } from '../types';

interface SearchResultItem {
  id: string;
  title: string;
  subtitle: string;
  section: SectionId;
}

const NAV_COMMANDS: Array<{ id: SectionId; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'dashboard', label: 'Go to Dashboard', icon: Home },
  { id: 'projects', label: 'Go to Projects', icon: FolderKanban },
  { id: 'certificates', label: 'Go to Certificates', icon: Award },
  { id: 'resumes', label: 'Go to Resumes', icon: FileText },
  { id: 'skills', label: 'Go to Skills Database', icon: Cpu },
  { id: 'resources', label: 'Go to Resource Library', icon: BookOpen },
  { id: 'notes', label: 'Go to Notes & Knowledge Base', icon: StickyNote },
  { id: 'snippets', label: 'Go to Technical Snippets', icon: Terminal },
  { id: 'learning', label: 'Go to Learning Tracker', icon: GraduationCap },
  { id: 'jobs', label: 'Go to Job & Placement Tracker', icon: Briefcase },
  { id: 'interview', label: 'Go to Interview Prep', icon: HelpCircle },
  { id: 'vault', label: 'Go to File Vault', icon: FolderArchive },
  { id: 'timeline', label: 'Go to Personal Timeline', icon: Compass },
  { id: 'settings', label: 'Go to Profile & Settings', icon: Settings },
];

const GROUP_LABELS: Record<string, string> = {
  projects: 'Projects',
  certificates: 'Certificates',
  resumes: 'Resumes',
  skills: 'Skills',
  notes: 'Notes',
  resources: 'Resources',
  learning_paths: 'Learning Paths',
  interview_questions: 'Interview Questions',
  files: 'File Vault',
  jobs: 'Job Applications',
  snippets: 'Technical Snippets',
};

export function CommandPalette() {
  const { searchOpen, setSearchOpen, navigate, setQuickCaptureOpen } = useNexus();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Record<string, SearchResultItem[]>>({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!searchOpen) {
      setQuery('');
      setResults({});
      return;
    }
  }, [searchOpen]);

  useEffect(() => {
    if (!query.trim()) {
      setResults({});
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await apiFetch<{ results: Record<string, SearchResultItem[]> }>(
          `/api/search?q=${encodeURIComponent(query.trim())}`
        );
        setResults(res.results || {});
      } catch {
        setResults({});
      } finally {
        setLoading(false);
      }
    }, 180);
    return () => clearTimeout(timer);
  }, [query]);

  if (!searchOpen) return null;

  const hasQuery = query.trim().length > 0;
  const nonEmptyGroups = Object.entries(results).filter(([, items]) => items.length > 0);
  const filteredNav = hasQuery
    ? NAV_COMMANDS.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()))
    : NAV_COMMANDS;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/65 backdrop-blur-xs pt-[12vh] p-4"
      onClick={() => setSearchOpen(false)}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden"
      >
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-zinc-200 dark:border-white/[0.08]">
          <Search className="w-4 h-4 text-zinc-400 shrink-0" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            placeholder="Search projects, certificates, notes, commands, files, or jump to a section..."
            className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-zinc-400 hover:text-zinc-200 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-flex px-1.5 py-0.5 text-[10px] rounded border border-zinc-300 dark:border-white/15 text-zinc-500">
            ESC
          </kbd>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {!hasQuery && (
            <div className="px-2 pt-1">
              <button
                onClick={() => {
                  setSearchOpen(false);
                  setQuickCaptureOpen(true);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] hover:opacity-90 transition cursor-pointer"
              >
                <span className="flex items-center gap-2 text-sm font-medium">
                  <Plus className="w-4 h-4" /> Quick Capture (URL, Note, Snippet, File, Goal)
                </span>
                <span className="text-[11px] opacity-80">Ctrl+Shift+N</span>
              </button>
            </div>
          )}

          {loading && <p className="px-3 py-4 text-xs text-zinc-500">Searching NEXUS workspace...</p>}

          {hasQuery && !loading && nonEmptyGroups.length === 0 && filteredNav.length === 0 && (
            <p className="px-3 py-6 text-center text-xs text-zinc-500">
              No matching records found for "{query}".
            </p>
          )}

          {nonEmptyGroups.map(([group, items]) => (
            <div key={group} className="space-y-1">
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                {GROUP_LABELS[group] ?? group}
              </div>
              {items.map((item) => (
                <button
                  key={`${group}-${item.id}`}
                  onClick={() => {
                    navigate(item.section, item.id);
                    setSearchOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2 rounded-lg text-left hover:bg-zinc-100 dark:hover:bg-white/[0.06] transition cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate text-zinc-900 dark:text-zinc-100">
                      {item.title}
                    </div>
                    <div className="text-xs text-zinc-500 truncate">{item.subtitle}</div>
                  </div>
                  <span className="text-[11px] text-zinc-400 ml-3 shrink-0 capitalize">{item.section}</span>
                </button>
              ))}
            </div>
          ))}

          {filteredNav.length > 0 && (
            <div className="space-y-1">
              <div className="px-3 text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Command Center Navigation
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                {filteredNav.map((cmd) => {
                  const Icon = cmd.icon;
                  return (
                    <button
                      key={cmd.id}
                      onClick={() => {
                        navigate(cmd.id);
                        setSearchOpen(false);
                      }}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-left text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
                    >
                      <Icon className="w-4 h-4 text-zinc-400" />
                      <span>{cmd.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-zinc-200 dark:border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5">
            <Code2 className="w-3.5 h-3.5" /> Searches across all 11 modules
          </span>
          <span>Ctrl+K to toggle</span>
        </div>
      </div>
    </div>
  );
}
