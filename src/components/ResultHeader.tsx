import React from 'react';
import type { AnalysisResult } from '../types';
import { getRiskColor, getRiskBg, getRiskGradient, getRiskEmoji, getRiskDescription } from '../utils/analysis';

interface ResultHeaderProps {
  result: AnalysisResult;
}

const ResultHeader: React.FC<ResultHeaderProps> = ({ result }) => {
  const risk = result.layer4.overallRisk;
  const riskColor = getRiskColor(risk);
  const riskBg = getRiskBg(risk);
  const gradient = getRiskGradient(risk);
  const score = result.layer4.confidenceScore;

  const layerStatuses = [result.layer1.status, result.layer2.status, result.layer3.status];
  const passCount = layerStatuses.filter(s => s === 'pass').length;
  const warnCount = layerStatuses.filter(s => s === 'warn').length;
  const failCount = layerStatuses.filter(s => s === 'fail').length;

  return (
    <div className={`rounded-2xl border ${riskBg} p-4 space-y-4`}>
      {/* Main verdict */}
      <div className="flex items-center gap-4">
        <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${gradient} flex items-center justify-center shadow-lg flex-shrink-0`}>
          <span className="text-3xl">{getRiskEmoji(risk)}</span>
        </div>
        <div className="flex-1">
          <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-widest mb-0.5">SatyaCheck Verdict</p>
          <p className={`text-[22px] font-black tracking-tight leading-none ${riskColor}`}>{risk}</p>
          <p className="text-[10px] text-slate-300 mt-1 leading-snug">{getRiskDescription(risk)}</p>
        </div>
      </div>

      {/* Confidence */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-slate-400">Confidence Level</span>
          <span className={`text-[11px] font-black ${riskColor}`}>{score.toFixed(0)}% sure</span>
        </div>
        <div className="w-full h-3 bg-slate-800/60 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-1000`}
            style={{ width: `${score}%` }}
          />
        </div>
      </div>

      {/* 3-check summary */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[9px] text-slate-500">3 checks done:</span>
        {passCount > 0 && (
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/20">
            ✓ {passCount} Passed
          </span>
        )}
        {warnCount > 0 && (
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/20">
            ⚠ {warnCount} Caution
          </span>
        )}
        {failCount > 0 && (
          <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-red-500/15 text-red-400 border border-red-500/20">
            ✕ {failCount} Failed
          </span>
        )}
        {result.cached && (
          <span className="ml-auto text-[9px] font-bold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-400 border border-violet-500/20">
            ⚡ Instant result
          </span>
        )}
      </div>

      {/* Article info */}
      <div className="rounded-xl bg-slate-900/50 border border-slate-700/30 px-3 py-2.5 space-y-1">
        <p className="text-[10px] font-semibold text-white leading-tight line-clamp-2">{result.title}</p>
        <p className="text-[9px] text-slate-400">{result.domain}</p>
      </div>
    </div>
  );
};

export default ResultHeader;
