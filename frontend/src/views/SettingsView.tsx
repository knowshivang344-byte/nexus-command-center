import { useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  HardDrive,
  KeyRound,
  RotateCcw,
  Save,
  Share2,
  ShieldCheck,
  Upload,
  User,
} from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import {
  apiFetch,
  formatBytes,
  formatDate,
  getAuthToken,
  getBackupDownloadUrl,
  getExportJsonUrl,
  getFilePreviewUrl,
  uploadToVault,
} from '../lib/api';
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  Select,
  TagInput,
  Textarea,
} from '../components/ui/UIPrimitives';

interface BackupItem {
  filename: string;
  size_bytes: number;
  created_at: string;
}

const ACCENTS = [
  { id: 'indigo', label: 'Indigo', color: '#6366f1' },
  { id: 'emerald', label: 'Emerald', color: '#10b981' },
  { id: 'cyan', label: 'Cyan', color: '#06b6d4' },
  { id: 'amber', label: 'Amber', color: '#f59e0b' },
  { id: 'rose', label: 'Rose', color: '#f43f5e' },
] as const;

export function SettingsView() {
  const { user, refreshUser, profile, updateProfile, refreshProfile, notify, confirmAction } = useNexus();
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [creatingBackup, setCreatingBackup] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const [currPass, setCurrPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  const [form, setForm] = useState({
    name: '',
    tagline: '',
    photo_file_id: null as string | null,
    university: '',
    degree: '',
    specialization: '',
    current_semester: '',
    cgpa: '',
    career_interests: [] as string[],
    github_url: '',
    linkedin_url: '',
    bio: '',
    theme: 'dark' as 'dark' | 'light',
    accent_color: 'indigo' as 'indigo' | 'emerald' | 'cyan' | 'amber' | 'rose',
    sidebar_collapsed: false,
  });

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name,
        tagline: profile.tagline,
        photo_file_id: profile.photo_file_id,
        university: profile.university,
        degree: profile.degree,
        specialization: profile.specialization,
        current_semester: profile.current_semester,
        cgpa: profile.cgpa,
        career_interests: profile.career_interests || [],
        github_url: profile.github_url,
        linkedin_url: profile.linkedin_url,
        bio: profile.bio,
        theme: profile.theme,
        accent_color: profile.accent_color,
        sidebar_collapsed: profile.sidebar_collapsed,
      });
    }
  }, [profile]);

  const loadBackups = async () => {
    if (user?.role !== 'owner') return;
    try {
      setBackups(await apiFetch<BackupItem[]>('/api/backup/list'));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    loadBackups();
  }, [user?.role]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(form);
    notify('Profile & appearance settings saved');
  };

  const handlePhotoUpload = async (file: File) => {
    const vf = await uploadToVault(file, { category: 'Images', description: 'Profile photo' });
    setForm((prev) => ({ ...prev, photo_file_id: vf.id }));
    await updateProfile({ photo_file_id: vf.id });
    notify('Profile photo updated');
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingPass(true);
    try {
      await apiFetch('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({ current_password: currPass, new_password: newPass }),
      });
      setCurrPass('');
      setNewPass('');
      await refreshUser();
      notify('Password updated cleanly');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Password update failed', 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const handleCreateBackup = async () => {
    setCreatingBackup(true);
    try {
      await apiFetch('/api/backup/create', { method: 'POST' });
      await refreshProfile();
      await loadBackups();
      notify('Full SQLite + Vault backup created');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Backup failed', 'error');
    } finally {
      setCreatingBackup(false);
    }
  };

  const handleRestoreBackup = (file: File) => {
    confirmAction({
      title: 'Restore Full Backup',
      description: `Restoring "${file.name}" will replace the current SQLite database and Vault files with the archive contents. Continue?`,
      confirmLabel: 'Restore Archive',
      onConfirm: async () => {
        setRestoring(true);
        try {
          const fd = new FormData();
          fd.append('file', file);
          const token = getAuthToken();
          const res = await fetch('/api/backup/restore', {
            method: 'POST',
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
            body: fd,
          });
          if (!res.ok) throw new Error(await res.text());
          await refreshProfile();
          await loadBackups();
          notify('Backup restored cleanly');
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Restore failed', 'error');
        } finally {
          setRestoring(false);
        }
      },
    });
  };

  const shareUrl = typeof window !== 'undefined' ? window.location.origin : 'http://127.0.0.1:8000';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold tracking-tight">Profile, Security & Sharing</h1>
        <p className="text-xs text-zinc-500">
          Manage your profile, password protection, friend sharing, JSON exports, and backups.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Profile Column */}
        <form onSubmit={saveProfile} className="lg:col-span-2 space-y-5">
          <Card className="p-5 space-y-4">
            <div className="flex items-center gap-4 pb-3 border-b border-zinc-200 dark:border-white/[0.08]">
              {form.photo_file_id ? (
                <img
                  src={getFilePreviewUrl(form.photo_file_id)}
                  alt="Profile"
                  className="w-16 h-16 rounded-2xl object-cover border border-zinc-200 dark:border-white/10"
                />
              ) : (
                <div className="w-16 h-16 rounded-2xl bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] flex items-center justify-center">
                  <User className="w-7 h-7" />
                </div>
              )}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold">{form.name || user?.display_name}</span>
                  <Badge variant="outline">@{user?.username}</Badge>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> Change Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handlePhotoUpload(f);
                    }}
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Full Name">
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="Personal Tagline">
                <Input value={form.tagline} onChange={(e) => setForm({ ...form, tagline: e.target.value })} />
              </Field>
              <Field label="University">
                <Input value={form.university} onChange={(e) => setForm({ ...form, university: e.target.value })} />
              </Field>
              <Field label="Degree">
                <Input value={form.degree} onChange={(e) => setForm({ ...form, degree: e.target.value })} />
              </Field>
              <Field label="Specialization">
                <Input value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
              </Field>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Semester">
                  <Input value={form.current_semester} onChange={(e) => setForm({ ...form, current_semester: e.target.value })} />
                </Field>
                <Field label="CGPA">
                  <Input value={form.cgpa} onChange={(e) => setForm({ ...form, cgpa: e.target.value })} />
                </Field>
              </div>
              <Field label="GitHub URL">
                <Input value={form.github_url} onChange={(e) => setForm({ ...form, github_url: e.target.value })} />
              </Field>
              <Field label="LinkedIn URL">
                <Input value={form.linkedin_url} onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })} />
              </Field>
            </div>

            <Field label="Career Interests">
              <TagInput value={form.career_interests} onChange={(v) => setForm({ ...form, career_interests: v })} />
            </Field>

            <Field label="Personal Introduction">
              <Textarea rows={3} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            </Field>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
              <Field label="Theme Mode">
                <Select
                  value={form.theme}
                  onChange={(e) => setForm({ ...form, theme: e.target.value as 'dark' | 'light' })}
                >
                  <option value="dark">Dark Mode (Default)</option>
                  <option value="light">Light Mode</option>
                </Select>
              </Field>
              <Field label="Accent Color">
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {ACCENTS.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => setForm({ ...form, accent_color: a.id })}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        form.accent_color === a.id
                          ? 'border-zinc-900 dark:border-white font-semibold'
                          : 'border-zinc-200 dark:border-white/10'
                      }`}
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: a.color }} />
                      {a.label}
                    </button>
                  ))}
                </div>
              </Field>
            </div>

            <label className="flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={form.sidebar_collapsed}
                onChange={(e) => setForm({ ...form, sidebar_collapsed: e.target.checked })}
              />
              Start with collapsed sidebar
            </label>

            <div className="flex justify-end">
              <Button type="submit">
                <Save className="w-4 h-4" /> Save Profile & Preferences
              </Button>
            </div>
          </Card>
        </form>

        {/* Right Column: Share, Password, Backup */}
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[var(--nexus-accent)]" /> Share with Friends
            </h2>
            <p className="text-xs text-zinc-500 leading-relaxed">
              Each person who creates an account gets their own isolated resumes, certificates, projects, notes, and File Vault.
            </p>
            <div className="flex gap-2">
              <Input readOnly value={shareUrl} className="font-mono text-xs" />
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(shareUrl);
                  notify('Workspace URL copied');
                }}
              >
                <Copy className="w-3.5 h-3.5" />
              </Button>
            </div>
            <p className="text-[11px] text-zinc-400 leading-relaxed">
              On the same Wi-Fi/LAN, run <code className="font-mono">start-nexus-share.bat</code> so your friend can open your LAN link and register, or deploy via Docker / cloud.
            </p>
          </Card>

          <Card className="p-5 space-y-3">
            <h2 className="text-sm font-semibold flex items-center gap-2">
              <KeyRound className="w-4 h-4 text-[var(--nexus-accent)]" /> Account Security
            </h2>
            <form onSubmit={handlePasswordChange} className="space-y-2.5">
              {user?.has_password && (
                <Field label="Current Password">
                  <Input
                    type="password"
                    required
                    value={currPass}
                    onChange={(e) => setCurrPass(e.target.value)}
                  />
                </Field>
              )}
              <Field label={user?.has_password ? 'New Password' : 'Set a Password (Recommended)'}>
                <Input
                  type="password"
                  required
                  minLength={4}
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="Min 4 characters"
                />
              </Field>
              <Button type="submit" size="sm" variant="secondary" disabled={savingPass} className="w-full">
                {savingPass ? 'Updating...' : user?.has_password ? 'Change Password' : 'Set Password'}
              </Button>
            </form>
          </Card>

          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-[var(--nexus-accent)]" /> Backup & Export
              </h2>
              <Badge variant="success">
                <ShieldCheck className="w-3 h-3" /> Persistent
              </Badge>
            </div>

            <div className="flex flex-col gap-2">
              <a
                href={getExportJsonUrl()}
                download={`nexus_${user?.username || 'user'}_export.json`}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
              >
                <Download className="w-3.5 h-3.5" /> Export My Data to JSON
              </a>

              {user?.role === 'owner' && (
                <>
                  <div className="p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.06] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-500">Last Full Backup</span>
                      <span className="font-medium">
                        {profile?.last_backup_at ? formatDate(profile.last_backup_at) : 'Never'}
                      </span>
                    </div>
                    {profile?.last_backup_status && (
                      <div className="flex items-center gap-1.5 text-emerald-500 text-[11px]">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {profile.last_backup_status}
                      </div>
                    )}
                  </div>

                  <Button type="button" onClick={handleCreateBackup} disabled={creatingBackup}>
                    <Archive className="w-4 h-4" />
                    {creatingBackup ? 'Creating ZIP Backup...' : 'Create Full Backup (DB + Vault)'}
                  </Button>
                  <label className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer">
                    <RotateCcw className="w-3.5 h-3.5" />
                    {restoring ? 'Restoring...' : 'Restore from Backup (.zip)'}
                    <input
                      type="file"
                      accept=".zip"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleRestoreBackup(f);
                      }}
                    />
                  </label>
                </>
              )}
            </div>

            {user?.role === 'owner' && backups.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-zinc-100 dark:border-white/[0.06]">
                <div className="text-[11px] font-semibold uppercase text-zinc-400">Saved Snapshots</div>
                <div className="max-h-36 overflow-y-auto space-y-1">
                  {backups.map((b) => (
                    <div key={b.filename} className="flex items-center justify-between text-[11px] py-1">
                      <span className="truncate font-mono">{b.filename}</span>
                      <a
                        href={getBackupDownloadUrl(b.filename)}
                        download={b.filename}
                        className="text-[var(--nexus-accent)] hover:underline shrink-0 ml-2"
                      >
                        {formatBytes(b.size_bytes)}
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
