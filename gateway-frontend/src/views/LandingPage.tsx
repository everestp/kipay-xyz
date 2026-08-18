import { ArchitectureSection } from '@/components/ArchitectureSection';
import { Logo } from '@/components/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useAuth } from '@/lib/auth';

import {
  Activity,
  ArrowDown,
  ArrowRight,
  Check,
  ChevronRight,
  CircleDollarSign,
  Code2,
  Copy,
  Layers3,
  Network,
  Shield,
  Terminal,
  TrendingDown,
  Webhook,
  Zap,
} from 'lucide-react';

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

/* =========================================================
   LANDING PAGE
========================================================= */

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const handlePrimaryAction = () => {
    if (isAuthenticated) {
      navigate('/dashboard');
    } else {
      navigate('/signup');
    }
  };

  return (
    <div
      className="min-h-screen overflow-hidden"
      style={{ background: 'var(--bg-primary)' }}
    >
      <NavBar
        isAuthenticated={isAuthenticated}
      />

      <Hero
        isAuthenticated={isAuthenticated}
        onPrimaryAction={handlePrimaryAction}
      />

      <SocialProof />

      <ArchitectureSection />

      <Features />

      <FeeCalculator />

      <CTASection
        isAuthenticated={isAuthenticated}
      />

      <Footer />
    </div>
  );
}

/* =========================================================
   NAVBAR
========================================================= */

function NavBar({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const navigate = useNavigate();

  return (
    <header
      className="sticky top-0 z-50 border-b backdrop-blur-xl"
      style={{
        borderColor: 'var(--border-color)',
        background: 'color-mix(in srgb, var(--bg-primary) 82%, transparent)',
      }}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-6">
        <Logo />

        <nav className="hidden items-center gap-8 md:flex">
          {['Features', 'Pricing', 'Docs', 'Savings'].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase()}`}
              className="group relative py-2 text-sm font-medium transition-colors hover:text-brand-500"
              style={{ color: 'var(--text-secondary)' }}
            >
              {item}

              <span className="absolute bottom-0 left-0 h-px w-0 bg-brand-500 transition-all duration-300 group-hover:w-full" />
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 sm:gap-3">
          <ThemeToggle />

          {isAuthenticated ? (
            <button
              onClick={() => navigate('/dashboard')}
              className="hidden rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:text-brand-500 sm:block"
              style={{ color: 'var(--text-secondary)' }}
            >
              Dashboard
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="hidden rounded-lg px-4 py-2 text-sm font-medium transition-colors hover:text-brand-500 sm:block"
              style={{ color: 'var(--text-secondary)' }}
            >
              Log In
            </button>
          )}

          <button
            onClick={() =>
              isAuthenticated
                ? navigate('/dashboard')
                : navigate('/signup')
            }
            className="group inline-flex items-center gap-1.5 rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-brand-500/20 transition-all duration-300 hover:-translate-y-0.5 hover:bg-brand-600 hover:shadow-brand-500/40"
          >
            {isAuthenticated ? 'Dashboard' : 'Get Started'}

            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>
    </header>
  );
}

/* =========================================================
   HERO
========================================================= */

function Hero({
  isAuthenticated,
  onPrimaryAction,
}: {
  isAuthenticated: boolean;
  onPrimaryAction: () => void;
}) {
  const navigate = useNavigate();

  return (
    <section className="relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 bg-grid opacity-20" />

      <div className="pointer-events-none absolute left-1/2 top-[-250px] h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-brand-500/10 blur-[150px]" />

      <div className="pointer-events-none absolute left-[-250px] top-[300px] h-[400px] w-[400px] rounded-full bg-cyan-500/5 blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-5 pb-20 pt-16 sm:px-6 sm:pb-24 sm:pt-20 lg:pt-24">
        <div className="grid items-center gap-14 lg:grid-cols-[0.95fr_1.05fr] lg:gap-12">
          {/* LEFT */}
          <div className="max-w-2xl">
            <div
              className="mb-6 inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-lg backdrop-blur-md"
              style={{
                borderColor: 'var(--border-color)',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
              </span>

              Crypto payment infrastructure for the modern web
            </div>

            <h1
              className="text-4xl font-bold leading-[1.05] tracking-[-0.04em] sm:text-5xl md:text-6xl lg:text-[4.35rem]"
              style={{ color: 'var(--text-primary)' }}
            >
              Move money
              <br />

              <span className="text-gradient">
                at internet speed.
              </span>
            </h1>

            <p
              className="mt-6 max-w-xl text-base leading-7 sm:text-lg"
              style={{ color: 'var(--text-secondary)' }}
            >
              Accept USDT, USDC, POL, and ETH across multiple
              networks with a single developer-first payment
              gateway. Fast settlement, stablecoin-native,
              and built to scale.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                onClick={onPrimaryAction}
                className="group inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-6 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-500/25 transition-all duration-300 hover:-translate-y-1 hover:bg-brand-600 hover:shadow-brand-500/40"
              >
                {isAuthenticated
                  ? 'Go to Dashboard'
                  : 'Start Building Free'}

                <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
              </button>

              <button
                onClick={() => navigate('/dashboard')}
                className="group inline-flex items-center justify-center gap-2 rounded-xl border px-6 py-3.5 text-sm font-semibold transition-all duration-300 hover:-translate-y-1 hover:border-brand-500 hover:text-brand-500"
                style={{
                  borderColor: 'var(--border-color)',
                  color: 'var(--text-primary)',
                  background: 'var(--bg-secondary)',
                }}
              >
                <Terminal className="h-4 w-4" />

                View Live Demo

                <ArrowRight className="h-3.5 w-3.5 opacity-0 transition-all group-hover:translate-x-1 group-hover:opacity-100" />
              </button>
            </div>

            {/* Trust indicators */}
            <div
              className="mt-9 flex flex-wrap gap-x-6 gap-y-3 border-t pt-6"
              style={{ borderColor: 'var(--border-color)' }}
            >
              <TrustItem
                icon={Shield}
                text="Secure payments"
              />

              <TrustItem
                icon={Network}
                text="Multi-chain"
              />

              <TrustItem
                icon={Zap}
                text="Instant settlement"
              />

              <TrustItem
                icon={Code2}
                text="Developer-first"
              />
            </div>
          </div>

          {/* RIGHT */}
          <GatewayVisualization />
        </div>

        {/* Developer snippet */}
        <div className="mx-auto mt-16 max-w-5xl lg:mt-20">
          <CodeSnippet />
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   TRUST ITEM
========================================================= */

function TrustItem({
  icon: Icon,
  text,
}: {
  icon: typeof Shield;
  text: string;
}) {
  return (
    <div
      className="flex items-center gap-2 text-xs font-medium"
      style={{ color: 'var(--text-secondary)' }}
    >
      <Icon className="h-3.5 w-3.5 text-brand-500" />
      {text}
    </div>
  );
}

/* =========================================================
   GATEWAY VISUALIZATION
========================================================= */

function GatewayVisualization() {
  return (
    <div className="relative mx-auto h-[470px] w-full max-w-[600px] sm:h-[520px]">
      {/* Outer glow */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[280px] w-[280px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-[90px]" />

      {/* Network rings */}
      <div className="absolute left-1/2 top-1/2 h-[330px] w-[330px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand-500/10" />

      <div className="absolute left-1/2 top-1/2 h-[250px] w-[250px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand-500/10" />

      <div className="absolute left-1/2 top-1/2 h-[170px] w-[170px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand-500/10" />

      {/* Connection lines */}
      <div className="absolute left-1/2 top-[110px] h-[120px] w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-brand-500/50 to-brand-500/10" />

      <div className="absolute bottom-[105px] left-1/2 h-[115px] w-px -translate-x-1/2 bg-gradient-to-t from-transparent via-brand-500/50 to-brand-500/10" />

      <div className="absolute left-[22%] top-1/2 h-px w-[145px] bg-gradient-to-r from-transparent via-brand-500/40 to-brand-500/10" />

      <div className="absolute right-[22%] top-1/2 h-px w-[145px] bg-gradient-to-l from-transparent via-brand-500/40 to-brand-500/10" />

      {/* Animated connection dots */}
      <div className="absolute left-1/2 top-[145px] h-2 w-2 -translate-x-1/2 animate-pulse rounded-full bg-brand-500 shadow-lg shadow-brand-500/70" />

      <div className="absolute bottom-[145px] left-1/2 h-2 w-2 -translate-x-1/2 animate-pulse rounded-full bg-brand-500 shadow-lg shadow-brand-500/70" />

      {/* Token cards */}
      <CryptoToken
        symbol="ETH"
        label="Ethereum"
        position="left-[5%] top-[22%]"
        color="text-violet-400"
        delay="delay-0"
      />

      <CryptoToken
        symbol="USDC"
        label="USD Coin"
        position="right-[4%] top-[23%]"
        color="text-blue-400"
        delay="delay-150"
      />

      <CryptoToken
        symbol="USDT"
        label="Tether"
        position="left-[3%] bottom-[20%]"
        color="text-emerald-400"
        delay="delay-300"
      />

      <CryptoToken
        symbol="SOL"
        label="Solana"
        position="right-[4%] bottom-[20%]"
        color="text-cyan-400"
        delay="delay-500"
      />

      {/* Top transaction */}
      <div
        className="absolute left-1/2 top-[28px] -translate-x-1/2 animate-pulse rounded-xl border px-3 py-2 shadow-lg backdrop-blur-md"
        style={{
          borderColor: 'var(--border-color)',
          background: 'var(--bg-secondary)',
        }}
      >
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />

          <span
            className="text-[10px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            Payment detected
          </span>

          <span
            className="font-mono text-[10px]"
            style={{ color: 'var(--text-muted)' }}
          >
            #8F42A
          </span>
        </div>
      </div>

      {/* Main Gateway */}
      <div className="absolute left-1/2 top-1/2 z-20 w-[230px] -translate-x-1/2 -translate-y-1/2 sm:w-[255px]">
        <div
          className="relative overflow-hidden rounded-3xl border p-5 shadow-2xl shadow-brand-500/10 backdrop-blur-xl"
          style={{
            borderColor: 'color-mix(in srgb, var(--border-color) 90%, #7c3aed)',
            background: 'var(--bg-secondary)',
          }}
        >
          {/* Top glow */}
          <div className="absolute left-1/2 top-0 h-20 w-32 -translate-x-1/2 rounded-full bg-brand-500/20 blur-3xl" />

          <div className="relative">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-500/10 ring-1 ring-brand-500/20">
                  <Layers3 className="h-4 w-4 text-brand-500" />
                </div>

                <div>
                  <p
                    className="text-xs font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    Kipay Gateway
                  </p>

                  <p
                    className="text-[9px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Payment infrastructure
                  </p>
                </div>
              </div>

              <span className="flex h-2 w-2 animate-pulse rounded-full bg-emerald-400 shadow-lg shadow-emerald-400/50" />
            </div>

            <div
              className="my-5 rounded-2xl border p-4"
              style={{
                borderColor: 'var(--border-color)',
                background: 'var(--bg-tertiary)',
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="text-[10px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Payment amount
                </span>

                <span
                  className="text-[10px] font-medium text-brand-500"
                >
                  USDC
                </span>
              </div>

              <div className="mt-1 text-2xl font-bold tracking-tight">
                <span style={{ color: 'var(--text-primary)' }}>
                  $249.00
                </span>
              </div>

              <div className="mt-3 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-brand-500/10">
                  <div className="h-full w-full animate-pulse rounded-full bg-brand-500" />
                </div>

                <span
                  className="text-[9px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  processing
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-500/10">
                <Check className="h-3.5 w-3.5 text-emerald-400" />
              </div>

              <div className="flex-1">
                <p
                  className="text-[10px] font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  Network verified
                </p>

                <p
                  className="text-[9px]"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Polygon • 0x82...91F
                </p>
              </div>

              <ArrowRight className="h-3 w-3 text-brand-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Bottom settlement */}
      <div
        className="absolute bottom-[30px] left-1/2 -translate-x-1/2 rounded-xl border px-4 py-2.5 shadow-lg backdrop-blur-md"
        style={{
          borderColor: 'var(--border-color)',
          background: 'var(--bg-secondary)',
        }}
      >
        <div className="flex items-center gap-2">
          <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/10">
            <Check className="h-3 w-3 text-emerald-400" />
          </div>

          <div>
            <p
              className="text-[10px] font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Settlement complete
            </p>

            <p
              className="text-[9px]"
              style={{ color: 'var(--text-muted)' }}
            >
              Merchant balance updated
            </p>
          </div>
        </div>
      </div>

      {/* Floating network labels */}
      <FloatingLabel
        position="left-[10%] top-[5%]"
        text="MULTI-CHAIN"
      />

      <FloatingLabel
        position="right-[8%] top-[5%]"
        text="0.5% FEE"
      />

      <FloatingLabel
        position="left-[12%] bottom-[5%]"
        text="SECURED"
      />

      <FloatingLabel
        position="right-[10%] bottom-[5%]"
        text="INSTANT"
      />
    </div>
  );
}

/* =========================================================
   CRYPTO TOKEN
========================================================= */

function CryptoToken({
  symbol,
  label,
  position,
  color,
  delay,
}: {
  symbol: string;
  label: string;
  position: string;
  color: string;
  delay: string;
}) {
  return (
    <div
      className={`absolute ${position} z-10 animate-bounce ${delay}`}
      style={{ animationDuration: '3.5s' }}
    >
      <div
        className="group flex items-center gap-2 rounded-2xl border px-3 py-2 shadow-xl backdrop-blur-md transition-all duration-300 hover:scale-110 hover:border-brand-500/40"
        style={{
          borderColor: 'var(--border-color)',
          background: 'var(--bg-secondary)',
        }}
      >
        <div className={`flex h-8 w-8 items-center justify-center rounded-xl bg-brand-500/10 ${color}`}>
          <CircleDollarSign className="h-4 w-4" />
        </div>

        <div>
          <p
            className="text-[10px] font-bold"
            style={{ color: 'var(--text-primary)' }}
          >
            {symbol}
          </p>

          <p
            className="text-[8px]"
            style={{ color: 'var(--text-muted)' }}
          >
            {label}
          </p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   FLOATING LABEL
========================================================= */

function FloatingLabel({
  position,
  text,
}: {
  position: string;
  text: string;
}) {
  return (
    <div
      className={`absolute ${position} hidden rounded-full border px-2.5 py-1.5 text-[8px] font-semibold tracking-wider sm:block`}
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-secondary)',
        color: 'var(--text-muted)',
      }}
    >
      {text}
    </div>
  );
}

/* =========================================================
   CODE SNIPPET
========================================================= */

function CodeSnippet() {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState(0);

  const tabs = [
    {
      label: 'checkout.js',
      code: `<script src="https://cdn.Kipay.xyz/checkout.js"></script>
<script>
  Kipay.open({
    key: "pc_live_9x8f3k7d...",
    invoiceId: "inv_a1b2c3",
    onSuccess: (r) => console.log("Paid!", r.txHash),
    onDismiss: () => console.log("Checkout closed"),
  });
</script>`,
    },
    {
      label: 'node.js',
      code: `import { Kipay } from "@Kipay/sdk";

const Kipay = new Kipay("pc_live_9x8f3k7d...");

const invoice = await Kipay.invoices.create({
  amount: 49.99,
  currency: "USDC",
  network: "polygon",
});`,
    },
  ];

  return (
    <div
      id="docs"
      className="overflow-hidden rounded-2xl border shadow-2xl shadow-black/10"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-secondary)',
      }}
    >
      <div
        className="flex items-center justify-between border-b px-4 py-3"
        style={{ borderColor: 'var(--border-color)' }}
      >
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <div className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <div className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
          </div>

          <span
            className="ml-3 text-xs font-medium"
            style={{ color: 'var(--text-muted)' }}
          >
            integration.tsx
          </span>
        </div>

        <button
          onClick={() => {
            navigator.clipboard.writeText(
              tabs[activeTab].code,
            );

            setCopied(true);

            setTimeout(() => {
              setCopied(false);
            }, 2000);
          }}
          className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-brand-500/10 hover:text-brand-500"
          style={{ color: 'var(--text-muted)' }}
        >
          {copied ? (
            <Check className="h-3.5 w-3.5 text-brand-500" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}

          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      <div
        className="flex border-b"
        style={{ borderColor: 'var(--border-color)' }}
      >
        {tabs.map((tab, i) => (
          <button
            key={tab.label}
            onClick={() => setActiveTab(i)}
            className={`px-4 py-2.5 text-xs font-medium transition-colors ${i === activeTab
                ? 'border-b-2 border-brand-500 text-brand-500'
                : ''
              }`}
            style={{
              color:
                i === activeTab
                  ? undefined
                  : 'var(--text-muted)',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <pre
        className="overflow-x-auto p-5 text-xs leading-relaxed scrollbar-thin sm:text-sm"
        style={{ background: 'var(--code-bg)' }}
      >
        <code
          className="font-mono"
          style={{ color: 'var(--text-primary)' }}
        >
          {tabs[activeTab].code.split('\n').map((line, i) => (
            <div key={i}>
              <span
                className="mr-4 inline-block w-4 select-none text-right"
                style={{ color: 'var(--text-faint)' }}
              >
                {i + 1}
              </span>

              <span
                dangerouslySetInnerHTML={{
                  __html: highlightCode(line),
                }}
              />
            </div>
          ))}
        </code>
      </pre>
    </div>
  );
}

function highlightCode(line: string): string {
  return line
    .replace(
      /(".*?")/g,
      '<span style="color:#34d399">$1</span>',
    )
    .replace(
      /\b(import|from|const|await|async|function|return)\b/g,
      '<span style="color:#60a5fa">$1</span>',
    )
    .replace(
      /\b(Kipay|console)\b/g,
      '<span style="color:#c084fc">$1</span>',
    )
    .replace(
      /(\/\/.*$)/g,
      '<span style="color:var(--text-faint)">$1</span>',
    );
}

/* =========================================================
   SOCIAL PROOF
========================================================= */

function SocialProof() {
  const brands = [
    'Nexus Digital',
    'Hyperion',
    'Quantum Goods',
    'Vertex Labs',
    'Orbital Commerce',
    'FluxKit',
  ];

  return (
    <section
      className="border-y py-12"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-secondary)',
      }}
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-center">
          <div className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-brand-500" />

            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--text-muted)' }}
            >
              Built for high-growth businesses
            </p>
          </div>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-5 sm:gap-x-14">
            {brands.map((brand) => (
              <div
                key={brand}
                className="cursor-default text-base font-bold tracking-tight opacity-40 transition-all duration-300 hover:scale-105 hover:opacity-100"
                style={{ color: 'var(--text-primary)' }}
              >
                {brand}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   FEATURES
========================================================= */

function Features() {
  const features = [
    {
      icon: Network,
      title: 'Multi-Chain Settlement',
      desc: 'Route payments across Polygon, Solana, and Ethereum automatically. Your customers pay on their preferred chain while you receive in your chosen currency.',
    },
    {
      icon: Shield,
      title: 'Absolute Replay Protection',
      desc: 'Every transaction is validated against a unique on-chain txHash. Double-spends and replay attacks are mathematically impossible.',
    },
    {
      icon: Code2,
      title: '1-Line Embeddable SDK',
      desc: 'Drop a single script tag into your page and open a Razorpay-style checkout popup. No redirects, no page reloads, no friction.',
    },
    {
      icon: Webhook,
      title: 'Developer-First API & Webhooks',
      desc: 'RESTful API with typed SDKs for Node, Python, and Go. Real-time webhooks for payment detected, confirmed, and expired events.',
    },
    {
      icon: Zap,
      title: 'Instant Settlement',
      desc: 'No waiting days for bank transfers. Crypto payments settle in minutes with automatic network fee optimization.',
    },
    {
      icon: TrendingDown,
      title: 'Zero Volatility Risk',
      desc: 'Stablecoin-native. Lock in USD pricing and receive USDT or USDC. We handle the crypto-to-USD conversion so you never touch volatility.',
    },
  ];

  return (
    <section id="features" className="relative py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/[0.03] blur-[120px]" />

      <div className="relative mx-auto max-w-7xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div
            className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-secondary)',
              color: 'var(--text-muted)',
            }}
          >
            <Zap className="h-3 w-3 text-brand-500" />
            Payment infrastructure
          </div>

          <h2
            className="text-3xl font-bold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Everything you need to accept crypto,
            <span className="text-gradient">
              {' '}
              nothing you don't.
            </span>
          </h2>

          <p
            className="mt-4 text-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            A payments infrastructure built by developers,
            for developers.
          </p>
        </div>

        <div className="mt-16 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {features.map((f, index) => {
            const Icon = f.icon;

            return (
              <div
                key={f.title}
                className="group relative overflow-hidden rounded-2xl border p-6 transition-all duration-500 hover:-translate-y-1 hover:border-brand-500/40 hover:shadow-xl hover:shadow-brand-500/5"
                style={{
                  borderColor: 'var(--border-color)',
                  background: 'var(--bg-secondary)',
                }}
              >
                <div className="absolute right-0 top-0 h-24 w-24 rounded-full bg-brand-500/0 blur-3xl transition-all duration-500 group-hover:bg-brand-500/10" />

                <div className="relative">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-500/10 ring-1 ring-brand-500/10 transition-all duration-300 group-hover:scale-110 group-hover:bg-brand-500/15 group-hover:ring-brand-500/20">
                      <Icon className="h-5 w-5 text-brand-500" />
                    </div>

                    <span
                      className="text-[10px] font-mono"
                      style={{ color: 'var(--text-faint)' }}
                    >
                      0{index + 1}
                    </span>
                  </div>

                  <h3
                    className="mt-6 text-lg font-semibold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {f.title}
                  </h3>

                  <p
                    className="mt-2 text-sm leading-relaxed"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {f.desc}
                  </p>

                  <div className="mt-6 flex items-center gap-1 text-xs font-semibold text-brand-500 opacity-0 transition-all duration-300 group-hover:opacity-100">
                    Learn more
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-1" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   FEE CALCULATOR
========================================================= */

function FeeCalculator() {
  const [volume, setVolume] = useState(50000);

  const traditionalFee =
    volume * 0.029 + 0.30 * (volume / 50);

  const pineconeFee = volume * 0.005;

  const savings = traditionalFee - pineconeFee;

  const savingsPct =
    traditionalFee > 0
      ? (savings / traditionalFee) * 100
      : 0;

  return (
    <section
      id="calculator"
      className="relative overflow-hidden py-24"
      style={{ background: 'var(--bg-secondary)' }}
    >
      <div className="pointer-events-none absolute left-1/2 top-0 h-[400px] w-[700px] -translate-x-1/2 rounded-full bg-brand-500/5 blur-[120px]" />

      <div className="relative mx-auto max-w-4xl px-6">
        <div className="text-center">
          <div className="mx-auto mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-primary)',
              color: 'var(--text-muted)',
            }}
          >
            <TrendingDown className="h-3 w-3 text-brand-500" />
            Cost calculator
          </div>

          <h2
            className="text-3xl font-bold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            See how much you'd save
          </h2>

          <p
            className="mt-4 text-lg"
            style={{ color: 'var(--text-secondary)' }}
          >
            Compare Kipay.xyz fees vs traditional payment
            gateways.
          </p>
        </div>

        <div
          className="mt-12 rounded-3xl border p-6 shadow-2xl sm:p-8"
          style={{
            borderColor: 'var(--border-color)',
            background: 'var(--bg-primary)',
          }}
        >
          <div className="mb-8">
            <div className="mb-4 flex items-end justify-between gap-4">
              <label
                className="text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Monthly payment volume
              </label>

              <span
                className="text-2xl font-bold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-primary)' }}
              >
                ${volume.toLocaleString()}
              </span>
            </div>

            <input
              type="range"
              min="1000"
              max="1000000"
              step="1000"
              value={volume}
              onChange={(e) =>
                setVolume(Number(e.target.value))
              }
              className="h-2 w-full cursor-pointer accent-brand-500"
            />

            <div
              className="mt-2 flex justify-between text-xs"
              style={{ color: 'var(--text-muted)' }}
            >
              <span>$1K</span>
              <span>$1M</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <CalculatorCard
              icon={Activity}
              title="Traditional Gateway"
              amount={`$${traditionalFee.toFixed(0)}/mo`}
              description="2.9% + $0.30 per transaction"
              iconColor="text-rose-400"
            />

            <CalculatorCard
              icon={Zap}
              title="Kipay.xyz"
              amount={`$${pineconeFee.toFixed(0)}/mo`}
              description="0.5% flat — no per-tx fee"
              iconColor="text-brand-500"
            />

            <div className="rounded-2xl border-2 border-brand-500/30 bg-brand-500/5 p-5 transition-all hover:border-brand-500/50">
              <div className="flex items-center gap-2">
                <TrendingDown className="h-4 w-4 text-brand-500" />

                <span className="text-sm font-medium text-brand-500">
                  Your Savings
                </span>
              </div>

              <p className="mt-3 text-2xl font-bold text-brand-500">
                ${savings.toFixed(0)}/mo
              </p>

              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                {savingsPct.toFixed(0)}% lower fees
              </p>
            </div>
          </div>

          <div
            className="mt-5 flex flex-col gap-2 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between"
            style={{
              borderColor: 'var(--border-color)',
              background: 'var(--bg-tertiary)',
            }}
          >
            <div>
              <p
                className="text-sm font-medium"
                style={{ color: 'var(--text-secondary)' }}
              >
                Annual savings with Kipay.xyz
              </p>

              <p
                className="mt-1 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                Based on your current monthly payment volume
              </p>
            </div>

            <span className="text-2xl font-bold text-gradient">
              ${(savings * 12).toFixed(0)}/year
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   CALCULATOR CARD
========================================================= */

function CalculatorCard({
  icon: Icon,
  title,
  amount,
  description,
  iconColor,
}: {
  icon: typeof Activity;
  title: string;
  amount: string;
  description: string;
  iconColor: string;
}) {
  return (
    <div
      className="rounded-2xl border p-5 transition-all duration-300 hover:-translate-y-1"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-tertiary)',
      }}
    >
      <div className="flex items-center gap-2">
        <Icon className={`h-4 w-4 ${iconColor}`} />

        <span
          className="text-sm font-medium"
          style={{ color: 'var(--text-secondary)' }}
        >
          {title}
        </span>
      </div>

      <p
        className="mt-3 text-2xl font-bold"
        style={{ color: 'var(--text-primary)' }}
      >
        {amount}
      </p>

      <p
        className="mt-1 text-xs"
        style={{ color: 'var(--text-muted)' }}
      >
        {description}
      </p>
    </div>
  );
}

/* =========================================================
   CTA
========================================================= */

function CTASection({
  isAuthenticated,
}: {
  isAuthenticated: boolean;
}) {
  const navigate = useNavigate();

  return (
    <section className="relative overflow-hidden py-24">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[400px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand-500/10 blur-[130px]" />

      <div className="relative mx-auto max-w-5xl px-6">
        <div
          className="relative overflow-hidden rounded-[2rem] border p-8 text-center shadow-2xl sm:p-14"
          style={{
            borderColor: 'var(--border-color)',
            background: 'var(--bg-secondary)',
          }}
        >
          {/* Decorative nodes */}
          <div className="absolute left-8 top-8 h-2 w-2 animate-pulse rounded-full bg-brand-500 shadow-lg shadow-brand-500/50" />

          <div className="absolute right-10 top-16 h-1.5 w-1.5 animate-pulse rounded-full bg-cyan-400" />

          <div className="absolute bottom-12 left-16 h-1.5 w-1.5 animate-pulse rounded-full bg-violet-400" />

          <div className="absolute bottom-8 right-12 h-2 w-2 animate-pulse rounded-full bg-brand-500" />

          <div className="relative">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-500/10 ring-1 ring-brand-500/20">
              <Network className="h-5 w-5 text-brand-500" />
            </div>

            <h2
              className="mx-auto mt-6 max-w-2xl text-3xl font-bold tracking-tight sm:text-4xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {isAuthenticated
                ? 'Welcome back to Kipay.xyz'
                : 'Start accepting crypto in minutes'}
            </h2>

            <p
              className="mx-auto mt-4 max-w-xl text-base leading-7 sm:text-lg"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isAuthenticated
                ? 'Continue building your payment infrastructure from your dashboard.'
                : 'No setup fees. No monthly minimums. Just 0.5% per transaction.'}
            </p>

            <button
              onClick={() =>
                navigate(
                  isAuthenticated
                    ? '/dashboard'
                    : '/signup',
                )
              }
              className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-brand-500 px-7 py-3.5 text-sm font-semibold text-white shadow-xl shadow-brand-500/25 transition-all duration-300 hover:-translate-y-1 hover:bg-brand-600 hover:shadow-brand-500/40"
            >
              {isAuthenticated
                ? 'Go to Dashboard'
                : 'Get Started Free'}

              <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* =========================================================
   FOOTER
========================================================= */

function Footer() {
  const links = {
    Product: [
      'Features',
      'Pricing',
      'Changelog',
      'Roadmap',
    ],
    Developers: [
      'Documentation',
      'API Reference',
      'SDK Guide',
      'Webhooks',
    ],
    Company: [
      'About',
      'Blog',
      'Careers',
      'Contact',
    ],
    Legal: [
      'Privacy',
      'Terms',
      'Security',
      'Compliance',
    ],
  };

  return (
    <footer
      className="border-t pb-8 pt-16"
      style={{
        borderColor: 'var(--border-color)',
        background: 'var(--bg-secondary)',
      }}
    >
      <div className="mx-auto max-w-7xl px-6">
        <div className="grid grid-cols-2 gap-10 md:grid-cols-5">
          <div className="col-span-2 md:col-span-1">
            <Logo />

            <p
              className="mt-4 max-w-xs text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              Global crypto payments infrastructure for
              modern businesses.
            </p>

            <div
              className="mt-5 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium"
              style={{
                borderColor: 'var(--border-color)',
                background: 'var(--bg-tertiary)',
                color: 'var(--text-secondary)',
              }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-500 opacity-50" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-brand-500" />
              </span>

              All systems operational
            </div>
          </div>

          {Object.entries(links).map(
            ([category, items]) => (
              <div key={category}>
                <h4
                  className="text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {category}
                </h4>

                <ul className="mt-4 space-y-2.5">
                  {items.map((item) => (
                    <li key={item}>
                      <a
                        href={`#${item.toLowerCase()}`}
                        className="text-sm transition-colors hover:text-brand-500"
                        style={{
                          color: 'var(--text-secondary)',
                        }}
                      >
                        {item}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ),
          )}
        </div>

        <div
          className="mt-12 flex flex-col items-center justify-between gap-4 border-t pt-8 sm:flex-row"
          style={{ borderColor: 'var(--border-color)' }}
        >
          <p
            className="text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            © 2026 Kipay.xyz. All rights reserved.
          </p>

          <div
            className="flex items-center gap-6 text-sm"
            style={{ color: 'var(--text-muted)' }}
          >
            <a
              href="#terms"
              className="transition-colors hover:text-brand-500"
            >
              Terms
            </a>

            <a
              href="#privacy"
              className="transition-colors hover:text-brand-500"
            >
              Privacy
            </a>

            <a
              href="#security"
              className="transition-colors hover:text-brand-500"
            >
              Security
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
