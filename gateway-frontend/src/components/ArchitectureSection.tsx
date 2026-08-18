"use client";

import { useEffect, useRef, useState } from "react";

// ─── Types ────────────────────────────────────────────────────────────────────

type LayerColor = "blue" | "purple" | "orange" | "green" | "red" | "yellow";

interface Layer {
  id: string;
  label: string;
  color: LayerColor;
  x: number;
  y: number;
  w: number;
  h: number;
}

interface Node {
  id: string;
  label: string;
  tech: string;
  desc: string;
  logo: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: LayerColor;
  delay?: number;
}

interface Flow {
  id: string;
  d: string;
  color: string;
  packetColor: string;
  duration: number;
  delay: number;
}

interface StepBadge {
  step: number;
  cx: number;
  cy: number;
  color: string;
  fill: string;
}

interface ProtoLabel {
  x: number;
  y: number;
  text: string;
  color: string;
}

// ─── Constants ────────────────────────────────────────────────────────────────

const W = 1260;
const H = 720;

const STYLES: Record<LayerColor, {
  layerBg: string; layerBorder: string;
  labelBg: string; labelBorder: string; labelText: string;
  nodeBg: string; nodeBorder: string;
  titleColor: string; pulse: string;
}> = {
  blue:   { layerBg:"rgba(55,138,221,.05)",   layerBorder:"rgba(55,138,221,.25)",   labelBg:"rgba(55,138,221,.14)",   labelBorder:"rgba(55,138,221,.32)",   labelText:"#378add", nodeBg:"rgba(55,138,221,.08)",   nodeBorder:"rgba(55,138,221,.30)",   titleColor:"#378add", pulse:"#378add" },
  purple: { layerBg:"rgba(127,119,221,.05)",  layerBorder:"rgba(127,119,221,.25)",  labelBg:"rgba(127,119,221,.14)",  labelBorder:"rgba(127,119,221,.32)",  labelText:"#9b94f0", nodeBg:"rgba(127,119,221,.08)",  nodeBorder:"rgba(127,119,221,.30)",  titleColor:"#9b94f0", pulse:"#9b94f0" },
  orange: { layerBg:"rgba(239,159,39,.05)",   layerBorder:"rgba(239,159,39,.25)",   labelBg:"rgba(239,159,39,.14)",   labelBorder:"rgba(239,159,39,.32)",   labelText:"#ef9f27", nodeBg:"rgba(239,159,39,.08)",   nodeBorder:"rgba(239,159,39,.30)",   titleColor:"#ef9f27", pulse:"#ef9f27" },
  green:  { layerBg:"rgba(99,153,34,.05)",    layerBorder:"rgba(99,153,34,.25)",    labelBg:"rgba(99,153,34,.14)",    labelBorder:"rgba(99,153,34,.32)",    labelText:"#639922", nodeBg:"rgba(99,153,34,.08)",    nodeBorder:"rgba(99,153,34,.30)",    titleColor:"#639922", pulse:"#639922" },
  red:    { layerBg:"rgba(226,75,74,.05)",    layerBorder:"rgba(226,75,74,.25)",    labelBg:"rgba(226,75,74,.14)",    labelBorder:"rgba(226,75,74,.32)",    labelText:"#e24b4a", nodeBg:"rgba(226,75,74,.08)",    nodeBorder:"rgba(226,75,74,.30)",    titleColor:"#e24b4a", pulse:"#e24b4a" },
  yellow: { layerBg:"rgba(239,159,39,.04)",   layerBorder:"rgba(239,159,39,.22)",   labelBg:"rgba(239,159,39,.14)",   labelBorder:"rgba(239,159,39,.32)",   labelText:"#ef9f27", nodeBg:"rgba(239,159,39,.08)",   nodeBorder:"rgba(239,159,39,.30)",   titleColor:"#ef9f27", pulse:"#ef9f27" },
};

const LAYERS: Layer[] = [
  { id:"client",  label:"Client / UI",      color:"blue",   x:16,   y:32,  w:234, h:678 },
  { id:"gateway", label:"Gateway & API",    color:"purple", x:268,  y:32,  w:174, h:678 },
  { id:"core",    label:"Modular Monolith", color:"orange", x:460,  y:32,  w:174, h:678 },
  { id:"db",      label:"Storage & State",  color:"green",  x:652,  y:32,  w:196, h:678 },
  { id:"verify",  label:"Rust Engine",      color:"red",    x:866,  y:32,  w:160, h:304 },
  { id:"chain",   label:"Blockchain",       color:"yellow", x:866,  y:350, w:382, h:360 },
];

const NODES: Node[] = [
  { id:"react",   label:"React Frontend",   tech:"Vite · Tailwind CSS · TypeScript", desc:"Merchant dashboards & stripe-grade hosted checkouts", logo:"⚛️", x:24,   y:66,  w:218, h:92,  color:"blue",   delay:0 },
  { id:"sdk",     label:"Merchant SDK",     tech:"Custom payment links & API",       desc:"Client integrations and payment button widgets",       logo:"📦", x:24,   y:220, w:218, h:96,  color:"blue",   delay:60 },
  { id:"http",    label:"Go net/http",      tech:"Modular monolith routing",         desc:"Low-latency request handling & middleware",           logo:"⚡", x:276,  y:66,  w:150, h:88,  color:"purple", delay:120 },
  { id:"jwt",     label:"Auth & API Keys",  tech:"Secured endpoints",                desc:"Merchant authentication and key validation",           logo:"🔑", x:276,  y:284, w:150, h:88,  color:"purple", delay:160 },
  { id:"invoice", label:"Invoice Module",   tech:"Go business logic",                desc:"Invoice creation and tracking",                       logo:"📄", x:468,  y:66,  w:150, h:80,  color:"orange", delay:200 },
  { id:"paylink", label:"Payment Links",    tech:"Dynamic routing",                  desc:"Custom link generation & management",                  logo:"🔗", x:468,  y:210, w:150, h:96,  color:"orange", delay:240 },
  { id:"settle",  label:"Settlement Engine",tech:"Async processing",                 desc:"Asynchronous settlement workflow",                    logo:"⚙️", x:468,  y:440, w:150, h:80,  color:"orange", delay:280 },
  { id:"tx",      label:"Transaction Module",tech:"Ledger tracking",                 desc:"Payment state tracking & history",                     logo:"📊", x:468,  y:570, w:150, h:80,  color:"orange", delay:300 },
  { id:"schema",  label:"PostgreSQL Schema",tech:"Relational persistence",           desc:"Robust data integrity for merchants and ledgers",       logo:"🐘", x:660,  y:56,  w:180, h:86,  color:"green",  delay:340 },
  { id:"dbstate", label:"State Manager",    tech:"Optimized queries",                desc:"Real-time state transitions & persistence",            logo:"💾", x:660,  y:214, w:180, h:90,  color:"green",  delay:380 },
  { id:"store",   label:"Ledger DB",        tech:"PostgreSQL",                       desc:"Persistent storage for invoices & balances",           logo:"🗄️", x:660,  y:400, w:180, h:84,  color:"green",  delay:420 },
  { id:"grpccl",  label:"gRPC Client (Go)",   tech:"Bidirectional streams",            desc:"Communicates securely with verification engine",       logo:"🔌", x:660,  y:554, w:180, h:84,  color:"green",  delay:460 },
  { id:"rusteng", label:"Rust Engine",      tech:"Multi-currency verification",      desc:"Secure cryptographic transaction validation",          logo:"🦀", x:874,  y:56,  w:144, h:84,  color:"red",    delay:500 },
  { id:"crypto",  label:"Crypto Validator", tech:"Tokio · gRPC server",              desc:"Validates multi-currency blockchain payloads",         logo:"🛡️", x:874,  y:210, w:144, h:84,  color:"red",    delay:540 },
  { id:"solana",  label:"Solana / EVM",     tech:"On-chain settlement",              desc:"Multi-chain crypto payment confirmation",              logo:"◎",  x:874,  y:380, w:152, h:96,  color:"yellow", delay:580 },
  { id:"merchant",label:"Merchant Payouts",   tech:"Automated settlement",             desc:"Instant merchant payouts & balances update",           logo:"💸", x:1056, y:478, w:160, h:84,  color:"yellow", delay:620 },
];

const FLOWS: Flow[] = [
  { id:"f1",  d:"M750,99 C700,99 620,99 618,106",                                            color:"rgba(99,153,34,.5)",   packetColor:"rgba(99,153,34,.95)",   duration:1.4, delay:0   },
  { id:"f2",  d:"M468,106 C440,106 432,110 426,110",                                         color:"rgba(127,119,221,.5)", packetColor:"rgba(127,119,221,.95)", duration:1.8, delay:0.3 },
  { id:"f3",  d:"M276,110 C230,110 200,200 180,240 C164,268 144,262 133,262",                color:"rgba(55,138,221,.5)",  packetColor:"rgba(55,138,221,.95)",  duration:2.0, delay:0.6 },
  { id:"f4",  d:"M133,260 C90,240 80,160 80,158 C80,140 100,130 133,120",                   color:"rgba(55,138,221,.4)",  packetColor:"rgba(55,138,221,.8)",   duration:2.5, delay:0.1 },
  { id:"f5",  d:"M242,310 C258,310 266,324 276,330",                                         color:"rgba(127,119,221,.55)",packetColor:"rgba(127,119,221,.95)", duration:1.6, delay:0.4 },
  { id:"f6",  d:"M426,328 C444,328 454,260 468,257",                                         color:"rgba(239,159,39,.55)", packetColor:"rgba(239,159,39,.95)",  duration:1.5, delay:0.2 },
  { id:"f7",  d:"M618,257 C636,257 644,258 660,260",                                         color:"rgba(99,153,34,.55)",  packetColor:"rgba(99,153,34,.95)",   duration:1.3, delay:0.5 },
  { id:"f8",  d:"M543,306 L543,440",                                                          color:"rgba(239,159,39,.5)",  packetColor:"rgba(239,159,39,.95)",  duration:2.0, delay:0.7 },
  { id:"f9",  d:"M549,306 L549,570",                                                          color:"rgba(239,159,39,.4)",  packetColor:"rgba(239,159,39,.8)",   duration:2.2, delay:1.0 },
  { id:"f10", d:"M750,304 L750,400",                                                          color:"rgba(99,153,34,.55)",  packetColor:"rgba(99,153,34,.95)",   duration:1.7, delay:0.3 },
  { id:"f11", d:"M755,304 C700,400 680,500 660,596",                                         color:"rgba(99,153,34,.45)",  packetColor:"rgba(99,153,34,.85)",   duration:2.4, delay:0.8 },
  { id:"f12", d:"M840,596 C860,560 862,200 866,140 C868,116 870,100 874,98",                color:"rgba(226,75,74,.55)",  packetColor:"rgba(226,75,74,.95)",   duration:2.2, delay:0.2 },
  { id:"f13", d:"M946,140 L946,210",                                                          color:"rgba(226,75,74,.55)",  packetColor:"rgba(226,75,74,.95)",   duration:1.5, delay:0.6 },
  { id:"f14", d:"M618,480 C700,480 820,440 874,428",                                         color:"rgba(239,159,39,.55)", packetColor:"rgba(239,159,39,.95)",  duration:1.8, delay:0.4 },
  { id:"f15", d:"M1026,428 C1048,450 1060,466 1056,520",                                    color:"rgba(239,159,39,.55)", packetColor:"rgba(239,159,39,.95)",  duration:1.6, delay:0.9 },
];

const STEP_BADGES: StepBadge[] = [
  { step:1,  cx:688, cy:86,  color:"rgba(99,153,34,.9)",   fill:"rgba(99,153,34,.15)"   },
  { step:2,  cx:445, cy:97,  color:"rgba(127,119,221,.9)", fill:"rgba(127,119,221,.15)" },
  { step:3,  cx:200, cy:200, color:"rgba(55,138,221,.9)",  fill:"rgba(55,138,221,.15)"  },
  { step:4,  cx:72,  cy:190, color:"rgba(55,138,221,.9)",  fill:"rgba(55,138,221,.15)"  },
  { step:5,  cx:256, cy:298, color:"rgba(127,119,221,.9)", fill:"rgba(127,119,221,.15)" },
  { step:6,  cx:448, cy:295, color:"rgba(239,159,39,.9)",  fill:"rgba(239,159,39,.15)"  },
  { step:7,  cx:636, cy:248, color:"rgba(99,153,34,.9)",   fill:"rgba(99,153,34,.15)"   },
  { step:8,  cx:530, cy:370, color:"rgba(239,159,39,.9)",  fill:"rgba(239,159,39,.15)"  },
  { step:9,  cx:730, cy:355, color:"rgba(99,153,34,.9)",   fill:"rgba(99,153,34,.15)"   },
  { step:10, cx:700, cy:450, color:"rgba(99,153,34,.9)",   fill:"rgba(99,153,34,.15)"   },
  { step:11, cx:858, cy:360, color:"rgba(226,75,74,.9)",   fill:"rgba(226,75,74,.15)"   },
  { step:12, cx:930, cy:178, color:"rgba(226,75,74,.9)",   fill:"rgba(226,75,74,.15)"   },
  { step:13, cx:760, cy:466, color:"rgba(239,159,39,.9)",  fill:"rgba(239,159,39,.15)"  },
  { step:14, cx:1046,cy:460, color:"rgba(239,159,39,.9)",  fill:"rgba(239,159,39,.15)"  },
];

const PROTO_LABELS: ProtoLabel[] = [
  { x:690,  y:78,  text:"SQL",    color:"rgba(99,153,34,.7)"   },
  { x:445,  y:89,  text:"HTTP",   color:"rgba(127,119,221,.7)" },
  { x:226,  y:193, text:"JSON",   color:"rgba(55,138,221,.7)"  },
  { x:66,   y:182, text:"REST",   color:"rgba(55,138,221,.7)"  },
  { x:862,  y:352, text:"RPC",    color:"rgba(226,75,74,.7)"   },
  { x:932,  y:170, text:"gRPC",   color:"rgba(226,75,74,.7)"   },
  { x:1050, y:452, text:"SPL/EV",color:"rgba(239,159,39,.7)"  },
];

// ─── Sub-components ───────────────────────────────────────────────────────────

function PulseDot({ color }: { color: string }) {
  return (
    <span className="absolute top-2 right-2 w-[7px] h-[7px]">
      <span className="absolute w-[7px] h-[7px] rounded-full" style={{ background: color }} />
      <span
        className="absolute w-[7px] h-[7px] rounded-full animate-ping opacity-75"
        style={{ border: `1.5px solid ${color}` }}
      />
    </span>
  );
}

interface ArchNodeProps { node: Node }

function ArchNode({ node }: ArchNodeProps) {
  const s = STYLES[node.color];
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setVisible(true), node.delay ?? 0);
    return () => clearTimeout(t);
  }, [node.delay]);

  return (
    <div
      style={{
        left: node.x,
        top: node.y,
        width: node.w,
        height: node.h,
        backgroundColor: s.nodeBg,
        borderColor: s.nodeBorder,
        opacity: visible ? 1 : 0,
        transform: visible ? "translateY(0) scale(1)" : "translateY(6px) scale(0.96)",
      }}
      className={`absolute rounded-lg border p-[9px_11px_8px] backdrop-blur-sm cursor-default transition-all duration-300 z-10 hover:-translate-y-1 hover:scale-[1.025] hover:z-50`}
    >
      <PulseDot color={s.pulse} />
      <div className="text-[11.5px] font-semibold leading-tight pr-3.5" style={{ color: s.titleColor }}>
        {node.label}
      </div>
      <div className="text-[9.5px] font-mono mt-[3px] opacity-70">
        {node.tech}
      </div>
      <div className="text-[9.5px] mt-1 leading-normal opacity-80">
        {node.desc}
      </div>
      <span className="absolute bottom-1.5 right-2 text-[13px] opacity-50">
        {node.logo}
      </span>
    </div>
  );
}

// ─── Animated packet along an SVG path ───────────────────────────────────────

interface PacketProps {
  pathId: string;
  color: string;
  duration: number;
  delay: number;
}

function AnimatedPacket({ pathId, color, duration, delay }: PacketProps) {
  const circleRef = useRef<SVGCircleElement>(null);
  const startRef = useRef<number | null>(null);
  const rafRef = useRef<number>(0);

  useEffect(() => {
    let mounted = true;

    const animate = (ts: number) => {
      if (!mounted) return;
      if (startRef.current === null) startRef.current = ts;
      const elapsed = (ts - startRef.current - delay * 1000) / (duration * 1000);
      if (elapsed >= 0) {
        const t = elapsed % 1;
        const path = document.getElementById(pathId) as SVGPathElement | null;
        const circle = circleRef.current;
        if (path && circle) {
          const len = path.getTotalLength();
          const pt = path.getPointAtLength(t * len);
          circle.setAttribute("cx", String(pt.x));
          circle.setAttribute("cy", String(pt.y));
          circle.setAttribute("opacity", "0.92");
        }
      }
      rafRef.current = requestAnimationFrame(animate);
    };

    rafRef.current = requestAnimationFrame(animate);
    return () => {
      mounted = false;
      cancelAnimationFrame(rafRef.current);
    };
  }, [pathId, duration, delay]);

  return <circle ref={circleRef} r={3.5} fill={color} opacity={0} />;
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export function ArchitectureSection() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <section id="architecture" className="relative py-24 overflow-x-hidden">
      {/* Radial glow background */}
      <div aria-hidden className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(ellipse_60%_50%_at_50%_50%,rgba(55,138,221,0.05),transparent_70%)]" />

      {/* Heading */}
      <div className="text-center mb-12 relative z-10 px-6">
        <p className="text-[11px] uppercase tracking-[0.18em] opacity-50 font-medium mb-2">
          Architecture
        </p>
        <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight leading-tight m-0">
          Engineered for{" "}
          <span className="bg-gradient-to-r from-blue-500 to-indigo-400 bg-clip-text text-transparent">
            high-performance
          </span>{" "}
          crypto payments
        </h2>
        <p className="mt-3 opacity-60 max-w-[560px] mx-auto text-base leading-relaxed">
          React frontend, Go modular monolith core, Rust multi-currency verification engine via gRPC,
          backed by PostgreSQL persistence.
        </p>
      </div>

      {/* Scrollable canvas */}
      <div className="overflow-x-auto overflow-y-visible px-6 pb-6 relative z-10">
        <div className="relative w-[1260px] h-[720px] min-w-[1260px] mx-auto">

          {/* Grid background */}
          <div aria-hidden className="absolute inset-0 rounded-xl pointer-events-none opacity-35 bg-[linear-gradient(to_right,rgba(120,120,120,0.12)_1px,transparent_1px),linear-gradient(to_bottom,rgba(120,120,120,0.12)_1px,transparent_1px)] bg-[size:30px_30px]" />

          {/* Trust boundaries */}
          {[
            { left:8,   top:14, width:250, height:694, label:"Frontend & Client Layer" },
            { left:268, top:14, width:984, height:694, label:"Backend & Settlement System" },
          ].map(b => (
            <div key={b.label} style={{ left: b.left, top: b.top, width: b.width, height: b.height }} className="absolute rounded-xl border-[1.5px] border-dashed border-neutral-500/20 pointer-events-none">
              <span className="absolute -top-[9px] left-3.5 text-[9px] font-medium uppercase tracking-[0.08em] text-neutral-400/70 px-1.5 bg-neutral-950">
                {b.label}
              </span>
            </div>
          ))}

          {/* Layer columns */}
          {LAYERS.map(layer => {
            const s = STYLES[layer.color];
            return (
              <div
                key={layer.id}
                style={{
                  left: layer.x,
                  top: layer.y,
                  width: layer.w,
                  height: layer.h,
                  backgroundColor: s.layerBg,
                  borderColor: s.layerBorder,
                }}
                className="absolute rounded-[10px] border pointer-events-none"
              >
                <span
                  style={{
                    backgroundColor: s.labelBg,
                    borderColor: s.labelBorder,
                    color: s.labelText,
                  }}
                  className="absolute -top-3.5 left-1/2 -translate-x-1/2 text-[10px] font-semibold uppercase tracking-[0.1em] whitespace-nowrap px-2.5 py-0.5 rounded-full border"
                >
                  {layer.label}
                </span>
              </div>
            );
          })}

          {/* SVG — paths + packets + badges + labels */}
          <svg
            className="absolute inset-0 overflow-visible pointer-events-none"
            width={W}
            height={H}
            viewBox={`0 0 ${W} ${H}`}
          >
            <defs>
              <marker id="arch-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
                <path d="M2 1L8 5L2 9" fill="none" stroke="context-stroke" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </marker>
            </defs>

            {/* Flow paths */}
            {FLOWS.map(f => (
              <path
                key={f.id}
                id={f.id}
                d={f.d}
                fill="none"
                stroke={f.color}
                strokeWidth={1.5}
                strokeDasharray="6 5"
                markerEnd="url(#arch-arr)"
                className="animate-[dash_2s_linear_infinite]"
                style={{ animationDuration: `${f.duration}s`, animationDelay: `${f.delay}s` }}
              />
            ))}

            {/* Animated packets — client only */}
            {mounted && FLOWS.map(f => (
              <AnimatedPacket
                key={`pkt-${f.id}`}
                pathId={f.id}
                color={f.packetColor}
                duration={f.duration}
                delay={f.delay}
              />
            ))}

            {/* Step badges */}
            {STEP_BADGES.map(b => (
              <g key={`step-${b.step}`}>
                <circle cx={b.cx} cy={b.cy} r={9} fill={b.fill} stroke={b.color.replace(".9)",",.4)")} strokeWidth={0.8} />
                <text
                  x={b.cx} y={b.cy}
                  textAnchor="middle" dominantBaseline="central"
                  fontSize={9} fontWeight={500} fill={b.color}
                  className="sans"
                >
                  {b.step}
                </text>
              </g>
            ))}

            {/* Protocol labels */}
            {PROTO_LABELS.map(p => (
              <text
                key={`proto-${p.text}`}
                x={p.x} y={p.y}
                textAnchor="middle"
                fontSize={8}
                fill={p.color}
                className="font-mono"
              >
                {p.text}
              </text>
            ))}
          </svg>

          {/* Nodes */}
          {NODES.map(node => (
            <ArchNode key={node.id} node={node} />
          ))}
        </div>
      </div>
    </section>
  );
}
