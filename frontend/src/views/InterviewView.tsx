import { useEffect, useMemo, useState } from 'react';
import { Bookmark, ChevronDown, ChevronUp, HelpCircle, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch } from '../lib/api';
import { INTERVIEW_CATEGORIES, type InterviewQuestion } from '../types';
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

const EMPTY_Q = {
  question: '',
  answer: '',
  my_explanation: '',
  category: INTERVIEW_CATEGORIES[0],
  difficulty: 'Medium' as InterviewQuestion['difficulty'],
  status: 'To Learn' as InterviewQuestion['status'],
  is_bookmarked: false,
  tags: [] as string[],
};

export function InterviewView() {
  const { notify, confirmAction } = useNexus();
  const [questions, setQuestions] = useState<InterviewQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [diffFilter, setDiffFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_Q);

  const load = async () => {
    try {
      setQuestions(await apiFetch<InterviewQuestion[]>('/api/interview-questions'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load interview bank', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (bookmarkedOnly && !q.is_bookmarked) return false;
      if (catFilter !== 'All' && q.category !== catFilter) return false;
      if (diffFilter !== 'All' && q.difficulty !== diffFilter) return false;
      if (statusFilter !== 'All' && q.status !== statusFilter) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        return (
          q.question.toLowerCase().includes(s) ||
          q.answer.toLowerCase().includes(s) ||
          q.my_explanation.toLowerCase().includes(s)
        );
      }
      return true;
    });
  }, [questions, bookmarkedOnly, catFilter, diffFilter, statusFilter, search]);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_Q);
    setModalOpen(true);
  };

  const openEdit = (q: InterviewQuestion) => {
    setEditingId(q.id);
    setForm({
      question: q.question,
      answer: q.answer,
      my_explanation: q.my_explanation,
      category: q.category,
      difficulty: q.difficulty,
      status: q.status,
      is_bookmarked: q.is_bookmarked,
      tags: q.tags || [],
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editingId) {
      await apiFetch(`/api/interview-questions/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
      notify('Question updated');
    } else {
      await apiFetch('/api/interview-questions', { method: 'POST', body: JSON.stringify(form) });
      notify('Question added');
    }
    setModalOpen(false);
    load();
  };

  const toggleBookmark = async (q: InterviewQuestion) => {
    await apiFetch(`/api/interview-questions/${q.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_bookmarked: !q.is_bookmarked }),
    });
    load();
  };

  const updateStatus = async (q: InterviewQuestion, status: InterviewQuestion['status']) => {
    await apiFetch(`/api/interview-questions/${q.id}`, {
      method: 'PUT',
      body: JSON.stringify({ status }),
    });
    load();
  };

  const handleDelete = (q: InterviewQuestion) => {
    confirmAction({
      title: 'Delete Question',
      description: 'Remove this question from your interview prep library?',
      onConfirm: async () => {
        await apiFetch(`/api/interview-questions/${q.id}`, { method: 'DELETE' });
        notify('Question deleted');
        load();
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Interview Preparation Library</h1>
          <p className="text-xs text-zinc-500">
            Maintain Q&A, personal explanations, difficulty ratings, and mastery progress.
          </p>
        </div>
        <Button onClick={openCreate}>
          <Plus className="w-4 h-4" /> Add Question
        </Button>
      </div>

      <Card className="p-3 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions or answers..." className="pl-9" />
        </div>
        <Select className="w-48" value={catFilter} onChange={(e) => setCatFilter(e.target.value)}>
          <option value="All">All Categories</option>
          {INTERVIEW_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </Select>
        <Select className="w-32" value={diffFilter} onChange={(e) => setDiffFilter(e.target.value)}>
          <option value="All">Difficulty</option>
          <option value="Easy">Easy</option>
          <option value="Medium">Medium</option>
          <option value="Hard">Hard</option>
        </Select>
        <Select className="w-36" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="All">All Mastery</option>
          <option value="To Learn">To Learn</option>
          <option value="Practiced">Practiced</option>
          <option value="Mastered">Mastered</option>
        </Select>
        <Button size="sm" variant={bookmarkedOnly ? 'primary' : 'secondary'} onClick={() => setBookmarkedOnly(!bookmarkedOnly)}>
          <Bookmark className="w-3.5 h-3.5" /> Bookmarked
        </Button>
      </Card>

      {loading ? (
        <div className="h-44 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={HelpCircle}
          title="No interview questions found"
          description="Save cybersecurity, SOC, Java, DSA, OS, and HR questions with your own crisp explanations."
          actionLabel="Add First Question"
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((q) => {
            const isOpen = !!expanded[q.id];
            return (
              <Card key={q.id} className="p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div
                    onClick={() => setExpanded((prev) => ({ ...prev, [q.id]: !isOpen }))}
                    className="flex-1 min-w-[240px] cursor-pointer space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="accent">{q.category}</Badge>
                      <Badge variant={q.difficulty === 'Hard' ? 'danger' : q.difficulty === 'Medium' ? 'warning' : 'success'}>
                        {q.difficulty}
                      </Badge>
                      <Badge variant={q.status === 'Mastered' ? 'success' : 'outline'}>{q.status}</Badge>
                    </div>
                    <h3 className="text-sm font-semibold">{q.question}</h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Select
                      className="w-28 text-xs py-1"
                      value={q.status}
                      onChange={(e) => updateStatus(q, e.target.value as InterviewQuestion['status'])}
                    >
                      <option value="To Learn">To Learn</option>
                      <option value="Practiced">Practiced</option>
                      <option value="Mastered">Mastered</option>
                    </Select>
                    <button onClick={() => toggleBookmark(q)} className="p-1.5 cursor-pointer">
                      <Bookmark className={`w-4 h-4 ${q.is_bookmarked ? 'fill-amber-400 text-amber-400' : 'text-zinc-400'}`} />
                    </button>
                    <Button size="sm" variant="ghost" onClick={() => openEdit(q)}>
                      <Pencil className="w-3.5 h-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => handleDelete(q)}>
                      <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                    </Button>
                    <button
                      onClick={() => setExpanded((prev) => ({ ...prev, [q.id]: !isOpen }))}
                      className="p-1.5 text-zinc-400 cursor-pointer"
                    >
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {isOpen && (
                  <div className="pt-3 border-t border-zinc-100 dark:border-white/[0.06] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div>
                      <div className="text-[11px] uppercase text-zinc-400 mb-1">Reference Answer</div>
                      <p className="text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                        {q.answer || 'No reference answer written yet.'}
                      </p>
                    </div>
                    <div>
                      <div className="text-[11px] uppercase text-zinc-400 mb-1">My Explanation</div>
                      <p className="text-zinc-600 dark:text-zinc-300 whitespace-pre-wrap leading-relaxed">
                        {q.my_explanation || 'Add your own spoken explanation for quick revision.'}
                      </p>
                    </div>
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit Question' : 'Add Interview Question'} maxWidth="max-w-2xl">
        <form onSubmit={handleSave} className="space-y-3">
          <Field label="Question">
            <Textarea rows={2} required value={form.question} onChange={(e) => setForm({ ...form, question: e.target.value })} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Field label="Category">
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {INTERVIEW_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </Select>
            </Field>
            <Field label="Difficulty">
              <Select value={form.difficulty} onChange={(e) => setForm({ ...form, difficulty: e.target.value as InterviewQuestion['difficulty'] })}>
                <option value="Easy">Easy</option>
                <option value="Medium">Medium</option>
                <option value="Hard">Hard</option>
              </Select>
            </Field>
            <Field label="Status">
              <Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as InterviewQuestion['status'] })}>
                <option value="To Learn">To Learn</option>
                <option value="Practiced">Practiced</option>
                <option value="Mastered">Mastered</option>
              </Select>
            </Field>
          </div>
          <Field label="Reference Answer">
            <Textarea rows={3} value={form.answer} onChange={(e) => setForm({ ...form, answer: e.target.value })} />
          </Field>
          <Field label="My Explanation (in my own words)">
            <Textarea rows={3} value={form.my_explanation} onChange={(e) => setForm({ ...form, my_explanation: e.target.value })} />
          </Field>
          <Field label="Tags">
            <TagInput value={form.tags} onChange={(v) => setForm({ ...form, tags: v })} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editingId ? 'Save Changes' : 'Add Question'}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
