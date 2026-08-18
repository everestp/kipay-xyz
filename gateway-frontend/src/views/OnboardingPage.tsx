import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import type { Route } from '@/lib/router';
import { useToast } from '@/lib/toast';
import { NETWORK_CURRENCY_MAP, generateWalletAddress } from '@/lib/utils';
import type { SupportedCurrency, SupportedNetwork } from '@/types';
import { ArrowLeft, ArrowRight, Check, Network as NetworkIcon, Wallet } from 'lucide-react';
import { useState } from 'react';

interface OnboardingPageProps {
  navigate: (to: Route) => void;
}

export function OnboardingPage({ navigate }: OnboardingPageProps) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [currency, setCurrency] = useState<SupportedCurrency>('USDT');
  const [network, setNetwork] = useState<SupportedNetwork>('polygon');
  const [walletAddress, setWalletAddress] = useState('');
  const [launching, setLaunching] = useState(false);

  const availableCurrencies = NETWORK_CURRENCY_MAP[network];

  const handleNetworkChange = (n: SupportedNetwork) => {
    setNetwork(n);
    const currencies = NETWORK_CURRENCY_MAP[n];
    if (!currencies.includes(currency)) {
      setCurrency(currencies[0]);
    }
  };

  const handleGenerate = () => {
    setWalletAddress(generateWalletAddress(network));
  };

  const handleLaunch = () => {
    setLaunching(true);
    setTimeout(() => {
      showToast('Onboarding complete! Welcome to Kipay.xyz.', 'success');
      navigate('/dashboard');
    }, 1000);
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-8" style={{ background: 'var(--bg-primary)' }}>
      <div className="absolute left-1/2 top-0 h-[400px] w-[600px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[120px]" />
      <div className="absolute inset-0 bg-grid opacity-20" />

      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>

      <div className="relative w-full max-w-lg">
        <div className="mb-6 flex flex-col items-center">
          <Logo size="lg" />
          <h1 className="mt-6 text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>Set up your account</h1>
          <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>Configure your payout preferences to get started</p>
        </div>

        {/* Progress */}
        <div className="mb-8 flex items-center justify-center gap-2">
          {[1, 2].map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all ${
                  s <= step ? 'bg-brand-500 text-white' : ''
                }`}
                style={s > step ? { background: 'var(--bg-tertiary)', color: 'var(--text-muted)', border: '1px solid var(--border-color)' } : {}}
              >
                {s < step ? <Check className="h-4 w-4" /> : s}
              </div>
              {s < 2 && (
                <div className="h-0.5 w-16" style={{ background: s < step ? 'var(--brand-500)' : 'var(--border-color)' }} />
              )}
            </div>
          ))}
        </div>

        <div className="glass rounded-2xl border p-8 shadow-2xl" style={{ borderColor: 'var(--glass-border)' }}>
          {step === 1 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <NetworkIcon className="h-5 w-5 text-brand-500" />
                  <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Select Payout Currency & Network</h2>
                </div>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>Choose your primary receiving currency and blockchain network.</p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Network</label>
                <div className="grid grid-cols-3 gap-2">
                  {(['polygon', 'solana', 'ethereum'] as SupportedNetwork[]).map((n) => (
                    <button
                      key={n}
                      onClick={() => handleNetworkChange(n)}
                      className={`rounded-lg border py-3 text-sm font-medium capitalize transition-all ${
                        network === n ? 'border-brand-500 bg-brand-500/10 text-brand-500' : ''
                      }`}
                      style={network !== n ? { borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' } : {}}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>Currency</label>
                <div className="grid grid-cols-3 gap-2">
                  {availableCurrencies.map((c) => (
                    <button
                      key={c}
                      onClick={() => setCurrency(c)}
                      className={`rounded-lg border py-3 text-sm font-medium transition-all ${
                        currency === c ? 'border-brand-500 bg-brand-500/10 text-brand-500' : ''
                      }`}
                      style={currency !== c ? { borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' } : {}}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-lg p-4" style={{ background: 'var(--bg-tertiary)' }}>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  You'll receive <span className="font-semibold text-brand-500">{currency}</span> payments settled on the{' '}
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>{network}</span> network.
                </p>
              </div>

              <button
                onClick={() => setStep(2)}
                className="group flex w-full items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600"
              >
                Continue
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-fade-in">
              <div>
                <div className="mb-4 flex items-center gap-2">
                  <Wallet className="h-5 w-5 text-brand-500" />
                  <h2 className="text-lg font-semibold" style={{ color: 'var(--text-primary)' }}>Add Your Receiving Wallet</h2>
                </div>
                <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Enter the wallet address where you'd like to receive {currency} payments on {network}.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium" style={{ color: 'var(--text-secondary)' }}>
                  {currency} Wallet Address ({network})
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={network === 'solana' ? 'Enter your Solana wallet address...' : '0x...'}
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    className="flex-1 rounded-lg border px-3 py-2.5 text-sm outline-none transition-colors focus:border-brand-500"
                    style={{ borderColor: 'var(--border-color)', background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}
                  />
                  <button
                    onClick={handleGenerate}
                    className="rounded-lg border px-4 py-2.5 text-sm font-medium transition-all hover:border-brand-500"
                    style={{ borderColor: 'var(--border-color)', color: 'var(--text-secondary)', background: 'var(--bg-tertiary)' }}
                  >
                    Generate
                  </button>
                </div>
                <p className="mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                  Click Generate to create a demo address, or paste your own.
                </p>
              </div>

              <div className="rounded-lg p-4" style={{ background: 'var(--bg-tertiary)' }}>
                <div className="flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Currency</span>
                  <span className="font-semibold text-brand-500">{currency}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Network</span>
                  <span className="font-semibold capitalize" style={{ color: 'var(--text-primary)' }}>{network}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-sm">
                  <span style={{ color: 'var(--text-secondary)' }}>Fee</span>
                  <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>0.5% per transaction</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex items-center justify-center gap-2 rounded-lg border px-4 py-3 text-sm font-medium transition-all hover:border-brand-500"
                  style={{ borderColor: 'var(--border-color)', color: 'var(--text-primary)', background: 'var(--bg-tertiary)' }}
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  onClick={handleLaunch}
                  disabled={!walletAddress || launching}
                  className="group flex flex-1 items-center justify-center gap-2 rounded-lg bg-brand-500 py-3 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all hover:bg-brand-600 disabled:opacity-50"
                >
                  {launching ? (
                    <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  ) : (
                    <>
                      Launch Dashboard
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
