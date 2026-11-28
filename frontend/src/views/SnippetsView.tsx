import { useEffect, useMemo, useState } from 'react';
import { Copy, Pencil, Plus, Search, Star, Terminal, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch } from '../lib/api';
import type { Snippet } from '../types';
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

const SNIPPET_CATS = ['Nmap', 'Linux', 'Wazuh', 'Forensics', 'SQL', 'Python', 'Bash', 'Other'];

const EMPTY_SNIP = {
  title: '',
  language: 'bash',
  category: 'Nmap',
  code: '',
  description: '',
  tags: [] as string[],
  is_favorite: false,
};

export function SnippetsView() {
  const { notify, confirmAction } = useNexus();
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_SNIP);

  const load = async () => {
    try {
      setSnippets(await apiFetch<Snippet[]>('/api/snippets'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load snippets', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return snippets.filter((s) => {
      if (catFilter !== 'All' && s.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.title.toLowerCase().includes(q) ||
          s.code.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [snippets, catFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SNIP);
    setModalOpen(true);
  };

  const openEdit = (s: Snippet) => {
    setEditingId(s.id);
    setForm({
      title: s.title,
      language: s.language,
      category: s.category,
      code: s.code,
      description: s.description,
      tags: s.tags || [],
      is_favorite: s.is_favorite,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/snippets/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
      notify('Snippet updated');
    } else {
      await apiFetch('/api/snippets', { method: 'POST', body: JSON.stringify(form) });
      notify('Snippet saved');
    }
    setModalOpen(false);
    load();
  };

  const copyCode = (s: Snippet) => {
    navigator.clipboard.writeText(s.code);
    notify(`Copied "${s.title}" to clipboard`);
  };

  const toggleFav = async (s: Snippet) => {
    await apiFetch(`/api/snippets/${s.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_favorite: !s.is_favorite }),
    });
    load();
  };

  const handleDelete = (s: Snippet) => {
    confirmAction({
      title: 'Delete Snippet',
      description: `Delete "${s.title}" from your snippet vault?`,
      onConfirm: async () => {
        await apiFetch(`/api/snippets/${s.id}`, { method: 'DELETE' });
        notify('Snippet deleted');
        load();
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Technical Snippets & CLI Commands</h1>
          <p className="text-xs text-zinc-500">
            Instant copy-ready library for Nmap scans, Linux one-liners, Wazuh rules, Volatility, and SQL.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Snippet
        </Button>
      </div>

      <Card className="p-3 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search commands or scripts..." className="pl-9" />
        </div>
        <Select className="w-40" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {SNIPPET_CATS.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </Card>

      {loading ? (
        <div className="h-40 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Terminal}
          title="No snippets found"
          description="Save your frequently used cybersecurity commands, SQL queries, and Python scripts."
          actionLabel="Add Snippet"
          onAction={openCreate}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((s) => (
            <Card key={s.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1">
                      <Badge variant="accent">{s.category}</Badge>
                      <Badge variant="outline">{s.language}</Badge>
                    </div>
                    <h3 className="text-sm font-semibold">{s.title}</h3>
                  </div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => toggleFav(s)} className="p-1 cursor-pointer">
                      <Star className={`w-4 h-4 ${s.is_favorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
                    </button>
                    <Button size="sm" variant="secondary" onClick={() => copyCode(s)}>
                      <Copy className="w-3.5 h-3.5" /> Copy
                    </Button>
                  </div>
                </div>

                <pre className="p-3 rounded-xl bg-zinc-950 text-zinc-100 font-mono text-xs overflow-x-auto border border-white/[0.08]">
                  <code>{s.code}</code>
                </pre>

                {s.description && <p className="text-xs text-zinc-500">{s.description}</p>}
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                <div className="flex flex-wrap gap-1">
                  {s.tags.map((t) => <Badge key={t} variant="outline">#{t}</Badge>)}
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(s)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(s)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Snippet' : 'Add Snippet'} maxWidth="max-w-xl">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Title">
            <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {SNIPPET_CATS.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Language">
              <Input value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value })} />
            </Field>
          </div>
          <Field label="Command / Code">
            <Textarea rows={5} required className="font-mono text-xs" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          </Field>
          <Field label="Description">
            <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </Field>
          <Field label="Tags">
            <TagInput value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Save Snippet'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
