import React from 'react';
import { CheckCircle2 } from 'lucide-react';

export default function BrandLogo({ compact = false }) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <div className="w-9 h-9 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-brand shrink-0">
        <CheckCircle2 className="w-5 h-5" strokeWidth={2.4} />
      </div>
      {!compact && (
        <div className="leading-tight">
          <div className="font-display font-extrabold text-[17px] text-ink tracking-tight">
            Expert_Engines
          </div>
          <div className="text-[9.5px] font-bold tracking-[0.16em] text-ink-muted uppercase">
            Precision Auto Care
          </div>
        </div>
      )}
    </div>
  );
}
