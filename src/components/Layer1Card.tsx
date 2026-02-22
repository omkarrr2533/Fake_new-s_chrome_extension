import React, { useState } from 'react';
import type { Layer1Result } from '../types';
import { getSeverityColor } from '../utils/analysis';

interface Layer1CardProps {
  data: Layer1Result;
}

const Layer1Card: React.FC<Layer1CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);

  const biasLevel = data.emotionalBias > 0.6 ? 'Very High' : data.emotionalBias > 0.35 ? 'Moderate' : 'Low';
  const biasColor = data.emotionalBias > 0.6 ? 'text-red-400' : data.emotionalBias > 0.35 ? 'text-amber-400' : 'text-emerald-400';
  const stanceLabel = data.stanceAlignment > 0.6 ? 'Headline matches story' : data.stanceAlignment > 0.2 ? 'Partial match' : 'Headline does NOT match story';
  const stanceColor = data.stanceAlignment > 0.6 ? 'text-emerald-400' : data.stanceAlignment > 0.2 ? 'text-amber-400' : 'text-red-400';

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel = data.status === 'pass' ? 'Looks Good' : data.status === 'warn' ? 'Some Concerns' : 'Red Flags Found';
  const statusColor = data.status === 'pass' ? 'text-emerald-400' : data.status === 'warn' ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-white">Article Content Check</p>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">

          {/* Headline vs Story */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Does the headline match the story?</p>
            <p className={`text-[12px] font-bold ${stanceColor}`}>{stanceLabel}</p>
            <p className="text-[10px] text-slate-400">
              {data.stanceAlignment > 0.6
                ? 'The headline accurately represents what the article actually says.'
                : data.stanceAlignment > 0.2
                ? 'The headline partially matches the article — some details may be exaggerated.'
                : 'The headline is misleading. The article body tells a very different story.'}
            </p>
          </div>

          {/* Emotional language */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Emotional / Fear-based Language</p>
            <div className="flex items-center justify-between">
              <p className={`text-[12px] font-bold ${biasColor}`}>{biasLevel}</p>
              <span className={`text-[10px] font-bold ${biasColor}`}>{(data.emotionalBias * 100).toFixed(0)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${data.emotionalBias > 0.6 ? 'bg-red-500' : data.emotionalBias > 0.35 ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${data.emotionalBias * 100}%` }}
              />
            </div>
            <p className="text-[9px] text-slate-500">Real news informs. Fake news tries to scare or anger you.</p>
          </div>

          {/* Red flag sentences */}
          {data.redFlags.length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] text-red-400 font-bold">⚑ Suspicious Sentences Found:</p>
              {data.redFlags.map((flag, i) => (
                <div key={i} className={`rounded-xl border px-3 py-2 space-y-1 ${getSeverityColor(flag.severity)}`}>
                  <p className="text-[10px] font-semibold italic">"{flag.sentence}"</p>
                  <p className="text-[9px] opacity-80">👉 {flag.reason}</p>
                </div>
              ))}
            </div>
          )}

          {data.redFlags.length === 0 && (
            <div className="rounded-xl bg-emerald-900/20 border border-emerald-700/20 p-2.5 text-center">
              <p className="text-[10px] text-emerald-300">✓ No suspicious sentences detected</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Layer1Card;
