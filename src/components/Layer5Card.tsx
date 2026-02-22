import React, { useState } from 'react';
import type { Layer5Result } from '../types';

interface Layer5CardProps {
  data: Layer5Result;
}

const Layer5Card: React.FC<Layer5CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel =
    data.status === 'pass'
      ? 'Citations & Author Verified'
      : data.status === 'warn'
      ? 'Some Citation Issues'
      : 'No Verifiable Sources';
  const statusColor =
    data.status === 'pass'
      ? 'text-emerald-400'
      : data.status === 'warn'
      ? 'text-amber-400'
      : 'text-red-400';

  const authorColor =
    data.authorCredibility >= 70
      ? 'text-emerald-400'
      : data.authorCredibility >= 40
      ? 'text-amber-400'
      : 'text-red-400';

  const authorBarColor =
    data.authorCredibility >= 70
      ? 'bg-emerald-500'
      : data.authorCredibility >= 40
      ? 'bg-amber-500'
      : 'bg-red-500';

  const networkColor =
    data.networkScore >= 70
      ? 'text-emerald-400'
      : data.networkScore >= 40
      ? 'text-amber-400'
      : 'text-red-400';

  const verifiedRatio =
    data.citationCount > 0
      ? Math.round((data.verifiedCitations / data.citationCount) * 100)
      : 0;

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-bold text-white">Citations & Author Check</p>
            <span className="text-[8px] bg-violet-500/20 text-violet-300 border border-violet-500/20 px-1.5 py-0.5 rounded-full font-bold">Layer 5</span>
          </div>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">

          {/* Citation breakdown */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-2">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Are the article's sources real?</p>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-lg bg-slate-800/60 p-2 text-center">
                <p className="text-[16px] font-black text-white">{data.citationCount}</p>
                <p className="text-[9px] text-slate-400">Total Sources</p>
              </div>
              <div className="rounded-lg bg-emerald-900/30 p-2 text-center">
                <p className="text-[16px] font-black text-emerald-400">{data.verifiedCitations}</p>
                <p className="text-[9px] text-slate-400">Verified</p>
              </div>
              <div className="rounded-lg bg-red-900/20 p-2 text-center">
                <p className="text-[16px] font-black text-red-400">{data.unverifiedCitations}</p>
                <p className="text-[9px] text-slate-400">Unverified</p>
              </div>
            </div>
            {data.citationCount > 0 && (
              <div>
                <div className="flex justify-between text-[9px] mb-1">
                  <span className="text-slate-400">Source reliability</span>
                  <span className={verifiedRatio >= 70 ? 'text-emerald-400' : verifiedRatio >= 40 ? 'text-amber-400' : 'text-red-400'}>
                    {verifiedRatio}% verified
                  </span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${verifiedRatio >= 70 ? 'bg-emerald-500' : verifiedRatio >= 40 ? 'bg-amber-500' : 'bg-red-500'}`}
                    style={{ width: `${verifiedRatio}%` }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Author credibility */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Is the author a real journalist?</p>
            <div className="flex items-center justify-between">
              <p className={`text-[12px] font-bold ${authorColor}`}>
                {data.authorCredibility >= 70 ? 'Verified Journalist' : data.authorCredibility >= 40 ? 'Limited Track Record' : 'Unknown / Not Verifiable'}
              </p>
              <span className={`text-[10px] font-bold ${authorColor}`}>{data.authorCredibility}/100</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${authorBarColor}`} style={{ width: `${data.authorCredibility}%` }} />
            </div>
          </div>

          {/* Publication velocity */}
          <div className="rounded-xl bg-slate-700/30 p-3">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-1">How fast does this site publish?</p>
            {data.velocityFlag ? (
              <>
                <p className="text-[11px] font-bold text-red-400">🚨 Abnormally fast — {data.publicationVelocity}</p>
                <p className="text-[9px] text-slate-400 mt-1">Fake news "content farms" publish 50+ articles per day — quantity over quality.</p>
              </>
            ) : (
              <>
                <p className="text-[11px] font-bold text-emerald-400">✅ Normal — {data.publicationVelocity}</p>
                <p className="text-[9px] text-slate-400 mt-1">A normal publication speed suggests quality journalism, not mass content production.</p>
              </>
            )}
          </div>

          {/* Network score */}
          <div className="rounded-xl bg-slate-700/30 p-3">
            <div className="flex items-center justify-between mb-1">
              <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Citation Network Score</p>
              <span className={`text-[11px] font-black ${networkColor}`}>{data.networkScore}/100</span>
            </div>
            <p className="text-[9px] text-slate-400 mb-1.5">Real news cites other real sources. Fake news cites itself or blogs with no credibility.</p>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${networkColor === 'text-emerald-400' ? 'bg-emerald-500' : networkColor === 'text-amber-400' ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${data.networkScore}%` }} />
            </div>
          </div>

          {/* Citation details */}
          {data.citationDetails.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-white font-bold">📋 What we found:</p>
              {data.citationDetails.map((detail, i) => (
                <div key={i} className="flex gap-2 rounded-xl bg-slate-700/40 px-3 py-2">
                  <p className="text-[10px] text-slate-200">{detail}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Layer5Card;
