import { useNexus } from '../context/NexusContext';
import { Modal } from './ui/UIPrimitives';

const SHORTCUTS = [
  { keys: 'Ctrl + K', desc: 'Open Global Search & Command Center' },
  { keys: 'Ctrl + Shift + N', desc: 'Open Universal Quick Capture' },
  { keys: '?', desc: 'Toggle Keyboard Shortcuts Guide' },
  { keys: 'Esc', desc: 'Close active modal or palette' },
];

export function ShortcutsModal() {
  const { shortcutsOpen, setShortcutsOpen } = useNexus();
  return (
    <Modal
      open={shortcutsOpen}
      onClose={() => setShortcutsOpen(false)}
      title="Keyboard Shortcuts"
      subtitle="Navigate NEXUS at command-center speed"
      maxWidth="max-w-md"
    >
      <div className="space-y-2">
        {SHORTCUTS.map((s) => (
          <div
            key={s.keys}
            className="flex items-center justify-between py-2.5 px-3 rounded-lg bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200/70 dark:border-white/[0.06]"
          >
            <span className="text-sm text-zinc-700 dark:text-zinc-300">{s.desc}</span>
            <kbd className="px-2 py-1 text-xs font-mono rounded-md bg-white dark:bg-[#1a1a20] border border-zinc-300 dark:border-white/15 text-zinc-600 dark:text-zinc-300">
              {s.keys}
            </kbd>
          </div>
        ))}
      </div>
    </Modal>
  );
}
