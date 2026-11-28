import { useEffect, useMemo, useState } from 'react';
import { Cpu, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch } from '../lib/api';
import { SKILL_CATEGORIES, type Skill } from '../types';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  Select,
  Textarea,
} from '../components/ui/UIPrimitives';

const LEARNING_STATUSES = ['Not Started', 'Learning', 'Practicing', 'Proficient', 'Mastered'];

const EMPTY_SKILL = {
  name: '',
  category: SKILL_CATEGORIES[0],
  proficiency: 40,
  learning_status: 'Learning',
  notes: '',
};

export function SkillsView() {
  const { notify, confirmAction } = useNexus();
  const [skills, setSkills] = useState<Skill[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_SKILL);

  const load = async () => {
    try {
      setSkills(await apiFetch<Skill[]>('/api/skills'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load skills', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return skills.filter((s) => {
      if (catFilter !== 'All' && s.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.notes.toLowerCase().includes(q);
      }
      return true;
    });
  }, [skills, catFilter, search]);

  const grouped = useMemo(() => {
    const map: Record<string, Skill[]> = {};
    filtered.forEach((s) => {
      if (!map[s.category]) map[s.category] = [];
      map[s.category].push(s);
    });
    return map;
  }, [filtered]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_SKILL);
    setModalOpen(true);
  };

  const openEdit = (s: Skill) => {
    setEditingId(s.id);
    setForm({
      name: s.name,
      category: s.category,
      proficiency: s.proficiency,
      learning_status: s.learning_status,
      notes: s.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/skills/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
      notify('Skill updated');
    } else {
      await apiFetch('/api/skills', { method: 'POST', body: JSON.stringify(form) });
      notify('Skill added');
    }
    setModalOpen(false);
    load();
  };

  const handleDelete = (s: Skill) => {
    confirmAction({
      title: 'Delete Skill',
      description: `Remove "${s.name}" from your skills database?`,
      onConfirm: async () => {
        await apiFetch(`/api/skills/${s.id}`, { method: 'DELETE' });
        notify('Skill deleted');
        load();
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Skills Database</h1>
          <p className="text-xs text-zinc-500">
            Track manual proficiency levels, learning status, and notes across security, programming, and tools.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Skill
        </Button>
      </div>

      <Card className="p-3 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search skills..." className="pl-9" />
        </div>
        <Select className="w-44" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {SKILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
      </Card>

      {loading ? (
        <div className="h-48 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Cpu}
          title="No skills found"
          description="Add technical skills to manually track proficiency and link projects or learning resources."
          actionLabel="Add Skill"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([category, items]) => (
            <div key={category} className="space-y-3">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold">{category}</h2>
                <Badge>{items.length}</Badge>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {items.map((s) => (
                  <Card key={s.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-sm font-semibold">{s.name}</h3>
                        <Badge variant="outline" className="mt-1">{s.learning_status}</Badge>
                      </div>
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-mono font-semibold text-[var(--nexus-accent)]">
                          {s.proficiency}%
                        </span>
                        <Button size="sm" variant="ghost" onClick={() => openEdit(s)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => handleDelete(s)}>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>

                    <div className="h-2 rounded-full bg-zinc-200 dark:bg-white/[0.08] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[var(--nexus-accent)] transition-all"
                        style={{ width: `${Math.min(100, Math.max(0, s.proficiency))}%` }}
                      />
                    </div>

                    {s.notes && <p className="text-xs text-zinc-500 line-clamp-2">{s.notes}</p>}
                  </Card>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Skill' : 'Add Skill'}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Field label="Skill Name">
            <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {SKILL_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Learning Status">
              <Select value={form.learning_status} onChange={(e) => setForm({ ...form, learning_status: e.target.value })}>
                {LEARNING_STATUSES.map((st) => <option key={st}>{st}</option>)}
              </Select>
            </Field>
          </div>
          <Field label={`Manual Proficiency (${form.proficiency}%)`}>
            <input
              type="range"
              min={0}
              max={100}
              value={form.proficiency}
              onChange={(e) => setForm({ ...form, proficiency: Number(e.target.value) })}
              className="w-full accent-[var(--nexus-accent)]"
            />
          </Field>
          <Field label="Personal Notes">
            <Textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Skill'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
