import { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Eye,
  FileText,
  GitBranch,
  GitCompare,
  Pencil,
  Plus,
  Printer,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate, getFileDownloadUrl, uploadToVault } from '../lib/api';
import { RESUME_ROLES, type Resume, type VaultFile } from '../types';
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

const EMPTY_RESUME = {
  title: '',
  target_role: RESUME_ROLES[0],
  version: 'v1.0',
  upload_date: new Date().toISOString().slice(0, 10),
  file_id: '' as string | null,
  cover_letter_file_id: '' as string | null,
  cover_letter_text: '',
  description: '',
  relevant_skills: [] as string[],
  notes: '',
  tailored_jd: '',
  application_notes: '',
  status: 'Draft' as 'Draft' | 'Active' | 'Archived',
  is_primary: false,
};

export function ResumesView() {
  const { notify, confirmAction, openFilePreview, focusEntityId, clearFocusEntity } = useNexus();
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [vaultFiles, setVaultFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'vault' | 'builder'>('vault');

  const [roleFilter, setRoleFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_RESUME);

  const [compareOpen, setCompareOpen] = useState(false);
  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');

  // Resume Builder State (17G)
  const [builder, setBuilder] = useState({
    fullName: 'Shivang',
    headline: 'Cybersecurity & Digital Forensics | Systems Engineering',
    contact: 'email@example.com · GitHub · LinkedIn',
    summary: 'Focused on SOC operations, incident response, endpoint telemetry (Sysmon), and full-stack security tooling.',
    skills: 'Python, Java, Linux, Wazuh, Sysmon, Nmap, Wireshark, Digital Forensics, Git',
    projects: 'TRUVA-IR — AI-Powered Digital Forensics & Incident Response Platform\nSentinelEDR — Endpoint Detection & Response using Sysmon and ML\nWazuh SOC Lab — SIEM Deployment & Custom Detection Rules',
    education: 'B.Tech in Computer Science / Cybersecurity',
  });

  const load = async () => {
    try {
      const [r, f] = await Promise.all([
        apiFetch<Resume[]>('/api/resumes'),
        apiFetch<VaultFile[]>('/api/vault/files'),
      ]);
      setResumes(r);
      setVaultFiles(f);
      if (r.length >= 2 && !compareA) {
        setCompareA(r[0].id);
        setCompareB(r[1].id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load resumes', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (focusEntityId && resumes.length > 0) {
      const match = resumes.find((r) => r.id === focusEntityId);
      if (match) {
        openEdit(match);
        clearFocusEntity();
      }
    }
  }, [focusEntityId, resumes]);

  const primaryResumes = useMemo(() => resumes.filter((r) => r.is_primary), [resumes]);
  const filtered = useMemo(
    () =>
      resumes.filter((r) => {
        if (roleFilter !== 'All' && r.target_role !== roleFilter) return false;
        if (statusFilter !== 'All' && r.status !== statusFilter) return false;
        return true;
      }),
    [resumes, roleFilter, statusFilter]
  );

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_RESUME);
    setModalOpen(true);
  };

  const openEdit = (r: Resume) => {
    setEditingId(r.id);
    setForm({
      title: r.title,
      target_role: r.target_role,
      version: r.version,
      upload_date: r.upload_date || '',
      file_id: r.file_id || null,
      cover_letter_file_id: r.cover_letter_file_id || null,
      cover_letter_text: r.cover_letter_text || '',
      description: r.description || '',
      relevant_skills: r.relevant_skills || [],
      notes: r.notes || '',
      tailored_jd: r.tailored_jd || '',
      application_notes: r.application_notes || '',
      status: r.status,
      is_primary: r.is_primary,
    });
    setModalOpen(true);
  };

  const uploadResumeFile = async (file: File, target: 'resume' | 'cover') => {
    try {
      const vf = await uploadToVault(file, {
        category: target === 'resume' ? 'Resumes' : 'Cover Letters',
        description: form.title || file.name,
      });
      setVaultFiles((prev) => [vf, ...prev]);
      if (target === 'resume') setForm((f) => ({ ...f, file_id: vf.id }));
      else setForm((f) => ({ ...f, cover_letter_file_id: vf.id }));
      notify('File stored in Vault');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      upload_date: form.upload_date || null,
      file_id: form.file_id || null,
      cover_letter_file_id: form.cover_letter_file_id || null,
    };
    try {
      if (editingId) {
        await apiFetch(`/api/resumes/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
        notify('Resume updated');
      } else {
        await apiFetch('/api/resumes', { method: 'POST', body: JSON.stringify(payload) });
        notify('Resume created');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const branchNewVersion = async (r: Resume) => {
    const nextVer = window.prompt('Enter new version number (preserves older version):', `${r.version}-new`);
    if (!nextVer) return;
    await apiFetch(`/api/resumes/${r.id}/new-version?version=${encodeURIComponent(nextVer)}`, {
      method: 'POST',
    });
    notify(`Created version ${nextVer}`);
    load();
  };

  const setPrimary = async (r: Resume) => {
    await apiFetch(`/api/resumes/${r.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_primary: true }),
    });
    notify(`Marked as primary for ${r.target_role}`);
    load();
  };

  const handleDelete = (r: Resume) => {
    confirmAction({
      title: 'Delete Resume Version',
      description: `Delete "${r.title} (${r.version})"? Uploaded PDF/DOCX remains in File Vault.`,
      onConfirm: async () => {
        await apiFetch(`/api/resumes/${r.id}`, { method: 'DELETE' });
        notify('Resume deleted');
        load();
      },
    });
  };

  const resA = resumes.find((r) => r.id === compareA);
  const resB = resumes.find((r) => r.id === compareB);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Resume Command Center</h1>
          <p className="text-xs text-zinc-500">
            Organize role-specific resumes, maintain version history, preview PDFs, and store cover letters.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/[0.08] p-0.5 text-xs">
            <button
              onClick={() => setTab('vault')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${tab === 'vault' ? 'bg-zinc-200 dark:bg-white/10 font-medium' : 'text-zinc-500'}`}
            >
              Versions & History
            </button>
            <button
              onClick={() => setTab('builder')}
              className={`px-2.5 py-1 rounded-md cursor-pointer ${tab === 'builder' ? 'bg-zinc-200 dark:bg-white/10 font-medium' : 'text-zinc-500'}`}
            >
              Structured Builder
            </button>
          </div>
          {resumes.length >= 2 && (
            <Button variant="secondary" size="sm" onClick={() => setCompareOpen(true)}>
              <GitCompare className="w-4 h-4" /> Compare
            </Button>
          )}
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> Upload Resume
          </Button>
        </div>
      </div>

      {tab === 'builder' ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Reusable Resume Sections</h2>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  const md = `# ${builder.fullName}\n${builder.headline}\n${builder.contact}\n\n## Summary\n${builder.summary}\n\n## Skills\n${builder.skills}\n\n## Projects\n${builder.projects}\n\n## Education\n${builder.education}`;
                  navigator.clipboard.writeText(md);
                  notify('Copied structured resume Markdown');
                }}
              >
                <Copy className="w-3.5 h-3.5" /> Copy Markdown
              </Button>
            </div>
            <Field label="Full Name">
              <Input value={builder.fullName} onChange={(e) => setBuilder({ ...builder, fullName: e.target.value })} />
            </Field>
            <Field label="Headline">
              <Input value={builder.headline} onChange={(e) => setBuilder({ ...builder, headline: e.target.value })} />
            </Field>
            <Field label="Contact Line">
              <Input value={builder.contact} onChange={(e) => setBuilder({ ...builder, contact: e.target.value })} />
            </Field>
            <Field label="Summary">
              <Textarea rows={3} value={builder.summary} onChange={(e) => setBuilder({ ...builder, summary: e.target.value })} />
            </Field>
            <Field label="Skills">
              <Textarea rows={2} value={builder.skills} onChange={(e) => setBuilder({ ...builder, skills: e.target.value })} />
            </Field>
            <Field label="Projects">
              <Textarea rows={4} value={builder.projects} onChange={(e) => setBuilder({ ...builder, projects: e.target.value })} />
            </Field>
            <Field label="Education">
              <Textarea rows={2} value={builder.education} onChange={(e) => setBuilder({ ...builder, education: e.target.value })} />
            </Field>
          </Card>

          <Card className="p-6 bg-white text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-200 dark:border-white/10 pb-3">
              <div>
                <h2 className="text-lg font-bold">{builder.fullName}</h2>
                <p className="text-xs text-zinc-500">{builder.headline}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{builder.contact}</p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => window.print()}>
                <Printer className="w-3.5 h-3.5" /> Print / Save PDF
              </Button>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Summary</h3>
              <p className="text-xs mt-1 leading-relaxed">{builder.summary}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Technical Skills</h3>
              <p className="text-xs mt-1 leading-relaxed">{builder.skills}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Key Projects</h3>
              <p className="text-xs mt-1 whitespace-pre-wrap leading-relaxed">{builder.projects}</p>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-400">Education</h3>
              <p className="text-xs mt-1 whitespace-pre-wrap">{builder.education}</p>
            </div>
          </Card>
        </div>
      ) : (
        <>
          {/* Quick Access Area for Frequently Used / Primary Resumes */}
          {primaryResumes.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
                Primary Resumes (Quick Access)
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {primaryResumes.map((r) => (
                  <Card key={r.id} className="p-4 border-[var(--nexus-accent)]/30 bg-[var(--nexus-accent-soft)]/30 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400 shrink-0" />
                        <span className="text-sm font-semibold truncate">{r.title}</span>
                      </div>
                      <div className="text-xs text-zinc-500 mt-0.5">{r.target_role} · {r.version}</div>
                    </div>
                    <div className="flex items-center gap-1">
                      {r.file && (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => openFilePreview(r.file)}>
                            <Eye className="w-3.5 h-3.5" />
                          </Button>
                          <a href={getFileDownloadUrl(r.file.id)} download={r.file.original_name} className="p-1.5 rounded-lg border border-zinc-200 dark:border-white/10">
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}
                    </div>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <Card className="p-3 flex flex-wrap gap-3">
            <Select className="w-56" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="All">All Target Roles</option>
              {RESUME_ROLES.map((r) => <option key={r}>{r}</option>)}
            </Select>
            <Select className="w-40" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Draft">Draft</option>
              <option value="Archived">Archived</option>
            </Select>
          </Card>

          {loading ? (
            <div className="h-40 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
          ) : filtered.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No resumes uploaded yet"
              description="Upload PDF or DOCX resumes tailored for SOC Analyst, Cybersecurity, Software Developer, or custom roles."
              actionLabel="Upload First Resume"
              onAction={openCreate}
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered.map((r) => (
                <Card key={r.id} className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <Badge variant="accent">{r.target_role}</Badge>
                          <Badge variant="outline">{r.version}</Badge>
                          <Badge variant={r.status === 'Active' ? 'success' : 'default'}>{r.status}</Badge>
                          {r.is_primary && <Badge variant="warning">Primary</Badge>}
                        </div>
                        <h3 className="text-base font-semibold">{r.title}</h3>
                      </div>
                    </div>

                    {r.description && <p className="text-xs text-zinc-500">{r.description}</p>}
                    <div className="text-[11px] text-zinc-400">
                      Uploaded: {formatDate(r.upload_date || r.created_at)} · Updated: {formatDate(r.updated_at)}
                    </div>
                    {r.relevant_skills.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {r.relevant_skills.map((s) => <Badge key={s}>{s}</Badge>)}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {r.file && (
                        <>
                          <Button size="sm" variant="secondary" onClick={() => openFilePreview(r.file)}>
                            <Eye className="w-3.5 h-3.5" /> Preview PDF
                          </Button>
                          <a
                            href={getFileDownloadUrl(r.file.id)}
                            download={r.file.original_name}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-white/10 text-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </a>
                        </>
                      )}
                      {r.cover_letter_file && (
                        <Button size="sm" variant="ghost" onClick={() => openFilePreview(r.cover_letter_file)}>
                          Cover Letter
                        </Button>
                      )}
                    </div>
                    <div className="flex items-center gap-1">
                      {!r.is_primary && (
                        <Button size="sm" variant="ghost" title="Mark Primary for Role" onClick={() => setPrimary(r)}>
                          <Star className="w-3.5 h-3.5" />
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" title="Branch New Version" onClick={() => branchNewVersion(r)}>
                        <GitBranch className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => openEdit(r)}>
                        <Pencil className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => handleDelete(r)}>
                        <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Resume Version' : 'Add Resume Version'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Resume Title">
              <Input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. SOC Analyst Resume" />
            </Field>
            <Field label="Target Job Role">
              <Select value={form.target_role} onChange={(e) => setForm({ ...form, target_role: e.target.value })}>
                {RESUME_ROLES.map((r) => <option key={r}>{r}</option>)}
              </Select>
            </Field>
            <Field label="Version Number">
              <Input required value={form.version} onChange={(e) => setForm({ ...form, version: e.target.value })} placeholder="v1.0" />
            </Field>
            <Field label="Version Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Resume['status'] })}>
                <option value="Draft">Draft</option>
                <option value="Active">Active</option>
                <option value="Archived">Archived</option>
              </Select>
            </Field>
          </div>

          <Field label="Resume PDF / DOCX File">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload PDF / DOCX
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadResumeFile(f, 'resume');
                  }}
                />
              </label>
              <Select
                className="flex-1"
                value={form.file_id || ''}
                onChange={(e) => setForm({ ...form, file_id: e.target.value || null })}
              >
                <option value="">— Or select existing Vault file —</option>
                {vaultFiles.map((vf) => (
                  <option key={vf.id} value={vf.id}>{vf.original_name}</option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Associated Cover Letter (File or Text)">
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-white/10 cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Upload Cover Letter
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) uploadResumeFile(f, 'cover');
                  }}
                />
              </label>
              <Select
                className="flex-1"
                value={form.cover_letter_file_id || ''}
                onChange={(e) => setForm({ ...form, cover_letter_file_id: e.target.value || null })}
              >
                <option value="">— Optional linked cover letter file —</option>
                {vaultFiles.map((vf) => (
                  <option key={vf.id} value={vf.id}>{vf.original_name}</option>
                ))}
              </Select>
            </div>
            <Textarea
              rows={2}
              value={form.cover_letter_text}
              onChange={(e) => setForm({ ...form, cover_letter_text: e.target.value })}
              placeholder="Or paste cover letter text..."
            />
          </Field>

          <Field label="Relevant Skills">
            <TagInput value={form.relevant_skills} onChange={(v) => setForm({ ...form, relevant_skills: v })} />
          </Field>

          <Field label="Tailored Job Description">
            <Textarea rows={2} value={form.tailored_jd} onChange={(e) => setForm({ ...form, tailored_jd: e.target.value })} />
          </Field>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Description">
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <Field label="Application Notes">
              <Textarea rows={2} value={form.application_notes} onChange={(e) => setForm({ ...form, application_notes: e.target.value })} />
            </Field>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={form.is_primary}
              onChange={(e) => setForm({ ...form, is_primary: e.target.checked })}
            />
            Set as Primary Resume for {form.target_role}
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Save Resume'}</Button>
          </div>
        </form>
      </Modal>

      {/* Compare Versions Modal */}
      <Modal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        title="Compare Resume Versions"
        maxWidth="max-w-4xl"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Select value={compareA} onChange={(e) => setCompareA(e.target.value)}>
              {resumes.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.version})</option>)}
            </Select>
            <Select value={compareB} onChange={(e) => setCompareB(e.target.value)}>
              {resumes.map((r) => <option key={r.id} value={r.id}>{r.title} ({r.version})</option>)}
            </Select>
          </div>
          {resA && resB && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[resA, resB].map((item) => (
                <Card key={item.id} className="p-4 space-y-3">
                  <div>
                    <Badge variant="accent">{item.target_role}</Badge>
                    <h4 className="text-sm font-semibold mt-1">{item.title} · {item.version}</h4>
                    <p className="text-xs text-zinc-500">Status: {item.status}</p>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-zinc-400 mb-1">Skills</div>
                    <div className="flex flex-wrap gap-1">
                      {item.relevant_skills.map((s) => <Badge key={s}>{s}</Badge>)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-zinc-400 mb-1">Tailored JD</div>
                    <p className="text-xs text-zinc-500 whitespace-pre-wrap">{item.tailored_jd || '—'}</p>
                  </div>
                  <div>
                    <div className="text-[11px] uppercase text-zinc-400 mb-1">Notes</div>
                    <p className="text-xs text-zinc-500 whitespace-pre-wrap">{item.application_notes || item.notes || '—'}</p>
                  </div>
                  {item.file && (
                    <Button size="sm" variant="secondary" onClick={() => openFilePreview(item.file)}>
                      <Eye className="w-3.5 h-3.5" /> Preview {item.file.original_name}
                    </Button>
                  )}
                </Card>
              ))}
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
