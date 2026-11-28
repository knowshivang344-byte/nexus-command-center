import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  Clock,
  Cpu,
  Eye,
  EyeOff,
  FileText,
  FolderKanban,
  GraduationCap,
  LayoutGrid,
  Plus,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatBytes, formatDate } from '../lib/api';
import type { DashboardData, DashboardSectionConfig } from '../types';
import { Badge, Button, Card, Input, Modal } from '../components/ui/UIPrimitives';

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function DashboardView() {
  const { profile, updateProfile, navigate, notify, setQuickCaptureOpen } = useNexus();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [newFocus, setNewFocus] = useState('');
  const [editingTagline, setEditingTagline] = useState(false);
  const [taglineDraft, setTaglineDraft] = useState('');
  const [layoutOpen, setLayoutOpen] = useState(false);

  const loadDashboard = async () => {
    try {
      const d = await apiFetch<DashboardData>('/api/dashboard');
      setData(d);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load dashboard', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const addFocusItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFocus.trim()) return;
    await apiFetch('/api/daily-focus', {
      method: 'POST',
      body: JSON.stringify({ title: newFocus.trim(), priority: 'Medium' }),
    });
    setNewFocus('');
    loadDashboard();
  };

  const toggleFocus = async (id: string, is_done: boolean) => {
    await apiFetch(`/api/daily-focus/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_done: !is_done }),
    });
    loadDashboard();
  };

  const deleteFocus = async (id: string) => {
    await apiFetch(`/api/daily-focus/${id}`, { method: 'DELETE' });
    loadDashboard();
  };

  const layout: DashboardSectionConfig[] = profile?.dashboard_layout?.length
    ? profile.dashboard_layout
    : [
        { id: 'welcome', label: 'Welcome & Daily Focus', visible: true },
        { id: 'stats', label: 'Workspace Metrics', visible: true },
        { id: 'quick_actions', label: 'Quick Actions', visible: true },
        { id: 'quick_access', label: 'Quick Access', visible: true },
        { id: 'activity', label: 'Activity Timeline', visible: true },
      ];

  const moveSection = async (index: number, dir: -1 | 1) => {
    const next = [...layout];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    await updateProfile({ dashboard_layout: next });
  };

  const toggleSection = async (id: string) => {
    const next = layout.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s));
    await updateProfile({ dashboard_layout: next });
  };

  if (loading || !data) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-36 rounded-2xl bg-zinc-200 dark:bg-white/[0.04]" />
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-zinc-200 dark:bg-white/[0.04]" />
          ))}
        </div>
      </div>
    );
  }

  const statCards = [
    { label: 'Certificates', value: data.stats.certificates, icon: Award, section: 'certificates' as const },
    { label: 'Projects', value: data.stats.projects, icon: FolderKanban, section: 'projects' as const },
    { label: 'Skills', value: data.stats.skills, icon: Cpu, section: 'skills' as const },
    { label: 'Resumes', value: data.stats.resumes, icon: FileText, section: 'resumes' as const },
    { label: 'Resources', value: data.stats.resources, icon: BookOpen, section: 'resources' as const },
    { label: 'Active Goals', value: data.stats.active_learning_goals, icon: GraduationCap, section: 'learning' as const },
  ];

  const quickActions = [
    { label: 'Add Certificate', section: 'certificates' as const, icon: Award },
    { label: 'Add Project', section: 'projects' as const, icon: FolderKanban },
    { label: 'Upload Resume', section: 'resumes' as const, icon: FileText },
    { label: 'Save Resource', section: 'resources' as const, icon: BookOpen },
    { label: 'Create Note', section: 'notes' as const, icon: StickyNote },
    { label: 'Add Learning Goal', section: 'learning' as const, icon: GraduationCap },
  ];

  const renderSection = (id: string) => {
    switch (id) {
      case 'welcome':
        return (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" key="welcome">
            <Card className="lg:col-span-2 p-6 relative overflow-hidden">
              <div className="absolute inset-0 bg-gradient-to-br from-[var(--nexus-accent)]/10 via-transparent to-transparent pointer-events-none" />
              <div className="relative flex flex-col justify-between h-full gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--nexus-accent)] mb-2">
                      <Sparkles className="w-3.5 h-3.5" /> Personal Command Center
                    </div>
                    <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">
                      {getGreeting()}, {profile?.name || 'Shivang'}
                    </h1>
                    {editingTagline ? (
                      <div className="flex items-center gap-2 mt-2 max-w-lg">
                        <Input
                          value={taglineDraft}
                          onChange={(e) => setTaglineDraft(e.target.value)}
                          placeholder="Your personal focus tagline..."
                        />
                        <Button
                          size="sm"
                          onClick={async () => {
                            await updateProfile({ tagline: taglineDraft });
                            setEditingTagline(false);
                            notify('Tagline updated');
                          }}
                        >
                          Save
                        </Button>
                      </div>
                    ) : (
                      <p
                        onClick={() => {
                          setTaglineDraft(profile?.tagline || '');
                          setEditingTagline(true);
                        }}
                        title="Click to customize tagline"
                        className="text-sm text-zinc-500 dark:text-zinc-400 mt-1.5 cursor-pointer hover:text-zinc-900 dark:hover:text-zinc-200 transition"
                      >
                        {profile?.tagline || 'Click to add a personal tagline...'}
                      </p>
                    )}
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => setLayoutOpen(true)}>
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Customize
                  </Button>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {profile?.specialization && <Badge variant="accent">{profile.specialization}</Badge>}
                  {profile?.degree && <Badge>{profile.degree}</Badge>}
                  {profile?.university && <Badge variant="outline">{profile.university}</Badge>}
                  {profile?.career_interests?.slice(0, 3).map((i) => (
                    <Badge key={i} variant="outline">{i}</Badge>
                  ))}
                </div>
              </div>
            </Card>

            {/* Daily Focus Widget (17C) */}
            <Card className="p-5 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h2 className="text-sm font-semibold">Daily Focus</h2>
                  <Badge>{data.daily_focus.filter((f) => !f.is_done).length} open</Badge>
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto pr-1">
                  {data.daily_focus.length === 0 && (
                    <p className="text-xs text-zinc-500 py-3">No daily focus items yet. Add one below.</p>
                  )}
                  {data.daily_focus.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 px-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03]"
                    >
                      <button
                        onClick={() => toggleFocus(item.id, item.is_done)}
                        className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                            item.is_done
                              ? 'bg-[var(--nexus-accent)] border-[var(--nexus-accent)] text-white'
                              : 'border-zinc-300 dark:border-white/20'
                          }`}
                        >
                          {item.is_done && <Check className="w-3 h-3" />}
                        </span>
                        <span className={`truncate ${item.is_done ? 'line-through text-zinc-400' : ''}`}>
                          {item.title}
                        </span>
                      </button>
                      <button
                        onClick={() => deleteFocus(item.id)}
                        className="text-zinc-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <form onSubmit={addFocusItem} className="flex gap-2 mt-3">
                <Input
                  value={newFocus}
                  onChange={(e) => setNewFocus(e.target.value)}
                  placeholder="Add today's priority..."
                  className="text-xs py-1.5"
                />
                <Button type="submit" size="sm">
                  <Plus className="w-3.5 h-3.5" />
                </Button>
              </form>
            </Card>
          </div>
        );

      case 'stats':
        return (
          <div key="stats" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {statCards.map((s) => {
              const Icon = s.icon;
              return (
                <Card
                  key={s.label}
                  onClick={() => navigate(s.section)}
                  className="p-4 flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-zinc-500">{s.label}</span>
                    <Icon className="w-4 h-4 text-[var(--nexus-accent)]" />
                  </div>
                  <div className="text-2xl font-bold tracking-tight">{s.value}</div>
                </Card>
              );
            })}
          </div>
        );

      case 'quick_actions':
        return (
          <Card key="quick_actions" className="p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-semibold">Quick Actions</h2>
              <button
                onClick={() => setQuickCaptureOpen(true)}
                className="text-xs text-[var(--nexus-accent)] hover:underline cursor-pointer"
              >
                Open Universal Quick Capture →
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {quickActions.map((qa) => {
                const Icon = qa.icon;
                return (
                  <button
                    key={qa.label}
                    onClick={() => navigate(qa.section)}
                    className="flex items-center gap-2 px-3 py-2.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/60 dark:bg-white/[0.02] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-xs font-medium transition cursor-pointer"
                  >
                    <Icon className="w-4 h-4 text-[var(--nexus-accent)] shrink-0" />
                    <span className="truncate">{qa.label}</span>
                  </button>
                );
              })}
            </div>
          </Card>
        );

      case 'quick_access':
        return (
          <div key="quick_access" className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Recently Updated Projects</h3>
                <button onClick={() => navigate('projects')} className="text-xs text-[var(--nexus-accent)] cursor-pointer">
                  View all
                </button>
              </div>
              <div className="space-y-2">
                {data.recent_projects.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => navigate('projects', p.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{p.name}</div>
                      <div className="text-[11px] text-zinc-500">{p.category}</div>
                    </div>
                    <Badge variant={p.status === 'Completed' ? 'success' : 'accent'}>{p.status}</Badge>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Pinned Notes & Favorite Resources</h3>
                <button onClick={() => navigate('notes')} className="text-xs text-[var(--nexus-accent)] cursor-pointer">
                  Notes
                </button>
              </div>
              <div className="space-y-2">
                {data.pinned_notes.map((n) => (
                  <button
                    key={n.id}
                    onClick={() => navigate('notes', n.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-left cursor-pointer"
                  >
                    <span className="text-xs font-medium truncate">{n.title}</span>
                    <Badge variant="outline">{n.category}</Badge>
                  </button>
                ))}
                {data.favorite_resources.map((r) => (
                  <a
                    key={r.id}
                    href={r.url || '#'}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                  >
                    <span className="text-xs font-medium truncate">{r.title}</span>
                    <Badge>{r.resource_type}</Badge>
                  </a>
                ))}
                {data.pinned_notes.length === 0 && data.favorite_resources.length === 0 && (
                  <p className="text-xs text-zinc-500 py-4 text-center">Pin notes or favorite resources for quick access.</p>
                )}
              </div>
            </Card>

            <Card className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Recent Files & Certificates</h3>
                <button onClick={() => navigate('vault')} className="text-xs text-[var(--nexus-accent)] cursor-pointer">
                  Vault
                </button>
              </div>
              <div className="space-y-2">
                {data.recent_files.map((f) => (
                  <button
                    key={f.id}
                    onClick={() => navigate('vault', f.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-left cursor-pointer"
                  >
                    <span className="text-xs font-medium truncate">{f.original_name}</span>
                    <span className="text-[11px] text-zinc-500 shrink-0">{formatBytes(f.size_bytes)}</span>
                  </button>
                ))}
                {data.recent_certificates.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => navigate('certificates', c.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-left cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{c.name}</div>
                      <div className="text-[11px] text-zinc-500">{c.issuer}</div>
                    </div>
                    <Award className="w-3.5 h-3.5 text-[var(--nexus-accent)] shrink-0" />
                  </button>
                ))}
                {data.recent_files.length === 0 && data.recent_certificates.length === 0 && (
                  <p className="text-xs text-zinc-500 py-4 text-center">No uploaded files or certificates yet.</p>
                )}
              </div>
            </Card>
          </div>
        );

      case 'activity':
        return (
          <Card key="activity" className="p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <Clock className="w-4 h-4 text-[var(--nexus-accent)]" /> Activity Timeline
              </h2>
              <button onClick={() => navigate('timeline')} className="text-xs text-[var(--nexus-accent)] cursor-pointer">
                Personal Milestones →
              </button>
            </div>
            <div className="space-y-2">
              {data.activities.map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-4 py-2 border-b last:border-none border-zinc-100 dark:border-white/[0.05] text-xs"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Badge variant="outline" className="capitalize shrink-0">{a.entity_type}</Badge>
                    <span className="text-zinc-500 shrink-0">{a.action}</span>
                    <span className="font-medium truncate">{a.entity_title}</span>
                  </div>
                  <span className="text-[11px] text-zinc-400 shrink-0">{formatDate(a.created_at)}</span>
                </div>
              ))}
            </div>
          </Card>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-5">
      {layout.filter((s) => s.visible).map((s) => renderSection(s.id))}

      <Modal
        open={layoutOpen}
        onClose={() => setLayoutOpen(false)}
        title="Customize Dashboard Layout"
        subtitle="Reorder or hide dashboard sections"
        maxWidth="max-w-md"
      >
        <div className="space-y-2">
          {layout.map((sec, idx) => (
            <div
              key={sec.id}
              className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-white/[0.03]"
            >
              <div className="flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-zinc-400" />
                <span className="text-sm font-medium">{sec.label}</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => moveSection(idx, -1)}
                  disabled={idx === 0}
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => moveSection(idx, 1)}
                  disabled={idx === layout.length - 1}
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-white/10 disabled:opacity-30 cursor-pointer"
                >
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => toggleSection(sec.id)}
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-white/10 cursor-pointer"
                >
                  {sec.visible ? <Eye className="w-3.5 h-3.5 text-[var(--nexus-accent)]" /> : <EyeOff className="w-3.5 h-3.5 text-zinc-400" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      </Modal>
    </div>
  );
}
