import { useEffect, useState } from 'react';
import { Calendar, Compass, Plus, Trash2 } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch, formatDate } from '../lib/api';
import type { TimelineEvent } from '../types';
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

const EVENT_TYPES = ['milestone', 'certificate', 'project', 'internship', 'hackathon', 'achievement'];

export function TimelineView() {
  const { notify, confirmAction } = useNexus();
  const [events, setEvents] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [eventType, setEventType] = useState('milestone');
  const [eventDate, setEventDate] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState('');

  const load = async () => {
    try {
      setEvents(await apiFetch<TimelineEvent[]>('/api/timeline'));
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load timeline', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/timeline', {
      method: 'POST',
      body: JSON.stringify({
        title,
        event_type: eventType,
        event_date: eventDate,
        description,
      }),
    });
    setModalOpen(false);
    setTitle('');
    setDescription('');
    notify('Milestone added to Personal Timeline');
    load();
  };

  const handleDelete = (ev: TimelineEvent) => {
    confirmAction({
      title: 'Delete Milestone',
      description: `Remove "${ev.title}" from your timeline?`,
      onConfirm: async () => {
        await apiFetch(`/api/timeline/${ev.id}`, { method: 'DELETE' });
        notify('Milestone deleted');
        load();
      },
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Personal Timeline</h1>
          <p className="text-xs text-zinc-500">
            Chronological log of certificates, projects, internships, hackathons, and learning milestones.
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="w-4 h-4" /> Add Milestone
        </Button>
      </div>

      {loading ? (
        <div className="h-44 rounded-xl bg-zinc-200 dark:bg-white/[0.04] animate-pulse" />
      ) : events.length === 0 ? (
        <EmptyState
          icon={Compass}
          title="No timeline events yet"
          description="Record achievements, hackathons, internships, and milestones as you grow."
          actionLabel="Add Milestone"
          onAction={() => setModalOpen(true)}
        />
      ) : (
        <Card className="p-6">
          <div className="space-y-5 border-l-2 border-[var(--nexus-accent)]/40 pl-5">
            {events.map((ev) => (
              <div key={ev.id} className="relative">
                <span className="w-3 h-3 rounded-full bg-[var(--nexus-accent)] absolute -left-[27px] top-1.5 ring-4 ring-white dark:ring-[#111114]" />
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <Badge variant="accent" className="capitalize">{ev.event_type}</Badge>
                      <span className="text-xs text-zinc-500 flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> {formatDate(ev.event_date)}
                      </span>
                    </div>
                    <h3 className="text-sm font-semibold">{ev.title}</h3>
                    {ev.description && <p className="text-xs text-zinc-500 mt-1">{ev.description}</p>}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(ev)}>
                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Timeline Milestone" maxWidth="max-w-lg">
        <form onSubmit={handleCreate} className="space-y-3">
          <Field label="Milestone Title">
            <Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Participated in National Cyber Hackathon" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Event Type">
              <Select value={eventType} onChange={(e) => setEventType(e.target.value)}>
                {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
              </Select>
            </Field>
            <Field label="Date">
              <Input type="date" required value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
            </Field>
          </div>
          <Field label="Description">
            <Textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Add Milestone</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
