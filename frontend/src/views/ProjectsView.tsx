import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Calendar,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderKanban,
  GitBranch,
  Layers,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate, getFileDownloadUrl, getFilePreviewUrl, uploadToVault } from '../lib/api';
import {
  type Certificate,
  PROJECT_CATEGORIES,
  PROJECT_STATUSES,
  type Project,
  type Skill,
  type VaultFile,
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

const EMPTY_PROJECT = {
  name: '',
  category: PROJECT_CATEGORIES[0],
  short_description: '',
  detailed_description: '',
  problem_statement: '',
  proposed_solution: '',
  architecture: '',
  tech_stack: [] as string[],
  key_features: [] as string[],
  my_contribution: '',
  status: 'Planning',
  start_date: '',
  completion_date: '',
  github_url: '',
  live_url: '',
  docs_url: '',
  is_featured: false,
  personal_notes: '',
  future_improvements: '',
  related_certificate_ids: [] as string[],
  related_skill_ids: [] as string[],
};

export function ProjectsView() {
  const { notify, confirmAction, openFilePreview, focusEntityId, clearFocusEntity } = useNexus();
  const [projects, setProjects] = useState<Project[]>([]);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [vaultFiles, setVaultFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'cards' | 'timeline'>('cards');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_PROJECT);
  const [attType, setAttType] = useState<'document' | 'screenshot'>('document');
  const [linkFileId, setLinkFileId] = useState('');

  const load = async () => {
    try {
      const [p, s, c, f] = await Promise.all([
        apiFetch<Project[]>('/api/projects'),
        apiFetch<Skill[]>('/api/skills'),
        apiFetch<Certificate[]>('/api/certificates'),
        apiFetch<VaultFile[]>('/api/vault/files'),
      ]);
      setProjects(p);
      setSkills(s);
      setCerts(c);
      setVaultFiles(f);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load projects', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (focusEntityId && projects.some((p) => p.id === focusEntityId)) {
      setSelectedId(focusEntityId);
      clearFocusEntity();
    }
  }, [focusEntityId, projects]);

  const selectedProject = useMemo(
    () => projects.find((p) => p.id === selectedId) || null,
    [projects, selectedId]
  );

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      if (featuredOnly && !p.is_featured) return false;
      if (catFilter !== 'All' && p.category !== catFilter) return false;
      if (statusFilter !== 'All' && p.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          p.name.toLowerCase().includes(q) ||
          p.short_description.toLowerCase().includes(q) ||
          p.tech_stack.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [projects, featuredOnly, catFilter, statusFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_PROJECT);
    setModalOpen(true);
  };

  const openEdit = (p: Project) => {
    setEditingId(p.id);
    setForm({
      name: p.name,
      category: p.category,
      short_description: p.short_description,
      detailed_description: p.detailed_description,
      problem_statement: p.problem_statement,
      proposed_solution: p.proposed_solution,
      architecture: p.architecture,
      tech_stack: p.tech_stack || [],
      key_features: p.key_features || [],
      my_contribution: p.my_contribution,
      status: p.status,
      start_date: p.start_date || '',
      completion_date: p.completion_date || '',
      github_url: p.github_url,
      live_url: p.live_url,
      docs_url: p.docs_url,
      is_featured: p.is_featured,
      personal_notes: p.personal_notes,
      future_improvements: p.future_improvements,
      related_certificate_ids: p.related_certificate_ids || [],
      related_skill_ids: p.related_skill_ids || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      start_date: form.start_date || null,
      completion_date: form.completion_date || null,
    };
    try {
      if (editingId) {
        await apiFetch(`/api/projects/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Project updated');
      } else {
        const created = await apiFetch<Project>('/api/projects', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Project created');
        setSelectedId(created.id);
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const handleDelete = (p: Project) => {
    confirmAction({
      title: 'Delete Project',
      description: `Delete "${p.name}"? Attached files remain safe in your File Vault.`,
      onConfirm: async () => {
        await apiFetch(`/api/projects/${p.id}`, { method: 'DELETE' });
        if (selectedId === p.id) setSelectedId(null);
        notify('Project deleted');
        load();
      },
    });
  };

  const handleUploadAttachment = async (file: File) => {
    if (!selectedProject) return;
    try {
      const uploaded = await uploadToVault(file, {
        category: attType === 'screenshot' ? 'Images' : 'Project Documentation',
        description: `${selectedProject.name} (${attType})`,
      });
      await apiFetch(`/api/projects/${selectedProject.id}/attachments`, {
        method: 'POST',
        body: JSON.stringify({ file_id: uploaded.id, attachment_type: attType, caption: file.name }),
      });
      notify('Attachment added to project');
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Attachment upload failed', 'error');
    }
  };

  const handleLinkExistingFile = async () => {
    if (!selectedProject || !linkFileId) return;
    await apiFetch(`/api/projects/${selectedProject.id}/attachments`, {
      method: 'POST',
      body: JSON.stringify({ file_id: linkFileId, attachment_type: attType }),
    });
    setLinkFileId('');
    notify('Linked file from Vault');
    load();
  };

  const removeAttachment = async (attId: string) => {
    if (!selectedProject) return;
    await apiFetch(`/api/projects/${selectedProject.id}/attachments/${attId}`, { method: 'DELETE' });
    notify('Attachment unlinked');
    load();
  };

  const statusVariant = (status: string) => {
    if (status === 'Completed') return 'success';
    if (status === 'In Progress') return 'accent';
    if (status === 'On Hold') return 'warning';
    return 'outline';
  };

  // Dedicated Project Detail Page
  if (selectedProject) {
    const linkedSkills = skills.filter((s) => selectedProject.related_skill_ids.includes(s.id));
    const linkedCerts = certs.filter((c) => selectedProject.related_certificate_ids.includes(c.id));
    const screenshots = selectedProject.attachments.filter((a) => a.attachment_type === 'screenshot');
    const docs = selectedProject.attachments.filter((a) => a.attachment_type !== 'screenshot');

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => setSelectedId(null)}>
              <ArrowLeft className="w-4 h-4" /> All Projects
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold tracking-tight">{selectedProject.name}</h1>
                <Badge variant={statusVariant(selectedProject.status)}>{selectedProject.status}</Badge>
                <Badge>{selectedProject.category}</Badge>
              </div>
              <p className="text-xs text-zinc-500 mt-0.5">{selectedProject.short_description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {selectedProject.github_url && (
              <a
                href={selectedProject.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                <GitBranch className="w-3.5 h-3.5" /> GitHub
              </a>
            )}
            {selectedProject.live_url && (
              <a
                href={selectedProject.live_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Live Demo
              </a>
            )}
            <Button size="sm" onClick={() => openEdit(selectedProject)}>
              <Pencil className="w-3.5 h-3.5" /> Edit Project
            </Button>
            <Button size="sm" variant="danger" onClick={() => handleDelete(selectedProject)}>
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="lg:col-span-2 space-y-4">
            <Card className="p-5 space-y-4">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">Overview</h3>
                <p className="text-sm text-zinc-700 dark:text-zinc-300 whitespace-pre-wrap">
                  {selectedProject.detailed_description || 'No detailed description added yet.'}
                </p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Problem Statement</h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                    {selectedProject.problem_statement || '—'}
                  </p>
                </div>
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1">Proposed Solution</h4>
                  <p className="text-xs text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap">
                    {selectedProject.proposed_solution || '—'}
                  </p>
                </div>
              </div>
            </Card>

            {/* Architecture (17E) */}
            <Card className="p-5 space-y-2">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Layers className="w-4 h-4 text-[var(--nexus-accent)]" /> System Architecture
              </h3>
              <pre className="p-3.5 rounded-xl bg-zinc-950 text-zinc-200 font-mono text-xs overflow-x-auto border border-white/[0.08] whitespace-pre-wrap">
                {selectedProject.architecture || 'Document components, data flow, and security boundaries here.'}
              </pre>
            </Card>

            <Card className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">Project Documents & Screenshots</h3>
                <div className="flex flex-wrap items-center gap-2">
                  <Select
                    className="w-32 text-xs py-1"
                    value={attType}
                    onChange={(e) => setAttType(e.target.value as 'document' | 'screenshot')}
                  >
                    <option value="document">Document / PDF</option>
                    <option value="screenshot">Screenshot</option>
                  </Select>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--nexus-accent)] text-white cursor-pointer">
                    <Upload className="w-3.5 h-3.5" /> Upload
                    <input
                      type="file"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAttachment(f);
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex gap-2">
                <Select value={linkFileId} onChange={(e) => setLinkFileId(e.target.value)} className="text-xs">
                  <option value="">Link an existing file from File Vault...</option>
                  {vaultFiles.map((vf) => (
                    <option key={vf.id} value={vf.id}>{vf.original_name} ({vf.category})</option>
                  ))}
                </Select>
                <Button size="sm" variant="secondary" onClick={handleLinkExistingFile} disabled={!linkFileId}>
                  Link
                </Button>
              </div>

              {screenshots.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2">
                  {screenshots.map((att) =>
                    att.file ? (
                      <div key={att.id} className="group relative rounded-xl overflow-hidden border border-zinc-200 dark:border-white/10">
                        <img
                          src={getFilePreviewUrl(att.file.id)}
                          alt={att.file.original_name}
                          onClick={() => openFilePreview(att.file)}
                          className="w-full h-32 object-cover cursor-pointer"
                        />
                        <button
                          onClick={() => removeAttachment(att.id)}
                          className="absolute top-1.5 right-1.5 p-1 rounded-md bg-black/70 text-white opacity-0 group-hover:opacity-100 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    ) : null
                  )}
                </div>
              )}

              <div className="space-y-2 pt-1">
                {docs.map((att) =>
                  att.file ? (
                    <div
                      key={att.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-zinc-50 dark:bg-white/[0.03] text-xs"
                    >
                      <span className="flex items-center gap-2 font-medium truncate">
                        <FileText className="w-3.5 h-3.5 text-[var(--nexus-accent)]" />
                        {att.file.original_name}
                      </span>
                      <div className="flex items-center gap-1">
                        <Button size="sm" variant="ghost" onClick={() => openFilePreview(att.file)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <a href={getFileDownloadUrl(att.file.id)} download={att.file.original_name} className="p-1.5">
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <Button size="sm" variant="ghost" onClick={() => removeAttachment(att.id)}>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                      </div>
                    </div>
                  ) : null
                )}
                {selectedProject.attachments.length === 0 && (
                  <p className="text-xs text-zinc-500 py-3 text-center">No files or screenshots attached yet.</p>
                )}
              </div>
            </Card>
          </div>

          <div className="space-y-4">
            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold">Metadata & Stack</h3>
              <div className="text-xs space-y-2">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Start Date</span>
                  <span>{formatDate(selectedProject.start_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Completion Date</span>
                  <span>{formatDate(selectedProject.completion_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Docs URL</span>
                  {selectedProject.docs_url ? (
                    <a href={selectedProject.docs_url} target="_blank" rel="noreferrer" className="text-[var(--nexus-accent)] hover:underline">
                      Open Docs
                    </a>
                  ) : (
                    <span>—</span>
                  )}
                </div>
              </div>
              <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                <div className="text-xs text-zinc-500 mb-1.5">Technology Stack</div>
                <div className="flex flex-wrap gap-1.5">
                  {selectedProject.tech_stack.map((t) => <Badge key={t} variant="accent">{t}</Badge>)}
                </div>
              </div>
              {selectedProject.key_features.length > 0 && (
                <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                  <div className="text-xs text-zinc-500 mb-1.5">Key Features</div>
                  <ul className="list-disc ml-4 space-y-1 text-xs text-zinc-600 dark:text-zinc-300">
                    {selectedProject.key_features.map((f, i) => <li key={i}>{f}</li>)}
                  </ul>
                </div>
              )}
            </Card>

            <Card className="p-5 space-y-3">
              <h3 className="text-sm font-semibold">Contribution, Notes & Roadmap</h3>
              <div>
                <div className="text-[11px] uppercase text-zinc-400">My Contribution</div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 whitespace-pre-wrap">
                  {selectedProject.my_contribution || '—'}
                </p>
              </div>
              <div>
                <div className="text-[11px] uppercase text-zinc-400">Personal Notes</div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 whitespace-pre-wrap">
                  {selectedProject.personal_notes || '—'}
                </p>
              </div>
              <div>
                <div className="text-[11px] uppercase text-zinc-400">Future Improvements</div>
                <p className="text-xs text-zinc-600 dark:text-zinc-300 mt-0.5 whitespace-pre-wrap">
                  {selectedProject.future_improvements || '—'}
                </p>
              </div>
              {(linkedSkills.length > 0 || linkedCerts.length > 0) && (
                <div className="pt-2 border-t border-zinc-100 dark:border-white/[0.06] space-y-2">
                  {linkedSkills.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase text-zinc-400 mb-1">Related Skills</div>
                      <div className="flex flex-wrap gap-1">{linkedSkills.map((s) => <Badge key={s.id}>{s.name}</Badge>)}</div>
                    </div>
                  )}
                  {linkedCerts.length > 0 && (
                    <div>
                      <div className="text-[11px] uppercase text-zinc-400 mb-1">Related Certificates</div>
                      <div className="flex flex-wrap gap-1">{linkedCerts.map((c) => <Badge key={c.id} variant="outline">{c.name}</Badge>)}</div>
                    </div>
                  )}
                </div>
              )}
            </Card>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Projects Workspace</h1>
          <p className="text-xs text-zinc-500">
            Track engineering, DFIR, SOC, and ML projects from draft planning to completion.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/[0.08] p-0.5 text-xs">
            <button
              onClick={() => setViewMode('cards')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${viewMode === 'cards' ? 'bg-zinc-200 dark:bg-white/10 font-medium' : 'text-zinc-500'}`}
            >
              Cards
            </button>
            <button
              onClick={() => setViewMode('timeline')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${viewMode === 'timeline' ? 'bg-zinc-200 dark:bg-white/10 font-medium' : 'text-zinc-500'}`}
            >
              Timeline
            </button>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> New Project
          </Button>
        </div>
      </div>

      <Card className="p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search projects or tech stack..."
            className="pl-9"
          />
        </div>
        <Select className="w-44" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select className="w-36" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Statuses</option>
          {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
        </Select>
        <Button variant={featuredOnly ? 'primary' : 'secondary'} size="sm" onClick={() => setFeaturedOnly(!featuredOnly)}>
          <Star className="w-3.5 h-3.5" /> Featured
        </Button>
      </Card>

      {loading ? (
        <div className="h-48 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No matching projects"
          description="Create a project record to track architecture, stack, documents, and milestones."
          actionLabel="Create Project"
          onAction={openCreate}
        />
      ) : viewMode === 'timeline' ? (
        <Card className="p-5 space-y-4">
          {filtered
            .slice()
            .sort((a, b) => (b.start_date || b.created_at).localeCompare(a.start_date || a.created_at))
            .map((p) => (
              <div
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                className="flex items-start gap-4 pl-4 border-l-2 border-[var(--nexus-accent)]/50 cursor-pointer hover:bg-zinc-50 dark:hover:bg-white/[0.02] p-2 rounded-r-lg"
              >
                <div className="min-w-[100px] text-xs text-zinc-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {p.start_date ? formatDate(p.start_date) : 'Draft'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{p.name}</span>
                    <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                    <Badge>{p.category}</Badge>
                  </div>
                  <p className="text-xs text-zinc-500 mt-1">{p.short_description}</p>
                </div>
              </div>
            ))}
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((p) => (
            <Card key={p.id} onClick={() => setSelectedId(p.id)} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <Badge variant={statusVariant(p.status)}>{p.status}</Badge>
                      <Badge>{p.category}</Badge>
                    </div>
                    <h3 className="text-base font-semibold">{p.name}</h3>
                  </div>
                  {p.is_featured && <Star className="w-4 h-4 fill-amber-400 text-amber-400 shrink-0" />}
                </div>
                <p className="text-xs text-zinc-500 line-clamp-2">{p.short_description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {p.tech_stack.slice(0, 5).map((t) => (
                    <Badge key={t} variant="outline">{t}</Badge>
                  ))}
                </div>
              </div>

              <div
                onClick={(e) => e.stopPropagation()}
                className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between text-xs"
              >
                <span className="text-zinc-400">{p.attachments.length} attachment(s)</span>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(p)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(p)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Edit / Create Project Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? `Edit ${form.name}` : 'Create Project'}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Project Name">
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {PROJECT_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
          </div>

          <Field label="Short Description">
            <Input value={form.short_description} onChange={(e) => setForm({ ...form, short_description: e.target.value })} />
          </Field>

          <Field label="Detailed Description">
            <Textarea rows={3} value={form.detailed_description} onChange={(e) => setForm({ ...form, detailed_description: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Problem Statement">
              <Textarea rows={2} value={form.problem_statement} onChange={(e) => setForm({ ...form, problem_statement: e.target.value })} />
            </Field>
            <Field label="Proposed Solution">
              <Textarea rows={2} value={form.proposed_solution} onChange={(e) => setForm({ ...form, proposed_solution: e.target.value })} />
            </Field>
          </div>

          <Field label="Architecture Overview">
            <Textarea rows={2} className="font-mono text-xs" value={form.architecture} onChange={(e) => setForm({ ...form, architecture: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Technology Stack">
              <TagInput value={form.tech_stack} onChange={(v) => setForm({ ...form, tech_stack: v })} />
            </Field>
            <Field label="Key Features">
              <TagInput value={form.key_features} onChange={(v) => setForm({ ...form, key_features: v })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="GitHub URL">
              <Input value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} placeholder="https://github.com/..." />
            </Field>
            <Field label="Live Deployment URL">
              <Input value={form.live_url} onChange={(e) => setForm({ ...form, live_url: e.target.value })} />
            </Field>
            <Field label="Documentation URL">
              <Input value={form.docs_url} onChange={(e) => setForm({ ...form, docs_url: e.target.value })} />
            </Field>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <Field label="Start Date">
              <Input type="date" value={form.start_date} onChange={(e) => setForm({ ...form, start_date: e.target.value })} />
            </Field>
            <Field label="Completion Date">
              <Input type="date" value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} />
            </Field>
            <label className="flex items-center gap-2 text-xs font-medium pb-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_featured}
                onChange={(e) => setForm({ ...form, is_featured: e.target.checked })}
              />
              Mark as Featured Project
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="My Contribution">
              <Textarea rows={2} value={form.my_contribution} onChange={(e) => setForm({ ...form, my_contribution: e.target.value })} />
            </Field>
            <Field label="Personal Notes">
              <Textarea rows={2} value={form.personal_notes} onChange={(e) => setForm({ ...form, personal_notes: e.target.value })} />
            </Field>
            <Field label="Future Improvements">
              <Textarea rows={2} value={form.future_improvements} onChange={(e) => setForm({ ...form, future_improvements: e.target.value })} />
            </Field>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Create Project'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
