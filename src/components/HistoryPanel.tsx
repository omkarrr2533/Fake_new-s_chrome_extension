import React from 'react';
import type { AnalysisResult } from '../types';
import { getRiskColor, getRiskEmoji } from '../utils/analysis';

interface HistoryPanelProps {
  history: AnalysisResult[];
  onReview: (result: AnalysisResult) => void;
  onClear: () => void;
}

const HistoryPanel: React.FC<HistoryPanelProps> = ({ history, onReview, onClear }) => {
  if (history.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10 gap-3">
        <span className="text-4xl">📋</span>
        <p className="text-[11px] text-slate-400 text-center">No articles checked yet.</p>
        <p className="text-[10px] text-slate-500 text-center max-w-[180px]">
          Use the Scan tab to check a news article and it will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-[11px] font-bold text-white">Recently Checked Articles</p>
        <button
          onClick={onClear}
          className="text-[9px] text-slate-500 hover:text-red-400 transition-colors border border-slate-700 hover:border-red-500/40 px-2 py-0.5 rounded-lg"
        >
          Clear All
        </button>
      </div>

      <div className="space-y-2">
        {history.map((item, i) => {
          const riskColor = getRiskColor(item.layer4.overallRisk);
          const emoji = getRiskEmoji(item.layer4.overallRisk);
          return (
            <button
              key={i}
              onClick={() => onReview(item)}
              className="w-full text-left rounded-2xl bg-slate-800/50 border border-slate-700/30 hover:border-slate-600/60 hover:bg-slate-700/30 px-3.5 py-3 transition-all duration-150"
            >
              <div className="flex items-center gap-2.5 mb-1">
                <span className="text-[18px]">{emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`text-[10px] font-black ${riskColor}`}>{item.layer4.overallRisk}</span>
                    {item.cached && (
                      <span className="text-[8px] text-violet-400 bg-violet-500/10 px-1.5 py-0.5 rounded-full border border-violet-500/20">⚡ instant</span>
                    )}
                  </div>
                  <p className="text-[10px] text-white font-semibold truncate mt-0.5">{item.title}</p>
                </div>
              </div>
              <div className="flex items-center justify-between pl-8">
                <p className="text-[9px] text-slate-500">{item.domain}</p>
                <p className="text-[9px] text-slate-600">{new Date(item.analyzedAt).toLocaleTimeString()}</p>
              </div>
            </button>
          );
        })}
      </div>

      <p className="text-[9px] text-slate-600 text-center">Tap any article to see the full report again</p>
    </div>
  );
};

export default HistoryPanel;
