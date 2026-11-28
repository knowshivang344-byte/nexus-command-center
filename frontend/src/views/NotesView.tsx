import { useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Check,
  Eye,
  Pencil,
  Pin,
  Plus,
  Search,
  Star,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate } from '../lib/api';
import { NOTE_CATEGORIES, type Note, type Project, type Resource, type Skill } from '../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  TagInput,
} from '../components/ui/UIPrimitives';

export function NotesView() {
  const { notify, confirmAction, focusEntityId, clearFocusEntity } = useNexus();
  const [notes, setNotes] = useState<Note[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [mode, setMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  // Active editor buffer
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState(NOTE_CATEGORIES[0]);
  const [content, setContent] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [relProject, setRelProject] = useState<string>('');
  const [relSkill, setRelSkill] = useState<string>('');
  const [relResource, setRelResource] = useState<string>('');

  const dirtyRef = useRef(false);

  const load = async () => {
    try {
      const [n, p, s, r] = await Promise.all([
        apiFetch<Note[]>('/api/notes'),
        apiFetch<Project[]>('/api/projects'),
        apiFetch<Skill[]>('/api/skills'),
        apiFetch<Resource[]>('/api/resources'),
      ]);
      setNotes(n);
      setProjects(p);
      setSkills(s);
      setResources(r);
      if (n.length > 0 && !selectedId) {
        selectNote(n[0]);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load notes', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (focusEntityId && notes.length > 0) {
      const found = notes.find((n) => n.id === focusEntityId);
      if (found) {
        selectNote(found);
        clearFocusEntity();
      }
    }
  }, [focusEntityId, notes]);

  const selectNote = (n: Note) => {
    dirtyRef.current = false;
    setSelectedId(n.id);
    setTitle(n.title);
    setCategory(n.category);
    setContent(n.content);
    setTags(n.tags || []);
    setRelProject(n.related_project_id || '');
    setRelSkill(n.related_skill_id || '');
    setRelResource(n.related_resource_id || '');
    setSaveState('saved');
  };

  // Autosave with 600ms debounce
  useEffect(() => {
    if (!selectedId || !dirtyRef.current) return;
    setSaveState('saving');
    const timer = setTimeout(async () => {
      try {
        const updated = await apiFetch<Note>(`/api/notes/${selectedId}`, {
          method: 'PUT',
          body: JSON.stringify({
            title: title || 'Untitled Note',
            category,
            content,
            tags,
            related_project_id: relProject || null,
            related_skill_id: relSkill || null,
            related_resource_id: relResource || null,
          }),
        });
        setNotes((prev) => prev.map((n) => (n.id === updated.id ? updated : n)));
        setSaveState('saved');
        dirtyRef.current = false;
      } catch {
        // ignore transient autosave error
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [selectedId, title, category, content, tags, relProject, relSkill, relResource]);

  const createNote = async () => {
    const created = await apiFetch<Note>('/api/notes', {
      method: 'POST',
      body: JSON.stringify({
        title: 'Untitled Technical Note',
        category: catFilter !== 'All' ? catFilter : NOTE_CATEGORIES[0],
        content: '## Overview\n\nWrite your technical notes, commands, or walkthroughs here.\n',
      }),
    });
    setNotes((prev) => [created, ...prev]);
    selectNote(created);
    notify('Note created');
  };

  const toggleFlag = async (n: Note, field: 'is_pinned' | 'is_favorite') => {
    const updated = await apiFetch<Note>(`/api/notes/${n.id}`, {
      method: 'PUT',
      body: JSON.stringify({ [field]: !n[field] }),
    });
    setNotes((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const deleteNote = (n: Note) => {
    confirmAction({
      title: 'Delete Note',
      description: `Delete "${n.title}" permanently?`,
      onConfirm: async () => {
        await apiFetch(`/api/notes/${n.id}`, { method: 'DELETE' });
        const next = notes.filter((item) => item.id !== n.id);
        setNotes(next);
        if (selectedId === n.id) {
          if (next[0]) selectNote(next[0]);
          else setSelectedId(null);
        }
        notify('Note deleted');
      },
    });
  };

  const filtered = useMemo(() => {
    return notes.filter((n) => {
      if (catFilter !== 'All' && n.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          n.title.toLowerCase().includes(q) ||
          n.content.toLowerCase().includes(q) ||
          n.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [notes, catFilter, search]);

  const activeNote = notes.find((n) => n.id === selectedId) || null;

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Notes & Knowledge Base</h1>
          <p className="text-xs text-zinc-500">
            Markdown wiki with autosave, code blocks, tags, and cross-links to projects & skills.
          </p>
        </div>
        <Button onClick={createNote}>
          <Plus className="w-4 h-4" /> New Note
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[72vh]">
        {/* Left List */}
        <Card className="lg:col-span-4 p-3 flex flex-col gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-2.5" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Full-text search notes..." className="pl-8 text-xs" />
          </div>
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="text-xs">
            <option value="All">All Categories</option>
            {NOTE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </Select>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1 max-h-[60vh]">
            {loading ? (
              <div className="h-24 rounded-lg bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
            ) : filtered.length === 0 ? (
              <p className="text-xs text-zinc-500 text-center py-6">No matching notes.</p>
            ) : (
              filtered.map((n) => (
                <button
                  key={n.id}
                  onClick={() => selectNote(n)}
                  className={`w-full text-left p-2.5 rounded-xl border transition cursor-pointer ${
                    selectedId === n.id
                      ? 'border-[var(--nexus-accent)]/40 bg-[var(--nexus-accent-soft)]/60'
                      : 'border-transparent hover:bg-zinc-100 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{n.title}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      {n.is_pinned && <Pin className="w-3 h-3 text-[var(--nexus-accent)]" />}
                      {n.is_favorite && <Star className="w-3 h-3 fill-amber-400 text-amber-400" />}
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-zinc-500 mt-1">
                    <span>{n.category}</span>
                    <span>{formatDate(n.updated_at)}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </Card>

        {/* Right Editor / Preview */}
        <div className="lg:col-span-8">
          {!activeNote ? (
            <EmptyState
              icon={StickyNote}
              title="Select or create a note"
              description="Document Nmap commands, Wazuh rules, DSA patterns, or university notes with automatic saving."
              actionLabel="Create Note"
              onAction={createNote}
            />
          ) : (
            <Card className="p-4 flex flex-col gap-3 h-full">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-200 dark:border-white/[0.08]">
                <div className="flex items-center gap-2 text-xs text-zinc-500">
                  <span className="inline-flex items-center gap-1 text-emerald-500">
                    <Check className="w-3.5 h-3.5" />
                    {saveState === 'saving' ? 'Autosaving...' : 'Saved'}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/[0.08] p-0.5 text-xs">
                    <button
                      onClick={() => setMode('edit')}
                      className={`px-2 py-1 rounded-md cursor-pointer ${mode === 'edit' ? 'bg-zinc-200 dark:bg-white/10' : ''}`}
                    >
                      <Pencil className="w-3 h-3 inline mr-1" />Edit
                    </button>
                    <button
                      onClick={() => setMode('split')}
                      className={`px-2 py-1 rounded-md cursor-pointer ${mode === 'split' ? 'bg-zinc-200 dark:bg-white/10' : ''}`}
                    >
                      Split
                    </button>
                    <button
                      onClick={() => setMode('preview')}
                      className={`px-2 py-1 rounded-md cursor-pointer ${mode === 'preview' ? 'bg-zinc-200 dark:bg-white/10' : ''}`}
                    >
                      <Eye className="w-3 h-3 inline mr-1" />Preview
                    </button>
                  </div>
                  <Button size="sm" variant={activeNote.is_pinned ? 'primary' : 'ghost'} onClick={() => toggleFlag(activeNote, 'is_pinned')}>
                    <Pin className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => toggleFlag(activeNote, 'is_favorite')}>
                    <Star className={`w-3.5 h-3.5 ${activeNote.is_favorite ? 'fill-amber-400 text-amber-400' : ''}`} />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => deleteNote(activeNote)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <Input
                  value={title}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setTitle(e.target.value);
                  }}
                  className="sm:col-span-2 font-semibold"
                />
                <Select
                  value={category}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setCategory(e.target.value);
                  }}
                >
                  {NOTE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Select
                  className="text-xs"
                  value={relProject}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setRelProject(e.target.value);
                  }}
                >
                  <option value="">Link Project (optional)</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
                <Select
                  className="text-xs"
                  value={relSkill}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setRelSkill(e.target.value);
                  }}
                >
                  <option value="">Link Skill (optional)</option>
                  {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </Select>
                <Select
                  className="text-xs"
                  value={relResource}
                  onChange={(e) => {
                    dirtyRef.current = true;
                    setRelResource(e.target.value);
                  }}
                >
                  <option value="">Link Resource (optional)</option>
                  {resources.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
                </Select>
              </div>

              <TagInput
                value={tags}
                onChange={(v) => {
                  dirtyRef.current = true;
                  setTags(v);
                }}
                placeholder="Add note tags..."
              />

              <div className={`grid gap-3 flex-1 min-h-[340px] ${mode === 'split' ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
                {mode !== 'preview' && (
                  <textarea
                    value={content}
                    onChange={(e) => {
                      dirtyRef.current = true;
                      setContent(e.target.value);
                    }}
                    placeholder="Write Markdown here..."
                    className="w-full h-full min-h-[340px] rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50 dark:bg-[#0d0d10] p-3.5 font-mono text-xs leading-relaxed focus:outline-none focus:ring-2 focus:ring-[var(--nexus-accent)]/40 resize-none"
                  />
                )}
                {mode !== 'edit' && (
                  <div className="rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/50 dark:bg-[#0d0d10]/70 p-4 overflow-y-auto nexus-prose text-sm max-h-[480px]">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{content || '*Nothing written yet.*'}</ReactMarkdown>
                  </div>
                )}
              </div>

              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1 pt-1">
                  {tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}
                </div>
              )}
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
