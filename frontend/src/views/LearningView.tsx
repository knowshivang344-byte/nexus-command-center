import { useEffect, useState } from 'react';
import { CheckCircle2, Circle, Clock, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate } from '../lib/api';
import type { Certificate, LearningPath, LearningTopic, Project, Resource } from '../types';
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

export function LearningView() {
  const { notify, confirmAction } = useNexus();
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [resources, setResources] = useState<Resource[]>([]);
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedPathId, setSelectedPathId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [pathModalOpen, setPathModalOpen] = useState(false);
  const [newPathTitle, setNewPathTitle] = useState('');
  const [newPathCat, setNewPathCat] = useState('Cybersecurity');
  const [newPathDesc, setNewPathDesc] = useState('');
  const [newPathDate, setNewPathDate] = useState('');

  const [newTopicTitle, setNewTopicTitle] = useState('');
  const [editingTopic, setEditingTopic] = useState<LearningTopic | null>(null);

  const load = async () => {
    try {
      const [lp, res, ce, pr] = await Promise.all([
        apiFetch<LearningPath[]>('/api/learning-paths'),
        apiFetch<Resource[]>('/api/resources'),
        apiFetch<Certificate[]>('/api/certificates'),
        apiFetch<Project[]>('/api/projects'),
      ]);
      setPaths(lp);
      setResources(res);
      setCerts(ce);
      setProjects(pr);
      if (!selectedPathId && lp[0]) setSelectedPathId(lp[0].id);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load learning paths', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const activePath = paths.find((p) => p.id === selectedPathId) || null;

  const getProgress = (p: LearningPath) => {
    if (!p.topics.length) return 0;
    const done = p.topics.filter((t) => t.status === 'Completed').length;
    return Math.round((done / p.topics.length) * 100);
  };

  const createPath = async (e: React.FormEvent) => {
    e.preventDefault();
    const created = await apiFetch<LearningPath>('/api/learning-paths', {
      method: 'POST',
      body: JSON.stringify({
        title: newPathTitle,
        category: newPathCat,
        description: newPathDesc,
        target_date: newPathDate || null,
      }),
    });
    setPathModalOpen(false);
    setNewPathTitle('');
    setNewPathDesc('');
    setNewPathDate('');
    setSelectedPathId(created.id);
    notify('Learning path created');
    load();
  };

  const deletePath = (p: LearningPath) => {
    confirmAction({
      title: 'Delete Learning Path',
      description: `Delete "${p.title}" and all its topics?`,
      onConfirm: async () => {
        await apiFetch(`/api/learning-paths/${p.id}`, { method: 'DELETE' });
        if (selectedPathId === p.id) setSelectedPathId(null);
        notify('Learning path deleted');
        load();
      },
    });
  };

  const addTopic = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePath || !newTopicTitle.trim()) return;
    await apiFetch('/api/learning-topics', {
      method: 'POST',
      body: JSON.stringify({
        path_id: activePath.id,
        title: newTopicTitle.trim(),
        status: 'Not Started',
        sort_order: activePath.topics.length,
      }),
    });
    setNewTopicTitle('');
    notify('Topic added');
    load();
  };

  const updateTopicStatus = async (topic: LearningTopic, status: LearningTopic['status']) => {
    await apiFetch(`/api/learning-topics/${topic.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const saveTopicDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTopic) return;
    await apiFetch(`/api/learning-topics/${editingTopic.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        title: editingTopic.title,
        status: editingTopic.status,
        notes: editingTopic.notes,
        target_date: editingTopic.target_date || null,
        certificate_id: editingTopic.certificate_id || null,
        project_id: editingTopic.project_id || null,
        resource_ids: editingTopic.resource_ids,
      }),
    });
    setEditingTopic(null);
    notify('Topic updated');
    load();
  };

  const deleteTopic = async (topicId: string) => {
    await apiFetch(`/api/learning-topics/${topicId}`, { method: 'DELETE' });
    notify('Topic removed');
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Learning Tracker</h1>
          <p className="text-xs text-zinc-500">
            Track structured learning paths, subtopics, target dates, and completed milestones.
          </p>
        </div>
        <Button onClick={() => setPathModalOpen(true)}>
          <Plus className="w-4 h-4" /> New Learning Path
        </Button>
      </div>

      {loading ? (
        <div className="h-48 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : paths.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="No learning paths"
          description="Create a learning roadmap to track topics and link study resources."
          actionLabel="Create Learning Path"
          onAction={() => setPathModalOpen(true)}
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Paths List */}
          <div className="lg:col-span-4 space-y-2.5">
            {paths.map((p) => {
              const pct = getProgress(p);
              const active = selectedPathId === p.id;
              return (
                <Card
                  key={p.id}
                  onClick={() => setSelectedPathId(p.id)}
                  className={`p-4 space-y-2 ${active ? 'border-[var(--nexus-accent)]/60 bg-[var(--nexus-accent-soft)]/25' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-semibold">{p.title}</h3>
                      <span className="text-[11px] text-zinc-500">{p.category} · {p.topics.length} topics</span>
                    </div>
                    <span className="text-xs font-mono font-semibold text-[var(--nexus-accent)]">{pct}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-zinc-200 dark:bg-white/[0.08] overflow-hidden">
                    <div className="h-full bg-[var(--nexus-accent)] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Active Path Detail */}
          <div className="lg:col-span-8">
            {activePath && (
              <Card className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-zinc-200 dark:border-white/[0.08]">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-lg font-bold">{activePath.title}</h2>
                      <Badge variant="accent">{activePath.category}</Badge>
                    </div>
                    <p className="text-xs text-zinc-500 mt-1">{activePath.description}</p>
                    {activePath.target_date && (
                      <p className="text-[11px] text-zinc-400 mt-1">Target: {formatDate(activePath.target_date)}</p>
                    )}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => deletePath(activePath)}>
                    <Trash2 className="w-4 h-4 text-rose-500" />
                  </Button>
                </div>

                <form onSubmit={addTopic} className="flex gap-2">
                  <Input
                    value={newTopicTitle}
                    onChange={(e) => setNewTopicTitle(e.target.value)}
                    placeholder="Add new topic or subtopic to this path..."
                  />
                  <Button type="submit">
                    <Plus className="w-4 h-4" /> Add
                  </Button>
                </form>

                <div className="space-y-2">
                  {activePath.topics.map((t) => (
                    <div
                      key={t.id}
                      className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl border border-zinc-200/80 dark:border-white/[0.07] bg-zinc-50/60 dark:bg-white/[0.02]"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        {t.status === 'Completed' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                        ) : t.status === 'Learning' ? (
                          <Clock className="w-4 h-4 text-[var(--nexus-accent)] shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                        )}
                        <div className="min-w-0">
                          <div
                            onClick={() => setEditingTopic(t)}
                            className={`text-sm font-medium cursor-pointer hover:underline ${
                              t.status === 'Completed' ? 'line-through text-zinc-400' : ''
                            }`}
                          >
                            {t.title}
                          </div>
                          {t.completed_at && (
                            <div className="text-[10px] text-emerald-500">Completed {formatDate(t.completed_at)}</div>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <Select
                          className="w-36 text-xs py-1"
                          value={t.status}
                          onChange={(e) => updateTopicStatus(t, e.target.value as LearningTopic['status'])}
                        >
                          <option value="Not Started">Not Started</option>
                          <option value="Learning">Learning</option>
                          <option value="Completed">Completed</option>
                        </Select>
                        <Button size="sm" variant="secondary" onClick={() => setEditingTopic(t)}>
                          Notes
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteTopic(t.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}
          </div>
        </div>
      )}

      {/* New Path Modal */}
      <Modal open={pathModalOpen} onClose={() => setPathModalOpen(false)} title="Create Learning Path" maxWidth="max-w-lg">
        <form onSubmit={createPath} className="space-y-3">
          <Field label="Path Title">
            <Input required value={newPathTitle} onChange={(e) => setNewPathTitle(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Input value={newPathCat} onChange={(e) => setNewPathCat(e.target.value)} />
            </Field>
            <Field label="Target Completion Date">
              <Input type="date" value={newPathDate} onChange={(e) => setNewPathDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Description">
            <Textarea rows={2} value={newPathDesc} onChange={(e) => setNewPathDesc(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setPathModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Path</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Topic Modal */}
      <Modal open={!!editingTopic} onClose={() => setEditingTopic(null)} title="Topic Details & Links" maxWidth="max-w-lg">
        {editingTopic && (
          <form onSubmit={saveTopicDetails} className="space-y-3">
            <Field label="Topic Title">
              <Input required value={editingTopic.title} onChange={(e) => setEditingTopic({ ...editingTopic, title: e.target.value })} />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Status">
                <Select value={editingTopic.status} onChange={(e) => setEditingTopic({ ...editingTopic, status: e.target.value as LearningTopic['status'] })}>
                  <option value="Not Started">Not Started</option>
                  <option value="Learning">Learning</option>
                  <option value="Completed">Completed</option>
                </Select>
              </Field>
              <Field label="Target Date">
                <Input type="date" value={editingTopic.target_date || ''} onChange={(e) => setEditingTopic({ ...editingTopic, target_date: e.target.value })} />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Linked Certificate">
                <Select value={editingTopic.certificate_id || ''} onChange={(e) => setEditingTopic({ ...editingTopic, certificate_id: e.target.value || null })}>
                  <option value="">None</option>
                  {certs.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </Select>
              </Field>
              <Field label="Linked Project">
                <Select value={editingTopic.project_id || ''} onChange={(e) => setEditingTopic({ ...editingTopic, project_id: e.target.value || null })}>
                  <option value="">None</option>
                  {projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Attach Study Resource">
              <Select
                value=""
                onChange={(e) => {
                  const id = e.target.value;
                  if (id && !editingTopic.resource_ids.includes(id)) {
                    setEditingTopic({ ...editingTopic, resource_ids: [...editingTopic.resource_ids, id] });
                  }
                }}
              >
                <option value="">+ Link resource...</option>
                {resources.map((r) => <option key={r.id} value={r.id}>{r.title}</option>)}
              </Select>
              {editingTopic.resource_ids.length > 0 && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {editingTopic.resource_ids.map((rid) => {
                    const r = resources.find((item) => item.id === rid);
                    return r ? <Badge key={rid}>{r.title}</Badge> : null;
                  })}
                </div>
              )}
            </Field>
            <Field label="Study Notes">
              <Textarea rows={4} value={editingTopic.notes} onChange={(e) => setEditingTopic({ ...editingTopic, notes: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="secondary" onClick={() => setEditingTopic(null)}>Cancel</Button>
              <Button type="submit">Save Topic</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
