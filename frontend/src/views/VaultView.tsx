import { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Eye,
  Folder,
  FolderArchive,
  FolderPlus,
  Pencil,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatBytes, formatDate, getFileDownloadUrl, uploadToVault } from '../lib/api';
import { VAULT_CATEGORIES, type VaultFile, type VaultFolder } from '../types';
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

export function VaultView() {
  const { notify, confirmAction, openFilePreview, focusEntityId, clearFocusEntity } = useNexus();
  const [files, setFiles] = useState<VaultFile[]>([]);
  const [folders, setFolders] = useState<VaultFolder[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [catFilter, setCatFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const [newFolderName, setNewFolderName] = useState('');
  const [editFile, setEditFile] = useState<VaultFile | null>(null);
  const [editName, setEditName] = useState('');
  const [editCat, setEditCat] = useState('');
  const [editFolder, setEditFolder] = useState<string>('');
  const [editTags, setEditTags] = useState<string[]>([]);
  const [editDesc, setEditDesc] = useState('');

  const load = async () => {
    try {
      const [fl, fo] = await Promise.all([
        apiFetch<VaultFile[]>('/api/vault/files'),
        apiFetch<VaultFolder[]>('/api/vault/folders'),
      ]);
      setFiles(fl);
      setFolders(fo);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load Vault', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (focusEntityId && files.length > 0) {
      const f = files.find((item) => item.id === focusEntityId);
      if (f) {
        openFilePreview(f);
        clearFocusEntity();
      }
    }
  }, [focusEntityId, files]);

  const filteredFiles = useMemo(() => {
    return files.filter((f) => {
      if (selectedFolder && f.folder_id !== selectedFolder) return false;
      if (catFilter !== 'All' && f.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          f.original_name.toLowerCase().includes(q) ||
          f.description.toLowerCase().includes(q) ||
          f.tags.some((t) => t.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [files, selectedFolder, catFilter, search]);

  const handleUploadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    let count = 0;
    for (const file of Array.from(fileList)) {
      try {
        await uploadToVault(file, {
          category: catFilter !== 'All' ? catFilter : 'Miscellaneous',
          folder_id: selectedFolder,
        });
        count++;
      } catch (err) {
        notify(`Failed uploading ${file.name}: ${err instanceof Error ? err.message : ''}`, 'error');
      }
    }
    if (count > 0) {
      notify(`Uploaded ${count} file(s) to persistent Vault`);
      load();
    }
  };

  const createFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    await apiFetch('/api/vault/folders', {
      method: 'POST',
      body: JSON.stringify({ name: newFolderName.trim(), parent_id: selectedFolder }),
    });
    setNewFolderName('');
    notify('Folder created');
    load();
  };

  const openEditModal = (f: VaultFile) => {
    setEditFile(f);
    setEditName(f.original_name);
    setEditCat(f.category);
    setEditFolder(f.folder_id || '');
    setEditTags(f.tags || []);
    setEditDesc(f.description || '');
  };

  const saveEditFile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFile) return;
    await apiFetch(`/api/vault/files/${editFile.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        original_name: editName,
        category: editCat,
        folder_id: editFolder || null,
        tags: editTags,
        description: editDesc,
      }),
    });
    setEditFile(null);
    notify('File metadata updated');
    load();
  };

  const deleteFile = (f: VaultFile) => {
    confirmAction({
      title: 'Delete File from Vault',
      description: `Permanently delete "${f.original_name}" from disk and unlink it from any attached records?`,
      onConfirm: async () => {
        await apiFetch(`/api/vault/files/${f.id}`, { method: 'DELETE' });
        notify('File deleted');
        load();
      },
    });
  };

  const deleteFolder = (fo: VaultFolder) => {
    confirmAction({
      title: 'Delete Folder',
      description: `Remove folder "${fo.name}"? Files inside remain safely stored in All Files.`,
      onConfirm: async () => {
        await apiFetch(`/api/vault/folders/${fo.id}`, { method: 'DELETE' });
        if (selectedFolder === fo.id) setSelectedFolder(null);
        notify('Folder deleted');
        load();
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Central File Vault</h1>
          <p className="text-xs text-zinc-500">
            Persistent disk storage with SHA-256 deduplication across certificates, resumes, and projects.
          </p>
        </div>
        <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[var(--nexus-accent)] hover:bg-[var(--nexus-accent-hover)] text-white cursor-pointer">
          <Upload className="w-4 h-4" /> Upload Files
          <input type="file" multiple className="hidden" onChange={(e) => handleUploadFiles(e.target.files)} />
        </label>
      </div>

      {/* Drag & Drop Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          handleUploadFiles(e.dataTransfer.files);
        }}
        className={`rounded-xl border-2 border-dashed p-5 text-center transition ${
          dragOver
            ? 'border-[var(--nexus-accent)] bg-[var(--nexus-accent-soft)]'
            : 'border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/[0.02]'
        }`}
      >
        <p className="text-xs text-zinc-500">
          Drag and drop PDFs, images, DOCX, or project documents here to store them permanently on disk.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Folders Sidebar */}
        <Card className="p-4 space-y-3 h-fit">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Folders</h3>
          <div className="space-y-1">
            <button
              onClick={() => setSelectedFolder(null)}
              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                selectedFolder === null
                  ? 'bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)]'
                  : 'hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
              }`}
            >
              <span className="flex items-center gap-2"><FolderArchive className="w-3.5 h-3.5" /> All Files</span>
              <span>{files.length}</span>
            </button>
            {folders.map((fo) => (
              <div key={fo.id} className="flex items-center gap-1">
                <button
                  onClick={() => setSelectedFolder(fo.id)}
                  className={`flex-1 flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium truncate cursor-pointer ${
                    selectedFolder === fo.id
                      ? 'bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)]'
                      : 'hover:bg-zinc-100 dark:hover:bg-white/[0.05]'
                  }`}
                >
                  <Folder className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{fo.name}</span>
                </button>
                <button onClick={() => deleteFolder(fo)} className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>

          <form onSubmit={createFolder} className="flex gap-1.5 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
            <Input
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="New folder..."
              className="text-xs py-1.5"
            />
            <Button type="submit" size="sm" variant="secondary">
              <FolderPlus className="w-3.5 h-3.5" />
            </Button>
          </form>
        </Card>

        {/* Files List */}
        <div className="lg:col-span-3 space-y-3">
          <Card className="p-3 flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search filenames, tags..."
                className="pl-9"
              />
            </div>
            <Select className="w-48" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
              <option value="All">All Categories</option>
              {VAULT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </Select>
          </Card>

          {loading ? (
            <div className="h-40 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
          ) : filteredFiles.length === 0 ? (
            <EmptyState
              icon={FolderArchive}
              title="No files in this view"
              description="Upload PDFs, certificates, resumes, or documentation to store them persistently."
            />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-zinc-200 dark:border-white/[0.08] text-zinc-500">
                  <tr>
                    <th className="p-3 font-medium">File Name</th>
                    <th className="p-3 font-medium">Category</th>
                    <th className="p-3 font-medium">Size</th>
                    <th className="p-3 font-medium">Added</th>
                    <th className="p-3 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredFiles.map((f) => (
                    <tr key={f.id} className="border-b last:border-none border-zinc-100 dark:border-white/[0.05]">
                      <td className="p-3">
                        <div className="font-medium">{f.original_name}</div>
                        {f.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {f.tags.map((t) => <Badge key={t} variant="outline">{t}</Badge>)}
                          </div>
                        )}
                      </td>
                      <td className="p-3"><Badge>{f.category}</Badge></td>
                      <td className="p-3 text-zinc-500">{formatBytes(f.size_bytes)}</td>
                      <td className="p-3 text-zinc-500">{formatDate(f.created_at)}</td>
                      <td className="p-3 text-right space-x-1">
                        <Button size="sm" variant="ghost" onClick={() => openFilePreview(f)}>
                          <Eye className="w-3.5 h-3.5" />
                        </Button>
                        <a href={getFileDownloadUrl(f.id)} download={f.original_name} className="inline-flex p-1.5">
                          <Download className="w-3.5 h-3.5" />
                        </a>
                        <Button size="sm" variant="ghost" onClick={() => openEditModal(f)}>
                          <Pencil className="w-3.5 h-3.5" />
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => deleteFile(f)}>
                          <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </div>
      </div>

      <Modal open={!!editFile} onClose={() => setEditFile(null)} title="Edit File Metadata" maxWidth="max-w-lg">
        <form onSubmit={saveEditFile} className="space-y-3">
          <Field label="File Name">
            <Input required value={editName} onChange={(e) => setEditName(e.target.value)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Category">
              <Select value={editCat} onChange={(e) => setEditCat(e.target.value)}>
                {VAULT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Folder">
              <Select value={editFolder} onChange={(e) => setEditFolder(e.target.value)}>
                <option value="">Root (No folder)</option>
                {folders.map((fo) => <option key={fo.id} value={fo.id}>{fo.name}</option>)}
              </Select>
            </Field>
          </div>
          <Field label="Tags">
            <TagInput value={editTags} onChange={setEditTags} />
          </Field>
          <Field label="Description">
            <Textarea rows={2} value={editDesc} onChange={(e) => setEditDesc(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setEditFile(null)}>Cancel</Button>
            <Button type="submit">Save Metadata</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
