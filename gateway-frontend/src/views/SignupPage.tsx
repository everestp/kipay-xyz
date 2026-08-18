import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';


import { useToast } from '@/lib/toast';
import { authApi } from '@/api/auth'; // <--- Import real auth API service
import { ArrowRight, Building2, Check, Chrome, Github, Lock, Mail } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';



export function SignupPage() {

  const { showToast } = useToast();
  const [businessName, setBusinessName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate()
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!businessName || !email || !password || !agreed) return;

    setLoading(true);
    try {
      // Calls POST /api/v1/auth/register with { business_name, email, password }
      await authApi.register({ business_name: businessName, email:email, password });

      // setAuthSignup(businessName);
      showToast("Account created! Please Login  .", 'success');
      navigate('/login');
    } catch (err: any) {
      const errorMsg = err.response?.data?.message || err.message || 'Failed to create account';
      showToast(errorMsg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8" style={{ background: 'var(--bg-primary)' }}>
      <div className="absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />
      <div className="absolute inset-0 bg-grid opacity-20" />

      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-md">
        <div className="glass rounded-2xl border p-8 shadow-2xl" style={{ borderColor: 'var(--glass-border)' }}>
          <div className="mb-8 flex flex-col items-center">
            <Logo size="lg" />
            <h1 className="mt-6 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Create your account</h1>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Start accepting crypto payments in minutes</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Business Name</label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" style={{ color: 'var(--text-muted)' }} />
                <input
                  type="text"
                  required
                  placeholder="Kipay Inc."
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full rounded-lg border py-2.5 pl-10 pr-4 text-sm outline-none transition-colors focus:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                />
              </div>
            </div>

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
              <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Password</label>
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

            <label className="flex cursor-pointer items-start gap-2.5">
              <button
                type="button"
                onClick={() => setAgreed(!agreed)}
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-all ${
                  agreed ? 'border-brand-500 bg-brand-500' : ''
                }`}
                style={{ borderColor: agreed ? undefined : 'var(--border-color)' }}
              >
                {agreed && <Check className="h-3.5 w-3.5 text-white" />}
              </button>
              <span className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                I agree to the{' '}
                <a href="#terms" className="font-medium text-brand-500 hover:text-brand-600">Terms of Service</a> and{' '}
                <a href="#privacy" className="font-medium text-brand-500 hover:text-brand-600">Privacy Policy</a>
              </span>
            </label>

            <button
              type="submit"
              disabled={loading || !businessName || !email || !password || !agreed}
              className="group flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 disabled:opacity-50"
            >
              {loading ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  Create Account
                  <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </>
              )}
            </button>
          </form>

          <div className="my-6 flex items-center gap-3">
            <div className="h-px flex-1" style={{ background: 'var(--border-color)' }} />
            <span className="text-xs" style={{ color: 'var(--text-muted)' }}>OR SIGN UP WITH</span>
            <div className="h-px flex-1" style={{ background: 'var(--border-color)' }} />
          </div>



          <p className="mt-6 text-center text-sm" style={{ color: 'var(--text-secondary)' }}>
            Already have an account?{' '}
            <button onClick={() => navigate('/login')} className="font-semibold text-brand-500 hover:text-brand-600">
              Sign in
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
