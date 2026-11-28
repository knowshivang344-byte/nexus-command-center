import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Clock, ExternalLink, Pencil, Plus, Search, Star, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, getFaviconUrl } from '../lib/api';
import {
  type Project,
  RESOURCE_CATEGORIES,
  RESOURCE_TYPES,
  type Resource,
  type Skill,
} from '../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  TagInput,
  Textarea,
} from '../components/ui/UIPrimitives';

const EMPTY_RES = {
  title: '',
  url: '',
  description: '',
  category: RESOURCE_CATEGORIES[0],
  tags: [] as string[],
  resource_type: RESOURCE_TYPES[0],
  related_skill_id: '' as string | null,
  related_project_id: '' as string | null,
  notes: '',
  is_favorite: false,
  status: 'To Learn' as Resource['status'],
};

export function ResourcesView() {
  const { notify, confirmAction } = useNexus();
  const [resources, setResources] = useState<Resource[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [favOnly, setFavOnly] = useState(false);
  const [recentOnly, setRecentOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_RES);

  const load = async () => {
    try {
      const [r, s, p] = await Promise.all([
        apiFetch<Resource[]>('/api/resources'),
        apiFetch<Skill[]>('/api/skills'),
        apiFetch<Project[]>('/api/projects'),
      ]);
      setResources(r);
      setSkills(s);
      setProjects(p);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load resources', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    let list = resources.filter((r) => {
      if (favOnly && !r.is_favorite) return false;
      if (recentOnly && !r.last_opened_at) return false;
      if (catFilter !== 'All' && r.category !== catFilter) return false;
      if (typeFilter !== 'All' && r.resource_type !== typeFilter) return false;
      if (statusFilter !== 'All' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          r.title.toLowerCase().includes(q) ||
          r.url.toLowerCase().includes(q) ||
          r.description.toLowerCase().includes(q) ||
          r.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
    if (recentOnly) {
      list = list.slice().sort((a, b) => (b.last_opened_at || '').localeCompare(a.last_opened_at || ''));
    }
    return list;
  }, [resources, favOnly, recentOnly, catFilter, typeFilter, statusFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_RES);
    setModalOpen(true);
  };

  const openEdit = (r: Resource) => {
    setEditingId(r.id);
    setForm({
      title: r.title,
      url: r.url,
      description: r.description,
      category: r.category,
      tags: r.tags || [],
      resource_type: r.resource_type,
      related_skill_id: r.related_skill_id || '',
      related_project_id: r.related_project_id || '',
      notes: r.notes,
      is_favorite: r.is_favorite,
      status: r.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      related_skill_id: form.related_skill_id || null,
      related_project_id: form.related_project_id || null,
    };
    if (editingId) {
      await apiFetch(`/api/resources/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      notify('Resource updated');
    } else {
      await apiFetch('/api/resources', { method: 'POST', body: JSON.stringify(payload) });
      notify('Resource saved');
    }
    setModalOpen(false);
    load();
  };

  const toggleFav = async (r: Resource) => {
    await apiFetch(`/api/resources/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_favorite: !r.is_favorite }),
    });
    load();
  };

  const openResourceLink = async (r: Resource) => {
    await apiFetch(`/api/resources/${r.id}/open`, { method: 'POST' });
    load();
  };

  const handleDelete = (r: Resource) => {
    confirmAction({
      title: 'Delete Resource',
      description: `Remove "${r.title}" from your Resource Library?`,
      onConfirm: async () => {
        await apiFetch(`/api/resources/${r.id}`, { method: 'DELETE' });
        notify('Resource deleted');
        load();
      },
    });
  };

  const statusVariant = (st: Resource['status']) =>
    st === 'Completed' ? 'success' : st === 'Currently Learning' ? 'accent' : 'outline';

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Resource Library</h1>
          <p className="text-xs text-zinc-500">
            Bookmark documentation, labs, YouTube videos, GitHub repos, cheat sheets, and courses.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Save Resource
        </Button>
      </div>

      <Card className="p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search title, URL, tags..." className="pl-9" />
        </div>
        <Select className="w-40" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {RESOURCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select className="w-40" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
          <option value="All">All Types</option>
          {RESOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}
        </Select>
        <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          <option value="To Learn">To Learn</option>
          <option value="Currently Learning">Currently Learning</option>
          <option value="Completed">Completed</option>
        </Select>
        <Button size="sm" variant={favOnly ? 'primary' : 'secondary'} onClick={() => setFavOnly(!favOnly)}>
          <Star className="w-3.5 h-3.5" /> Favorites
        </Button>
        <Button size="sm" variant={recentOnly ? 'primary' : 'secondary'} onClick={() => setRecentOnly(!recentOnly)}>
          <Clock className="w-3.5 h-3.5" /> Recent
        </Button>
      </Card>

      {loading ? (
        <div className="h-44 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No resources saved yet"
          description="Paste any useful URL, lab, GitHub repo, or article to organize your learning materials."
          actionLabel="Save First Resource"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((r) => {
            const favicon = r.url ? getFaviconUrl(r.url) : null;
            return (
              <Card key={r.id} className="p-4 flex flex-col justify-between gap-3">
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2.5 min-w-0">
                      {favicon ? (
                        <img
                          src={favicon}
                          alt=""
                          className="w-7 h-7 rounded-lg bg-zinc-100 dark:bg-white/10 p-1 shrink-0"
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).style.display = 'none';
                          }}
                        />
                      ) : (
                        <div className="w-7 h-7 rounded-lg bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] flex items-center justify-center shrink-0">
                          <BookOpen className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <h3 className="text-sm font-semibold leading-snug line-clamp-2">{r.title}</h3>
                        <p className="text-[11px] text-zinc-500 truncate">{r.url}</p>
                      </div>
                    </div>
                    <button onClick={() => toggleFav(r)} className="p-1 cursor-pointer">
                      <Star className={`w-4 h-4 ${r.is_favorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
                    </button>
                  </div>

                  {r.description && <p className="text-xs text-zinc-500 line-clamp-2">{r.description}</p>}

                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="accent">{r.category}</Badge>
                    <Badge>{r.resource_type}</Badge>
                    <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                  </div>

                  {r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {r.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
                    </div>
                  )}
                </div>

                <div className="pt-2.5 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between">
                  {r.url ? (
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noreferrer"
                      onClick={() => openResourceLink(r)}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--nexus-accent)] hover:underline"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Open Resource
                    </a>
                  ) : (
                    <span className="text-xs text-zinc-400">No URL</span>
                  )}
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => openEdit(r)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(r)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Resource' : 'Save Resource'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Title">
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <Field label="URL">
            <Input value={form.url} onChange={(e) => setForm({ ...form, url: e.target.value })} placeholder="https://..." />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {RESOURCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Resource Type">
              <Select value={form.resource_type} onChange={(e) => setForm({ ...form, resource_type: e.target.value })}>
                {RESOURCE_TYPES.map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Completion Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Resource['status'] })}>
                <option value="To Learn">To Learn</option>
                <option value="Currently Learning">Currently Learning</option>
                <option value="Completed">Completed</option>
              </Select>
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Related Skill (optional)">
              <Select value={form.related_skill_id || ''} onChange={(e) => setForm({ ...form, related_skill_id: e.target.value || null })}>
                <option value="">None</option>
                {skills.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </Select>
            </Field>
            <Field label="Related Project (optional)">
              <Select value={form.related_project_id || ''} onChange={(e) => setForm({ ...form, related_project_id: e.target.value || null })}>
                <option value="">None</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Tags">
            <TagInput value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} />
          </Field>
          <Field label="Description">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="Personal Notes">
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Save Resource'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
