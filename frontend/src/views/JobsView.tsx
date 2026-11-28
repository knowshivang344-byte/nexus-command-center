import { useEffect, useMemo, useState } from 'react';
import {
  Briefcase,
  ExternalLink,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate } from '../lib/api';
import { JOB_STATUSES, type JobApplication, RESUME_ROLES, type Resume } from '../types';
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

const EMPTY_JOB = {
  company: '',
  job_title: '',
  role_category: RESUME_ROLES[0],
  job_description: '',
  application_url: '',
  date_applied: '',
  status: 'Interested',
  required_skills: [] as string[],
  resume_id: '' as string | null,
  interview_date: '',
  notes: '',
  recruiter_name: '',
  recruiter_contact: '',
};

export function JobsView() {
  const { notify, confirmAction } = useNexus();
  const [jobs, setJobs] = useState<JobApplication[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'kanban' | 'table'>('kanban');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_JOB);

  const load = async () => {
    try {
      const [j, r] = await Promise.all([
        apiFetch<JobApplication[]>('/api/jobs'),
        apiFetch<Resume[]>('/api/resumes'),
      ]);
      setJobs(j);
      setResumes(r);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load job applications', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    if (!search.trim()) return jobs;
    const q = search.toLowerCase();
    return jobs.filter(
      (j) =>
        j.company.toLowerCase().includes(q) ||
        j.job_title.toLowerCase().includes(q) ||
        j.role_category.toLowerCase().includes(q)
    );
  }, [jobs, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_JOB);
    setModalOpen(true);
  };

  const openEdit = (j: JobApplication) => {
    setEditingId(j.id);
    setForm({
      company: j.company,
      job_title: j.job_title,
      role_category: j.role_category,
      job_description: j.job_description,
      application_url: j.application_url,
      date_applied: j.date_applied || '',
      status: j.status,
      required_skills: j.required_skills || [],
      resume_id: j.resume_id || '',
      interview_date: j.interview_date || '',
      notes: j.notes,
      recruiter_name: j.recruiter_name,
      recruiter_contact: j.recruiter_contact,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      date_applied: form.date_applied || null,
      interview_date: form.interview_date || null,
      resume_id: form.resume_id || null,
    };
    if (editingId) {
      await apiFetch(`/api/jobs/${editingId}`, { method: 'PUT', body: JSON.stringify(payload) });
      notify('Application updated');
    } else {
      await apiFetch('/api/jobs', { method: 'POST', body: JSON.stringify(payload) });
      notify('Application added');
    }
    setModalOpen(false);
    load();
  };

  const moveStatus = async (job: JobApplication, status: string) => {
    await apiFetch(`/api/jobs/${job.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = (job: JobApplication) => {
    confirmAction({
      title: 'Delete Job Application',
      description: `Remove ${job.job_title} @ ${job.company}?`,
      onConfirm: async () => {
        await apiFetch(`/api/jobs/${job.id}`, { method: 'DELETE' });
        notify('Application deleted');
        load();
      },
    });
  };

  const getResumeLabel = (id?: string | null) => {
    const r = resumes.find((item) => item.id === id);
    return r ? `${r.title} (${r.version})` : '—';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Job & Placement Tracker</h1>
          <p className="text-xs text-zinc-500">
            Track applications from Interested to Selected, link tailored resumes, and manage interviews.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/[0.08] p-0.5">
            <button
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'kanban' ? 'bg-zinc-200 dark:bg-white/10' : 'text-zinc-500'}`}
            >
              <Kanban className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'table' ? 'bg-zinc-200 dark:bg-white/10' : 'text-zinc-500'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Application
          </Button>
        </div>
      </div>

      <Card className="p-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter by company, role..." className="pl-9" />
        </div>
      </Card>

      {loading ? (
        <div className="h-48 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job applications tracked yet"
          description="Add target roles, link the exact resume version used, and track interview stages."
          actionLabel="Add Application"
          onAction={openCreate}
        />
      ) : viewMode === 'kanban' ? (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {JOB_STATUSES.map((status) => {
            const col = filtered.filter((j) => j.status === status);
            return (
              <div
                key={status}
                className="min-w-[260px] w-[260px] shrink-0 rounded-xl border border-zinc-200 dark:border-white/[0.08] bg-zinc-50/70 dark:bg-[#0e0e11] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold">{status}</span>
                  <Badge>{col.length}</Badge>
                </div>
                <div className="space-y-2">
                  {col.map((j) => (
                    <Card key={j.id} className="p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold">{j.job_title}</div>
                          <div className="text-[11px] text-zinc-500">{j.company}</div>
                        </div>
                        <div className="flex gap-0.5">
                          <button onClick={() => openEdit(j)} className="p-1 text-zinc-400 hover:text-zinc-200 cursor-pointer">
                            <Pencil className="w-3 h-3" />
                          </button>
                          <button onClick={() => handleDelete(j)} className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer">
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                      {j.resume_id && (
                        <div className="text-[10px] text-[var(--nexus-accent)] truncate">
                          Resume: {getResumeLabel(j.resume_id)}
                        </div>
                      )}
                      {j.interview_date && (
                        <div className="text-[10px] text-amber-500">Interview: {formatDate(j.interview_date)}</div>
                      )}
                      <Select
                        className="text-[11px] py-1"
                        value={j.status}
                        onChange={(e) => moveStatus(j, e.target.value)}
                      >
                        {JOB_STATUSES.map((st) => <option key={st}>{st}</option>)}
                      </Select>
                    </Card>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-white/[0.08] text-zinc-500">
              <tr>
                <th className="p-3 font-medium">Company</th>
                <th className="p-3 font-medium">Job Title</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Resume Used</th>
                <th className="p-3 font-medium">Applied</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((j) => (
                <tr key={j.id} className="border-b last:border-none border-zinc-100 dark:border-white/[0.05]">
                  <td className="p-3 font-medium">{j.company}</td>
                  <td className="p-3">{j.job_title}</td>
                  <td className="p-3"><Badge variant="accent">{j.status}</Badge></td>
                  <td className="p-3 text-zinc-500">{getResumeLabel(j.resume_id)}</td>
                  <td className="p-3 text-zinc-500">{formatDate(j.date_applied)}</td>
                  <td className="p-3 text-right space-x-1">
                    {j.application_url && (
                      <a href={j.application_url} target="_blank" rel="noreferrer" className="inline-flex p-1.5">
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => openEdit(j)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(j)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Application' : 'New Application'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Company">
              <Input required value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
            </Field>
            <Field label="Job Title">
              <Input required value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} />
            </Field>
            <Field label="Role Category">
              <Select value={form.role_category} onChange={(e) => setForm({ ...form, role_category: e.target.value })}>
                {RESUME_ROLES.map((r) => <option key={r}>{r}</option>)}
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                {JOB_STATUSES.map((s) => <option key={s}>{s}</option>)}
              </Select>
            </Field>
            <Field label="Date Applied">
              <Input type="date" value={form.date_applied} onChange={(e) => setForm({ ...form, date_applied: e.target.value })} />
            </Field>
            <Field label="Interview Date">
              <Input type="date" value={form.interview_date} onChange={(e) => setForm({ ...form, interview_date: e.target.value })} />
            </Field>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Resume Used">
              <Select value={form.resume_id || ''} onChange={(e) => setForm({ ...form, resume_id: e.target.value || null })}>
                <option value="">None linked</option>
                {resumes.map((r) => (
                  <option key={r.id} value={r.id}>{r.title} ({r.version})</option>
                ))}
              </Select>
            </Field>
            <Field label="Application URL">
              <Input value={form.application_url} onChange={(e) => setForm({ ...form, application_url: e.target.value })} placeholder="https://..." />
            </Field>
          </div>
          <Field label="Required Skills">
            <TagInput value={form.required_skills} onChange={(v) => setForm({ ...form, required_skills: v })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Recruiter Name (optional)">
              <Input value={form.recruiter_name} onChange={(e) => setForm({ ...form, recruiter_name: e.target.value })} />
            </Field>
            <Field label="Recruiter Contact (optional)">
              <Input value={form.recruiter_contact} onChange={(e) => setForm({ ...form, recruiter_contact: e.target.value })} />
            </Field>
          </div>
          <Field label="Job Description">
            <Textarea rows={2} value={form.job_description} onChange={(e) => setForm({ ...form, job_description: e.target.value })} />
          </Field>
          <Field label="Notes">
            <Textarea rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Application'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
