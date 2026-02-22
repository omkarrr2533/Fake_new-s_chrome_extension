import React, { useState } from 'react';
import type { Layer6Result } from '../types';

interface Layer6CardProps {
  data: Layer6Result;
}

const INDIAN_LANGUAGES: { code: string; name: string; flag: string }[] = [
  { code: 'hi', name: 'Hindi', flag: '🇮🇳' },
  { code: 'bn', name: 'Bengali', flag: '🇮🇳' },
  { code: 'ta', name: 'Tamil', flag: '🇮🇳' },
  { code: 'te', name: 'Telugu', flag: '🇮🇳' },
  { code: 'mr', name: 'Marathi', flag: '🇮🇳' },
  { code: 'gu', name: 'Gujarati', flag: '🇮🇳' },
  { code: 'kn', name: 'Kannada', flag: '🇮🇳' },
  { code: 'pa', name: 'Punjabi', flag: '🇮🇳' },
];

const Layer6Card: React.FC<Layer6CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel =
    data.status === 'pass'
      ? 'Language Analysis Clear'
      : data.status === 'warn'
      ? 'Regional Variant Detected'
      : 'Propaganda Patterns Found';
  const statusColor =
    data.status === 'pass'
      ? 'text-emerald-400'
      : data.status === 'warn'
      ? 'text-amber-400'
      : 'text-red-400';

  const propagandaLevel =
    data.propagandaScore > 0.7
      ? 'Very High'
      : data.propagandaScore > 0.45
      ? 'Moderate'
      : 'Low';
  const propagandaColor =
    data.propagandaScore > 0.7
      ? 'text-red-400'
      : data.propagandaScore > 0.45
      ? 'text-amber-400'
      : 'text-emerald-400';
  const propagandaBarColor =
    data.propagandaScore > 0.7
      ? 'bg-red-500'
      : data.propagandaScore > 0.45
      ? 'bg-amber-500'
      : 'bg-emerald-500';

  const murilLabel =
    data.murilScore > 0.7
      ? 'High misinformation signals'
      : data.murilScore > 0.4
      ? 'Moderate signals'
      : 'Low signals';
  const murilColor =
    data.murilScore > 0.7 ? 'text-red-400' : data.murilScore > 0.4 ? 'text-amber-400' : 'text-emerald-400';

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-bold text-white">Indian Language Check</p>
            <span className="text-[8px] bg-orange-500/20 text-orange-300 border border-orange-500/20 px-1.5 py-0.5 rounded-full font-bold">Layer 6</span>
          </div>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">

          {/* Language detected */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-2">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Language Detected</p>
            <div className="flex items-center gap-2">
              <span className="text-xl">🇮🇳</span>
              <div>
                <p className="text-[12px] font-bold text-white">{data.detectedLanguage}</p>
                <p className="text-[9px] text-slate-400">Script: {data.languageScript}</p>
              </div>
            </div>
            <p className="text-[9px] text-slate-400">
              Powered by <strong className="text-white">Google MuRIL</strong> — AI trained specifically on Indian languages including Hindi, Bengali, Tamil, Telugu, Marathi, Gujarati, Kannada, and Punjabi.
            </p>
          </div>

          {/* MuRIL misinformation score */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Misinformation signals (MuRIL AI)</p>
            <div className="flex items-center justify-between">
              <p className={`text-[12px] font-bold ${murilColor}`}>{murilLabel}</p>
              <span className={`text-[10px] font-bold ${murilColor}`}>{(data.murilScore * 100).toFixed(0)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${murilColor === 'text-red-400' ? 'bg-red-500' : murilColor === 'text-amber-400' ? 'bg-amber-500' : 'bg-emerald-500'}`}
                style={{ width: `${data.murilScore * 100}%` }}
              />
            </div>
            <p className="text-[9px] text-slate-500">MuRIL detects propaganda, hate speech, and misinformation across 17 Indian languages.</p>
          </div>

          {/* Propaganda score */}
          <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Propaganda Level</p>
            <div className="flex items-center justify-between">
              <p className={`text-[12px] font-bold ${propagandaColor}`}>{propagandaLevel}</p>
              <span className={`text-[10px] font-bold ${propagandaColor}`}>{(data.propagandaScore * 100).toFixed(0)}%</span>
            </div>
            <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
              <div className={`h-full rounded-full ${propagandaBarColor}`} style={{ width: `${data.propagandaScore * 100}%` }} />
            </div>
          </div>

          {/* Cross-lingual matches */}
          <div className="rounded-xl bg-slate-700/30 p-3">
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-1.5">Cross-language verification</p>
            {data.crossLingualMatches > 0 ? (
              <>
                <p className="text-[11px] font-bold text-emerald-400">✅ Found in {data.crossLingualMatches} language version(s)</p>
                <p className="text-[9px] text-slate-400 mt-1">Story verified across multiple languages — a positive sign of real reporting.</p>
              </>
            ) : (
              <>
                <p className="text-[11px] font-bold text-amber-400">⚠️ Only found in one language version</p>
                <p className="text-[9px] text-slate-400 mt-1">Real major news stories are typically reported in multiple Indian languages by different outlets.</p>
              </>
            )}
          </div>

          {/* Regional WhatsApp flag */}
          {data.regionalFlag && (
            <div className="rounded-xl bg-orange-900/20 border border-orange-500/30 p-3">
              <p className="text-[11px] font-bold text-orange-300">📱 WhatsApp Regional Version Detected</p>
              <p className="text-[10px] text-orange-200 mt-1 leading-relaxed">
                {data.hindiAnalysis}
              </p>
            </div>
          )}

          {/* No flag — clean */}
          {!data.regionalFlag && data.hindiAnalysis && (
            <div className="rounded-xl bg-emerald-900/20 border border-emerald-700/20 p-2.5">
              <p className="text-[10px] text-emerald-300">{data.hindiAnalysis}</p>
            </div>
          )}

          {/* Languages covered */}
          <div>
            <p className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1.5">Languages covered by MuRIL:</p>
            <div className="flex flex-wrap gap-1">
              {INDIAN_LANGUAGES.map((lang) => (
                <span
                  key={lang.code}
                  className="text-[8px] px-1.5 py-0.5 rounded-lg bg-slate-700/50 text-slate-300 border border-slate-600/30"
                >
                  {lang.flag} {lang.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Layer6Card;
