import { TreePine } from 'lucide-react';

export function Logo({ size = 'md', showText = true }: { size?: 'sm' | 'md' | 'lg'; showText?: boolean }) {
  const sizes = {
    sm: { box: 'h-8 w-8', icon: 'h-4 w-4', text: 'text-sm' },
    md: { box: 'h-10 w-10', icon: 'h-5 w-5', text: 'text-base' },
    lg: { box: 'h-12 w-12', icon: 'h-6 w-6', text: 'text-lg' },
  };
  const s = sizes[size];

  return (
    <div className="flex items-center gap-2.5">
      <div className={`flex ${s.box} items-center justify-center rounded-xl bg-gradient-to-br from-brand-400 to-brand-600 shadow-lg shadow-brand-500/30`}>
        <TreePine className={`${s.icon} text-white`} />
      </div>
      {showText && (
        <div>
          <span className={`${s.text} font-bold`} style={{ color: 'var(--text-primary)' }}>
            Kipay
          </span>
          <span className={`${s.text} font-bold text-brand-500`}>.xyz</span>
        </div>
      )}
    </div>
  );
}
