import React from 'react';
import { BadgeCheck, Calculator } from 'lucide-react';

export default function SourceBadge({ verified, isDemo }) {
  return (
    <div className="inline-flex items-center gap-1.5 flex-wrap">
      {verified ? (
        <span
          title="Verified via Carbon Interface API"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200"
        >
          <BadgeCheck className="w-3 h-3" />
          API Verified
        </span>
      ) : (
        <span
          title="Estimated using predefined DEFRA/EPA/IPCC emission factors"
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200"
        >
          <Calculator className="w-3 h-3" />
          Factor Est.
        </span>
      )}
      {isDemo && (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-violet-50 text-violet-700 border border-violet-200">
          Demo
        </span>
      )}
    </div>
  );
}
