import { useEffect, useState } from 'react';
import { ArrowRight, Shield, UserPlus, LogIn } from 'lucide-react';
import { useNexus } from '../context/NexusContext';
import { apiFetch } from '../lib/api';
import { Button, Card, Field, Input } from '../components/ui/UIPrimitives';

interface AuthStatus {
  user_count: number;
  allow_registration: boolean;
  default_account_username: string | null;
  default_password_unset: boolean;
}

export function LoginView() {
  const { login, register, notify } = useNexus();
  const [status, setStatus] = useState<AuthStatus | null>(null);
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [includeTemplate, setIncludeTemplate] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    apiFetch<AuthStatus>('/api/auth/status')
      .then((s) => {
        setStatus(s);
        if (s.default_account_username && !username) {
          setUsername(s.default_account_username);
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await login(username, password);
        notify('Signed in to NEXUS');
      } else {
        await register(username, displayName || username, password, includeTemplate);
        notify('Workspace created! Welcome to NEXUS');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  const quickEnterDefault = async () => {
    if (!status?.default_account_username) return;
    setBusy(true);
    setError('');
    try {
      await login(status.default_account_username, '');
      notify('Opened your existing workspace (set a password in Settings anytime)');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#09090b] text-zinc-100 p-4">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-[var(--nexus-accent)] text-white flex items-center justify-center mx-auto shadow-lg">
            <Shield className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">NEXUS Command Center</h1>
          <p className="text-xs text-zinc-400">
            Private, isolated workspaces for resumes, projects, certificates, and notes.
          </p>
        </div>

        {status?.default_password_unset && status.default_account_username && (
          <Card className="p-4 border-[var(--nexus-accent)]/40 bg-[var(--nexus-accent-soft)]/30 space-y-2.5">
            <div className="text-xs font-medium text-zinc-200">
              Existing local workspace detected for <span className="font-mono font-bold">@{status.default_account_username}</span>
            </div>
            <p className="text-[11px] text-zinc-400">
              No password is set on this account yet. Continue right in, or create a separate account for a friend below.
            </p>
            <Button type="button" size="sm" onClick={quickEnterDefault} disabled={busy} className="w-full">
              Continue as @{status.default_account_username} <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Card>
        )}

        <Card className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-zinc-900 border border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                mode === 'login' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" /> Sign In
            </button>
            {status?.allow_registration !== false && (
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setUsername('');
                  setPassword('');
                  setError('');
                }}
                className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium transition cursor-pointer ${
                  mode === 'register' ? 'bg-zinc-800 text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" /> Create Account
              </button>
            )}
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === 'register' && (
              <Field label="Your Name">
                <Input
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Aarav"
                />
              </Field>
            )}

            <Field label="Username">
              <Input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="lowercase, e.g. shivang or aarav"
              />
            </Field>

            <Field label="Password" hint={mode === 'login' ? 'Leave blank if unset' : 'Min 4 characters'}>
              <Input
                type="password"
                required={mode === 'register'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </Field>

            {mode === 'register' && (
              <label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={includeTemplate}
                  onChange={(e) => setIncludeTemplate(e.target.checked)}
                />
                Include starter learning paths & skills template
              </label>
            )}

            <Button type="submit" disabled={busy} className="w-full">
              {busy
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In to Workspace'
                : 'Create Private Workspace'}
            </Button>
          </form>
        </Card>
      </div>
    </div>
  );
}
