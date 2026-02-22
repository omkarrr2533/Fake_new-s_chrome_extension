import React, { useState } from 'react';
import type { Layer3Result } from '../types';

interface Layer3CardProps {
  data: Layer3Result;
}

const Layer3Card: React.FC<Layer3CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);

  const credLabel = data.credibilityScore >= 70 ? 'Trusted Source' : data.credibilityScore >= 40 ? 'Partially Trusted' : 'Low Trust';
  const credColor = data.credibilityScore >= 70 ? 'text-emerald-400' : data.credibilityScore >= 40 ? 'text-amber-400' : 'text-red-400';
  const credBarColor = data.credibilityScore >= 70 ? 'bg-emerald-500' : data.credibilityScore >= 40 ? 'bg-amber-500' : 'bg-red-500';

  const domainRisk = data.domainAgeMonths < 3 ? 'Brand new website — very suspicious' : data.domainAgeMonths < 12 ? 'Website is less than a year old' : data.domainAgeMonths < 36 ? 'Website is a few years old' : 'Well-established website';
  const domainRiskColor = data.domainAgeMonths < 3 ? 'text-red-400' : data.domainAgeMonths < 12 ? 'text-amber-400' : data.domainAgeMonths < 36 ? 'text-yellow-400' : 'text-emerald-400';

  const getRatingStyle = (rating: string) => {
    if (rating.includes('FALSE') || rating.includes('FIRE')) return 'text-red-400 bg-red-500/10 border-red-500/30';
    if (rating.includes('UNVERIFIED') || rating.includes('MISLEADING')) return 'text-amber-400 bg-amber-500/10 border-amber-500/30';
    return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30';
  };

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel = data.status === 'pass' ? 'Trusted & Verified Source' : data.status === 'warn' ? 'Source Has Some Issues' : 'Source Cannot Be Trusted';
  const statusColor = data.status === 'pass' ? 'text-emerald-400' : data.status === 'warn' ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-white">Website & Source Check</p>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">

          {/* Source Trust Score */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">How trusted is this website?</p>
            <div className="flex items-center justify-between">
              <p className={`text-[12px] font-bold ${credColor}`}>{credLabel}</p>
              <span className={`text-[10px] font-bold ${credColor}`}>{data.credibilityScore}/100</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${credBarColor}`} style={{ width: `${data.credibilityScore}%` }} />
            </div>
          </div>

          {/* Website Age */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">How old is this website?</p>
            <p className={`text-[12px] font-bold ${domainRiskColor}`}>{data.domainAge} old — {domainRisk}</p>
            <p className="text-[9px] text-slate-500">Fake news sites are often created very recently to spread specific stories.</p>
          </div>

          {/* Security */}
          <div className="rounded-xl bg-slate-700/30 p-3">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-1">Is this website secure?</p>
            {data.sslValid ? (
              <p className="text-[10px] text-emerald-400 font-semibold">🔒 Secure website (HTTPS enabled)</p>
            ) : (
              <p className="text-[10px] text-red-400 font-semibold">🔓 NOT secure — this website has no security certificate</p>
            )}
          </div>

          {/* Imposter Alert */}
          {data.isImposter && (
            <div className="rounded-xl bg-red-900/25 border border-red-500/40 p-3">
              <p className="text-[11px] font-bold text-red-300">🚨 This Website is an Imposter!</p>
              <p className="text-[10px] text-red-200 mt-1">
                This site is pretending to be <strong className="text-red-300">{data.mimickedDomain}</strong>, which is a real, trusted news website. This is a classic fake news trick.
              </p>
            </div>
          )}

          {/* Fact Check Results */}
          {data.factCheckResults.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] text-white font-bold">📋 What Fact-Checkers Found:</p>
              {data.factCheckResults.map((result, i) => (
                <div key={i} className="rounded-xl bg-slate-700/30 border border-slate-600/30 p-3 space-y-2">
                  <p className="text-[10px] text-slate-200 font-medium leading-tight">"{result.claim}"</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-[9px] font-bold px-2 py-0.5 rounded-lg border ${getRatingStyle(result.rating)}`}>
                      {result.rating}
                    </span>
                    <span className="text-[9px] text-slate-400">— {result.publisher}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {data.factCheckResults.length === 0 && (
            <div className="rounded-xl bg-emerald-900/20 border border-emerald-700/20 p-2.5 text-center">
              <p className="text-[10px] text-emerald-300">✓ No fact-checker has disputed this story</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Layer3Card;
