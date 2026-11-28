import { useEffect, useState } from 'react';
import { BookOpen, FolderArchive, FolderKanban, GraduationCap, StickyNote, Terminal } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, uploadToVault } from '../lib/api';
import {
  type LearningPath,
  NOTE_CATEGORIES,
  PROJECT_CATEGORIES,
  RESOURCE_CATEGORIES,
  RESOURCE_TYPES,
  VAULT_CATEGORIES,
} from '../types';
import { Button, Field, Input, Modal, Select, Textarea } from './ui/UIPrimitives';

type CaptureTab = 'resource' | 'note' | 'snippet' | 'file' | 'project' | 'goal';

export function QuickCaptureModal() {
  const { quickCaptureOpen, setQuickCaptureOpen, notify } = useNexus();
  const [tab, setTab] = useState<CaptureTab>('resource');
  const [busy, setBusy] = useState(false);

  // Resource state
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resCategory, setResCategory] = useState(RESOURCE_CATEGORIES[0]);
  const [resType, setResType] = useState(RESOURCE_TYPES[0]);

  // Note state
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] = useState(NOTE_CATEGORIES[0]);
  const [noteContent, setNoteContent] = useState('');

  // Snippet state
  const [snipTitle, setSnipTitle] = useState('');
  const [snipCategory, setSnipCategory] = useState('Nmap');
  const [snipLang, setSnipLang] = useState('bash');
  const [snipCode, setSnipCode] = useState('');

  // File state
  const [fileObj, setFileObj] = useState<File | null>(null);
  const [fileCategory, setFileCategory] = useState(VAULT_CATEGORIES[0]);

  // Project Idea state
  const [projName, setProjName] = useState('');
  const [projCategory, setProjCategory] = useState(PROJECT_CATEGORIES[0]);
  const [projDesc, setProjDesc] = useState('');

  // Learning Goal state
  const [paths, setPaths] = useState<LearningPath[]>([]);
  const [goalPathId, setGoalPathId] = useState('');
  const [goalTitle, setGoalTitle] = useState('');

  useEffect(() => {
    if (quickCaptureOpen && tab === 'goal' && paths.length === 0) {
      apiFetch<LearningPath[]>('/api/learning-paths')
        .then((data) => {
          setPaths(data);
          if (data[0]) setGoalPathId(data[0].id);
        })
        .catch(() => {});
    }
  }, [quickCaptureOpen, tab, paths.length]);

  const closeAndReset = () => {
    setQuickCaptureOpen(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      if (tab === 'resource') {
        await apiFetch('/api/resources', {
          method: 'POST',
          body: JSON.stringify({
            title: resTitle,
            url: resUrl,
            category: resCategory,
            resource_type: resType,
          }),
        });
        setResTitle('');
        setResUrl('');
        notify('Resource saved to library');
      } else if (tab === 'note') {
        await apiFetch('/api/notes', {
          method: 'POST',
          body: JSON.stringify({
            title: noteTitle,
            category: noteCategory,
            content: noteContent,
          }),
        });
        setNoteTitle('');
        setNoteContent('');
        notify('Note saved to Knowledge Base');
      } else if (tab === 'snippet') {
        await apiFetch('/api/snippets', {
          method: 'POST',
          body: JSON.stringify({
            title: snipTitle,
            category: snipCategory,
            language: snipLang,
            code: snipCode,
          }),
        });
        setSnipTitle('');
        setSnipCode('');
        notify('Snippet saved');
      } else if (tab === 'file') {
        if (!fileObj) throw new Error('Choose a file first');
        await uploadToVault(fileObj, { category: fileCategory });
        setFileObj(null);
        notify('File uploaded to Vault');
      } else if (tab === 'project') {
        await apiFetch('/api/projects', {
          method: 'POST',
          body: JSON.stringify({
            name: projName,
            category: projCategory,
            short_description: projDesc,
            status: 'Planning',
          }),
        });
        setProjName('');
        setProjDesc('');
        notify('Project draft created');
      } else if (tab === 'goal') {
        if (!goalPathId) throw new Error('Select a learning path');
        await apiFetch('/api/learning-topics', {
          method: 'POST',
          body: JSON.stringify({
            path_id: goalPathId,
            title: goalTitle,
            status: 'Not Started',
          }),
        });
        setGoalTitle('');
        notify('Learning goal added');
      }
      closeAndReset();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Save failed', 'error');
    } finally {
      setBusy(false);
    }
  };

  const tabs: Array<{ id: CaptureTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'resource', label: 'URL / Resource', icon: BookOpen },
    { id: 'note', label: 'Note', icon: StickyNote },
    { id: 'snippet', label: 'Command', icon: Terminal },
    { id: 'file', label: 'File', icon: FolderArchive },
    { id: 'project', label: 'Project Idea', icon: FolderKanban },
    { id: 'goal', label: 'Goal', icon: GraduationCap },
  ];

  return (
    <Modal
      open={quickCaptureOpen}
      onClose={closeAndReset}
      title="Quick Capture"
      subtitle="Save anything instantly without leaving your current workflow"
      maxWidth="max-w-xl"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-zinc-100 dark:bg-white/[0.04]">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-white dark:bg-[#1b1b20] text-zinc-900 dark:text-white shadow-xs'
                    : 'text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>

        <form onSubmit={handleSave} className="space-y-3">
          {tab === 'resource' && (
            <>
              <Field label="Title">
                <Input required value={resTitle} onChange={(e) => setResTitle(e.target.value)} placeholder="e.g. HackTricks Windows Privilege Escalation" />
              </Field>
              <Field label="URL">
                <Input required type="url" value={resUrl} onChange={(e) => setResUrl(e.target.value)} placeholder="https://..." />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category">
                  <Select value={resCategory} onChange={(e) => setResCategory(e.target.value)}>
                    {RESOURCE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
                <Field label="Type">
                  <Select value={resType} onChange={(e) => setResType(e.target.value)}>
                    {RESOURCE_TYPES.map((c) => <option key={c}>{c}</option>)}
                  </Select>
                </Field>
              </div>
            </>
          )}

          {tab === 'note' && (
            <>
              <Field label="Note Title">
                <Input required value={noteTitle} onChange={(e) => setNoteTitle(e.target.value)} placeholder="e.g. Wazuh Decoder Regex Notes" />
              </Field>
              <Field label="Category">
                <Select value={noteCategory} onChange={(e) => setNoteCategory(e.target.value)}>
                  {NOTE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="Markdown Content">
                <Textarea rows={5} value={noteContent} onChange={(e) => setNoteContent(e.target.value)} placeholder="Write markdown notes or paste code blocks..." />
              </Field>
            </>
          )}

          {tab === 'snippet' && (
            <>
              <Field label="Snippet Title">
                <Input required value={snipTitle} onChange={(e) => setSnipTitle(e.target.value)} placeholder="e.g. Tcpdump HTTP capture" />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Category">
                  <Select value={snipCategory} onChange={(e) => setSnipCategory(e.target.value)}>
                    {['Nmap', 'Linux', 'Wazuh', 'SQL', 'Python', 'Forensics', 'Bash', 'Other'].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Language">
                  <Input value={snipLang} onChange={(e) => setSnipLang(e.target.value)} placeholder="bash, python, sql..." />
                </Field>
              </div>
              <Field label="Command / Code">
                <Textarea rows={4} className="font-mono text-xs" required value={snipCode} onChange={(e) => setSnipCode(e.target.value)} placeholder="sudo tcpdump -i eth0 port 80 -w capture.pcap" />
              </Field>
            </>
          )}

          {tab === 'file' && (
            <>
              <Field label="Category">
                <Select value={fileCategory} onChange={(e) => setFileCategory(e.target.value)}>
                  {VAULT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="Select File">
                <input
                  type="file"
                  required
                  onChange={(e) => setFileObj(e.target.files?.[0] ?? null)}
                  className="block w-full text-xs text-zinc-500 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-[var(--nexus-accent-soft)] file:text-[var(--nexus-accent)] cursor-pointer"
                />
              </Field>
            </>
          )}

          {tab === 'project' && (
            <>
              <Field label="Project Name">
                <Input required value={projName} onChange={(e) => setProjName(e.target.value)} placeholder="e.g. PacketLens" />
              </Field>
              <Field label="Category">
                <Select value={projCategory} onChange={(e) => setProjCategory(e.target.value)}>
                  {PROJECT_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </Select>
              </Field>
              <Field label="Short Description">
                <Textarea rows={3} value={projDesc} onChange={(e) => setProjDesc(e.target.value)} placeholder="One-line overview of the project idea..." />
              </Field>
            </>
          )}

          {tab === 'goal' && (
            <>
              <Field label="Learning Path">
                <Select value={goalPathId} onChange={(e) => setGoalPathId(e.target.value)}>
                  {paths.map((p) => (
                    <option key={p.id} value={p.id}>{p.title}</option>
                  ))}
                </Select>
              </Field>
              <Field label="Topic / Goal">
                <Input required value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} placeholder="e.g. Practice Volatility 3 netscan & malfind" />
              </Field>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={closeAndReset}>
              Cancel
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? 'Saving...' : 'Save to NEXUS'}
            </Button>
          </div>
        </form>
      </div>
    </Modal>
  );
}
