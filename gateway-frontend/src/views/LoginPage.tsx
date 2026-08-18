import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/lib/toast';
import { authApi } from '@/api/auth'; // <--- Import the real auth API service
import { ArrowRight, Chrome, Github, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';


export function LoginPage() {
  const { login: setAuthUser } = useAuth(); // rename or use standard context login
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
const navigate = useNavigate()
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;
    console.log("This is the email and password",email,password)

    setLoading(true);
    try {
      // Calls POST /api/v1/auth/login with { email, password }
      const data = await authApi.login({ email, password });

      // Save auth token or update context state if your useAuth accepts it
      // authApi.login already sets localStorage.setItem('auth_token', res.data.token)
      setAuthUser(data.email || email);

      showToast('Signed in successfully. Welcome back!', 'success');
      navigate('/dashboard');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Invalid email or password';
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4" style={{ background: 'var(--bg-primary)' }}>
      <div className="absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />
      <div className="absolute inset-0 bg-grid opacity-20" />

      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-md">
        <div className="glass rounded-2xl border p-8 shadow-2xl" style={{ borderColor: 'var(--glass-border)' }}>
          <div className="mb-8 flex flex-col items-center">
            <Logo size="lg" />
            <h1 className="mt-6 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Welcome back</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Sign in to your merchant dashboard</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Work Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="email"
                  required
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Secure Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 disabled:opacity-50"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  Sign In
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: 'var(--border-color)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>OR CONTINUE WITH</span>
            <div className="h-px flex-1" style={{ background: 'var(--border-color)' }} />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
              onClick={() => {
                setAuthUser('github-user@Kipay.xyz');
                showToast('Signed in with GitHub', 'success');
                navigate('/dashboard');
              }}
              className="flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition-all hover:border-brand-500"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', background: 'var(--bg-tertiary)' }}
            >
              <Github className="h-4 w-4" />
              GitHub
            </button>
            <button
              onClick={() => {
                setAuthUser('google-user@Kipay.xyz');
                showToast('Signed in with Google', 'success');
                navigate('/dashboard');
              }}
              className="flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-medium transition-all hover:border-brand-500"
              style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', background: 'var(--bg-tertiary)' }}
            >
              <Chrome className="h-4 w-4" />
              Google
            </button>
          </div>

          <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            Don't have an account?{' '}
            <button onClick={() => navigate('/signup')} className="font-semibold text-brand-500 hover:text-brand-600">
              Sign up
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
