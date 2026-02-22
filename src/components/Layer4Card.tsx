import React from 'react';
import type { Layer4Result } from '../types';
import { getRiskColor, getRiskGradient } from '../utils/analysis';

interface Layer4CardProps {
  data: Layer4Result;
}

const Layer4Card: React.FC<Layer4CardProps> = ({ data }) => {
  const riskColor = getRiskColor(data.overallRisk);
  const gradient = getRiskGradient(data.overallRisk);

  return (
    <div className="rounded-2xl border border-slate-600/40 bg-slate-800/60 overflow-hidden">
      {/* Key Reasons Why */}
      <div className="px-4 py-3 border-b border-slate-700/30">
        <p className="text-[11px] font-bold text-white mb-2.5">Why did SatyaCheck give this verdict?</p>
        <div className="space-y-1.5">
          {data.keyReasons.map((reason, i) => (
            <div key={i} className="flex items-start gap-2">
              <p className="text-[11px] text-slate-200 leading-relaxed">{reason}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Confidence Bar */}
      <div className="px-4 py-3 border-b border-slate-700/30">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-[10px] text-slate-400 font-semibold">How confident is SatyaCheck?</p>
          <span className={`text-[13px] font-black ${riskColor}`}>{data.confidenceScore.toFixed(0)}%</span>
        </div>
        <div className="w-full h-3 bg-slate-700 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full bg-gradient-to-r ${gradient} transition-all duration-1000`}
            style={{ width: `${data.confidenceScore}%` }}
          />
        </div>
        <p className="text-[9px] text-slate-500 mt-1">Based on 4 independent checks — content, images, source & fact-checkers</p>
      </div>

      {/* Plain English Explanation */}
      <div className="px-4 py-3 border-b border-slate-700/30">
        <p className="text-[10px] text-slate-400 font-semibold mb-1.5">In simple words:</p>
        <p className="text-[11px] text-slate-200 leading-relaxed">{data.explanation}</p>
      </div>

      {/* Recommendation */}
      <div className={`px-4 py-3 ${
        data.overallRisk === 'TRUSTWORTHY'
          ? 'bg-emerald-900/20'
          : data.overallRisk === 'BE CAREFUL'
          ? 'bg-amber-900/20'
          : 'bg-red-900/20'
      }`}>
        <p className="text-[10px] text-slate-400 font-semibold mb-1">Our recommendation:</p>
        <p className={`text-[12px] font-bold ${riskColor}`}>{data.recommendation}</p>
      </div>
    </div>
  );
};

export default Layer4Card;
