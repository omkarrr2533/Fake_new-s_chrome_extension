import React from 'react';
import type { ScanProgress as ScanProgressType } from '../types';

interface ScanProgressProps {
  steps: ScanProgressType[];
  currentLayer: number;
}

const activeBg = [
  'border-orange-500/40 bg-orange-500/10',
  'border-blue-500/40 bg-blue-500/10',
  'border-green-500/40 bg-green-500/10',
  'border-violet-500/40 bg-violet-500/10',
];
const barColorList = ['bg-orange-500', 'bg-blue-500', 'bg-emerald-500', 'bg-violet-500'];

const ScanProgress: React.FC<ScanProgressProps> = ({ steps, currentLayer }) => {
  return (
    <div className="space-y-2">
      {steps.map((step, idx) => {
        const isActive = currentLayer === step.layer;
        const isDone = step.done;
        const barColor = barColorList[idx];

        return (
          <div
            key={step.layer}
            className={`rounded-xl border px-3 py-2.5 transition-all duration-300 ${
              isDone
                ? 'border-emerald-500/30 bg-emerald-500/5'
                : isActive
                ? activeBg[idx]
                : 'border-slate-700/30 bg-slate-800/30 opacity-50'
            }`}
          >
            <div className="flex items-center gap-2.5 mb-2">
              <span className={`text-base flex-shrink-0 ${isActive && !isDone ? 'animate-bounce' : ''}`}>
                {isDone ? '✅' : step.icon}
              </span>
              <span className={`text-[11px] font-semibold flex-1 ${isDone ? 'text-emerald-300' : isActive ? 'text-white' : 'text-slate-500'}`}>
                {step.label}
              </span>
              <span className={`text-[9px] font-bold ${isDone ? 'text-emerald-400' : isActive ? 'text-white' : 'text-slate-600'}`}>
                {isDone ? 'Done' : isActive ? `${Math.round(step.progress)}%` : 'Waiting'}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-700/50 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${isDone ? 'bg-emerald-500' : barColor}`}
                style={{ width: `${isDone ? 100 : step.progress}%` }}
              />
            </div>
          </div>
        );
      })}

      <div className="flex items-center justify-center gap-2 pt-1">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="w-2 h-2 rounded-full bg-orange-500 animate-bounce"
            style={{ animationDelay: `${i * 160}ms` }}
          />
        ))}
        <span className="text-[10px] text-slate-400 animate-pulse ml-1">SatyaCheck is analysing...</span>
      </div>
    </div>
  );
};

export default ScanProgress;
