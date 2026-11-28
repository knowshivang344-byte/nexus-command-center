import React, { useState } from 'react';
import { AlertTriangle, Download, ExternalLink, FileText, X } from 'lucide-react';
import { formatBytes, getFileDownloadUrl, getFilePreviewUrl } from '../../lib/api';
import type { VaultFile } from '../../types';

export function Card({
  children,
  className = '',
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-zinc-200/80 dark:border-white/[0.08] bg-white dark:bg-[#111114] shadow-xs transition-colors ${
        onClick ? 'cursor-pointer hover:border-zinc-300 dark:hover:border-white/20' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'accent' | 'success' | 'warning' | 'danger' | 'outline';
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: 'bg-zinc-100 text-zinc-700 dark:bg-white/[0.07] dark:text-zinc-300',
    accent: 'bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] border border-[var(--nexus-accent)]/25',
    success: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20',
    warning: 'bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/20',
    danger: 'bg-rose-500/12 text-rose-600 dark:text-rose-400 border border-rose-500/20',
    outline: 'border border-zinc-200 dark:border-white/10 text-zinc-600 dark:text-zinc-400',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'icon';
}) {
  const variants: Record<string, string> = {
    primary:
      'bg-[var(--nexus-accent)] hover:bg-[var(--nexus-accent-hover)] text-white shadow-xs',
    secondary:
      'bg-zinc-100 hover:bg-zinc-200 text-zinc-900 dark:bg-white/[0.07] dark:hover:bg-white/[0.12] dark:text-zinc-100 border border-zinc-200 dark:border-white/[0.08]',
    ghost:
      'hover:bg-zinc-100 dark:hover:bg-white/[0.06] text-zinc-600 dark:text-zinc-300',
    danger:
      'bg-rose-600 hover:bg-rose-700 text-white',
  };
  const sizes: Record<string, string> = {
    sm: 'px-2.5 py-1.5 text-xs',
    md: 'px-3.5 py-2 text-sm',
    icon: 'p-2',
  };
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-all disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Input({
  className = '',
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`w-full rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161a] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--nexus-accent)]/40 focus:border-[var(--nexus-accent)] transition ${className}`}
    />
  );
}

export function Textarea({
  className = '',
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`w-full rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161a] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-[var(--nexus-accent)]/40 focus:border-[var(--nexus-accent)] transition ${className}`}
    />
  );
}

export function Select({
  className = '',
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161a] px-3 py-2 text-sm text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-[var(--nexus-accent)]/40 focus:border-[var(--nexus-accent)] transition ${className}`}
    >
      {children}
    </select>
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-600 dark:text-zinc-400">{label}</span>
        {hint && <span className="text-[11px] text-zinc-400 dark:text-zinc-500">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export function TagInput({
  value,
  onChange,
  placeholder = 'Type and press Enter...',
}: {
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');
  const addTag = () => {
    const trimmed = draft.trim();
    if (trimmed && !value.includes(trimmed)) {
      onChange([...value, trimmed]);
    }
    setDraft('');
  };
  return (
    <div className="rounded-lg border border-zinc-200 dark:border-white/[0.1] bg-white dark:bg-[#16161a] p-2 space-y-2">
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {value.map((tag) => (
            <Badge key={tag} variant="accent" className="pr-1">
              {tag}
              <button
                type="button"
                onClick={() => onChange(value.filter((t) => t !== tag))}
                className="ml-0.5 hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <input
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            addTag();
          }
        }}
        onBlur={addTag}
        placeholder={placeholder}
        className="w-full bg-transparent text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 focus:outline-none"
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  maxWidth = 'max-w-2xl',
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-xs p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className={`w-full ${maxWidth} max-h-[90vh] flex flex-col rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111114] shadow-2xl overflow-hidden`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-200 dark:border-white/[0.08]">
          <div>
            <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">{title}</h3>
            {subtitle && <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bg-[var(--nexus-accent-soft)] text-[var(--nexus-accent)] flex items-center justify-center mb-3">
        <Icon className="w-6 h-6" />
      </div>
      <h4 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">{title}</h4>
      <p className="text-xs text-zinc-500 max-w-sm mt-1 mb-4">{description}</p>
      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Delete',
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  onConfirm: () => Promise<void> | void;
  onCancel: () => void;
}) {
  const [busy, setBusy] = useState(false);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-white/10 bg-white dark:bg-[#111114] p-5 shadow-2xl space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-rose-500/12 text-rose-500">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-semibold">{title}</h3>
            <p className="text-xs text-zinc-500 mt-1">{description}</p>
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <Button variant="secondary" onClick={onCancel} disabled={busy}>
            Cancel
          </Button>
          <Button
            variant="danger"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onConfirm();
                onCancel();
              } finally {
                setBusy(false);
              }
            }}
          >
            {busy ? 'Working...' : confirmLabel}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function FilePreviewModal({
  file,
  onClose,
}: {
  file: VaultFile | null;
  onClose: () => void;
}) {
  if (!file) return null;
  const previewUrl = getFilePreviewUrl(file.id);
  const downloadUrl = getFileDownloadUrl(file.id);
  const isImage = file.mime_type.startsWith('image/');
  const isPdf = file.mime_type === 'application/pdf' || file.original_name.toLowerCase().endsWith('.pdf');

  return (
    <Modal
      open={!!file}
      onClose={onClose}
      title={file.original_name}
      subtitle={`${file.category} · ${formatBytes(file.size_bytes)} · ${file.mime_type}`}
      maxWidth="max-w-5xl"
    >
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {file.tags.map((t) => (
              <Badge key={t} variant="outline">{t}</Badge>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <a
              href={previewUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-200 dark:border-white/10 hover:bg-zinc-100 dark:hover:bg-white/[0.06]"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open in Tab
            </a>
            <a
              href={downloadUrl}
              download={file.original_name}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--nexus-accent)] text-white"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </a>
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-black/40 overflow-hidden min-h-[420px] flex items-center justify-center">
          {isPdf ? (
            <iframe src={previewUrl} title={file.original_name} className="w-full h-[70vh]" />
          ) : isImage ? (
            <img src={previewUrl} alt={file.original_name} className="max-h-[70vh] object-contain" />
          ) : (
            <div className="text-center p-10 space-y-3">
              <FileText className="w-12 h-12 mx-auto text-zinc-400" />
              <p className="text-sm font-medium">Inline preview is supported for PDFs and images.</p>
              <p className="text-xs text-zinc-500">Download this file to inspect it locally.</p>
              <a
                href={downloadUrl}
                download={file.original_name}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-medium bg-[var(--nexus-accent)] text-white"
              >
                <Download className="w-3.5 h-3.5" /> Download {file.original_name}
              </a>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
