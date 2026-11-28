import { useEffect, useMemo, useState } from 'react';
import {
  Award,
  Download,
  ExternalLink,
  Eye,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate, getFileDownloadUrl, uploadToVault } from '../lib/api';
import { CERTIFICATE_CATEGORIES, type Certificate, type VaultFile } from '../types';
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

const EMPTY_FORM = {
  name: '',
  issuer: '',
  category: CERTIFICATE_CATEGORIES[0],
  completion_date: '',
  expiration_date: '',
  credential_id: '',
  verification_url: '',
  file_id: '' as string | null,
  description: '',
  skills_covered: [] as string[],
  tags: [] as string[],
  notes: '',
  is_favorite: false,
};

export function CertificatesView() {
  const { notify, confirmAction, openFilePreview, focusEntityId, clearFocusEntity } = useNexus();
  const [certs, setCerts] = useState<Certificate[]>([]);
  const [vaultFiles, setVaultFiles] = useState<VaultFile[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [yearFilter, setYearFilter] = useState('All');
  const [favOnly, setFavOnly] = useState(false);
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    try {
      const [c, files] = await Promise.all([
        apiFetch<Certificate[]>('/api/certificates'),
        apiFetch<VaultFile[]>('/api/vault/files'),
      ]);
      setCerts(c);
      setVaultFiles(files);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load certificates', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (focusEntityId && certs.length > 0) {
      const match = certs.find((c) => c.id === focusEntityId);
      if (match) {
        openEdit(match);
        clearFocusEntity();
      }
    }
  }, [focusEntityId, certs]);

  const years = useMemo(() => {
    const set = new Set<string>();
    certs.forEach((c) => {
      if (c.completion_date) set.add(c.completion_date.slice(0, 4));
    });
    return Array.from(set).sort().reverse();
  }, [certs]);

  const filtered = useMemo(() => {
    return certs
      .filter((c) => {
        if (favOnly && !c.is_favorite) return false;
        if (catFilter !== 'All' && c.category !== catFilter) return false;
        if (yearFilter !== 'All' && !(c.completion_date || '').startsWith(yearFilter)) return false;
        if (search.trim()) {
          const q = search.toLowerCase();
          return (
            c.name.toLowerCase().includes(q) ||
            c.issuer.toLowerCase().includes(q) ||
            c.skills_covered.some((s) => s.toLowerCase().includes(q))
          );
        }
        return true;
      })
      .sort((a, b) => {
        const da = a.completion_date || '';
        const db = b.completion_date || '';
        return sortOrder === 'desc' ? db.localeCompare(da) : da.localeCompare(db);
      });
  }, [certs, favOnly, catFilter, yearFilter, search, sortOrder]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEdit = (c: Certificate) => {
    setEditingId(c.id);
    setForm({
      name: c.name,
      issuer: c.issuer,
      category: c.category,
      completion_date: c.completion_date || '',
      expiration_date: c.expiration_date || '',
      credential_id: c.credential_id || '',
      verification_url: c.verification_url || '',
      file_id: c.file_id || null,
      description: c.description || '',
      skills_covered: c.skills_covered || [],
      tags: c.tags || [],
      notes: c.notes || '',
      is_favorite: c.is_favorite,
    });
    setModalOpen(true);
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const uploaded = await uploadToVault(file, {
        category: 'Certificates',
        description: form.name ? `Certificate: ${form.name}` : 'Certificate upload',
      });
      setForm((f) => ({ ...f, file_id: uploaded.id }));
      setVaultFiles((prev) => [uploaded, ...prev.filter((v) => v.id !== uploaded.id)]);
      notify('Certificate file uploaded to Vault');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      ...form,
      completion_date: form.completion_date || null,
      expiration_date: form.expiration_date || null,
      file_id: form.file_id || null,
    };
    try {
      if (editingId) {
        await apiFetch(`/api/certificates/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        notify('Certificate updated');
      } else {
        await apiFetch('/api/certificates', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        notify('Certificate added');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    }
  };

  const toggleFavorite = async (c: Certificate) => {
    await apiFetch(`/api/certificates/${c.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_favorite: !c.is_favorite }),
    });
    load();
  };

  const handleDelete = (c: Certificate) => {
    confirmAction({
      title: 'Delete Certificate',
      description: `Remove "${c.name}" from your certificates archive? (Any linked file remains safe in File Vault.)`,
      onConfirm: async () => {
        await apiFetch(`/api/certificates/${c.id}`, { method: 'DELETE' });
        notify('Certificate deleted');
        load();
      },
    });
  };

  const expirationBadge = (exp?: string | null) => {
    if (!exp) return null;
    const diffDays = Math.ceil((new Date(exp).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) return <Badge variant="danger">Expired</Badge>;
    if (diffDays <= 60) return <Badge variant="warning">Expires in {diffDays}d</Badge>;
    return <Badge variant="success">Valid until {formatDate(exp)}</Badge>;
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Certificates Archive</h1>
          <p className="text-xs text-zinc-500">
            Store verified credentials, PDFs/images, expiration dates, and covered skills.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-lg border border-zinc-200 dark:border-white/[0.08] p-0.5">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'grid' ? 'bg-zinc-200 dark:bg-white/10' : 'text-zinc-500'}`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md cursor-pointer ${viewMode === 'table' ? 'bg-zinc-200 dark:bg-white/10' : 'text-zinc-500'}`}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <Button onClick={openCreate}>
            <Plus className="w-4 h-4" /> Add Certificate
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-3 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by certificate, issuer, or skill..."
            className="pl-9"
          />
        </div>
        <Select className="w-44" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {CERTIFICATE_CATEGORIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        <Select className="w-32" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
          <option value="All">All Years</option>
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </Select>
        <Select
          className="w-36"
          value={sortOrder}
          onChange={(e) => setSortOrder(e.target.value as 'asc' | 'desc')}
        >
          <option value="desc">Newest First</option>
          <option value="asc">Oldest First</option>
        </Select>
        <Button variant={favOnly ? 'primary' : 'secondary'} size="sm" onClick={() => setFavOnly(!favOnly)}>
          <Star className="w-3.5 h-3.5" /> Favorites
        </Button>
      </Card>

      {loading ? (
        <div className="h-48 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No certificates recorded"
          description="Add your earned cybersecurity, networking, programming, or cloud certificates along with their PDFs or images."
          actionLabel="Add First Certificate"
          onAction={openCreate}
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <Card key={c.id} className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Badge variant="accent" className="mb-2">{c.category}</Badge>
                    <h3 className="text-sm font-semibold leading-snug">{c.name}</h3>
                    <p className="text-xs text-zinc-500 mt-0.5">{c.issuer}</p>
                  </div>
                  <button onClick={() => toggleFavorite(c)} className="p-1 cursor-pointer">
                    <Star
                      className={`w-4 h-4 ${
                        c.is_favorite ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'
                      }`}
                    />
                  </button>
                </div>

                {c.description && <p className="text-xs text-zinc-500 line-clamp-2">{c.description}</p>}

                <div className="flex flex-wrap gap-1.5">
                  {c.completion_date && <Badge variant="outline">Completed {formatDate(c.completion_date)}</Badge>}
                  {expirationBadge(c.expiration_date)}
                </div>

                {c.skills_covered.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {c.skills_covered.slice(0, 5).map((s) => (
                      <Badge key={s}>{s}</Badge>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  {c.file && (
                    <>
                      <Button size="sm" variant="secondary" onClick={() => openFilePreview(c.file)}>
                        <Eye className="w-3.5 h-3.5" /> Preview
                      </Button>
                      <a
                        href={getFileDownloadUrl(c.file.id)}
                        download={c.file.original_name}
                        className="p-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                        title="Download original file"
                      >
                        <Download className="w-3.5 h-3.5" />
                      </a>
                    </>
                  )}
                  {c.verification_url && (
                    <a
                      href={c.verification_url}
                      target="_blank"
                      rel="noreferrer"
                      className="p-1.5 rounded-lg border border-zinc-200 dark:border-white/[0.08] hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
                      title="Verify Credential"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-1">
                  <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                    <Pencil className="w-3.5 h-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(c)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-zinc-200 dark:border-white/[0.08] text-zinc-500">
              <tr>
                <th className="p-3 font-medium">Certificate</th>
                <th className="p-3 font-medium">Issuer</th>
                <th className="p-3 font-medium">Category</th>
                <th className="p-3 font-medium">Completed</th>
                <th className="p-3 font-medium">Credential ID</th>
                <th className="p-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((c) => (
                <tr key={c.id} className="border-b last:border-none border-zinc-100 dark:border-white/[0.05]">
                  <td className="p-3 font-medium">{c.name}</td>
                  <td className="p-3 text-zinc-500">{c.issuer}</td>
                  <td className="p-3"><Badge variant="accent">{c.category}</Badge></td>
                  <td className="p-3 text-zinc-500">{formatDate(c.completion_date)}</td>
                  <td className="p-3 font-mono text-[11px]">{c.credential_id || '—'}</td>
                  <td className="p-3 text-right space-x-1">
                    {c.file && (
                      <Button size="sm" variant="ghost" onClick={() => openFilePreview(c.file)}>
                        <Eye className="w-3.5 h-3.5" />
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => openEdit(c)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(c)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Certificate' : 'Add Certificate'}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Certificate Name">
              <Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field label="Issuing Organization">
              <Input required value={form.issuer} onChange={(e) => setForm({ ...form, issuer: e.target.value })} />
            </Field>
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CERTIFICATE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Credential ID (optional)">
              <Input value={form.credential_id} onChange={(e) => setForm({ ...form, credential_id: e.target.value })} />
            </Field>
            <Field label="Completion Date">
              <Input type="date" value={form.completion_date} onChange={(e) => setForm({ ...form, completion_date: e.target.value })} />
            </Field>
            <Field label="Expiration Date (optional)">
              <Input type="date" value={form.expiration_date} onChange={(e) => setForm({ ...form, expiration_date: e.target.value })} />
            </Field>
          </div>

          <Field label="Credential Verification URL">
            <Input type="url" value={form.verification_url} onChange={(e) => setForm({ ...form, verification_url: e.target.value })} placeholder="https://..." />
          </Field>

          <Field label="Certificate PDF / Image (Stored in File Vault)">
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                {uploading ? 'Uploading...' : 'Upload PDF / Image'}
                <input
                  type="file"
                  accept=".pdf,image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileUpload(f);
                  }}
                />
              </label>
              <Select
                className="flex-1 min-w-[200px]"
                value={form.file_id || ''}
                onChange={(e) => setForm({ ...form, file_id: e.target.value || null })}
              >
                <option value="">— Or link existing Vault file —</option>
                {vaultFiles.map((vf) => (
                  <option key={vf.id} value={vf.id}>{vf.original_name} ({vf.category})</option>
                ))}
              </Select>
            </div>
          </Field>

          <Field label="Skills Covered">
            <TagInput value={form.skills_covered} onChange={(v) => setForm({ ...form, skills_covered: v })} placeholder="e.g. SIEM, Linux, Network Security..." />
          </Field>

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
            <Button type="submit">{editingId ? 'Save Changes' : 'Create Certificate'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
