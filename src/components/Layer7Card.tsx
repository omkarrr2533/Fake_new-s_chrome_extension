import React, { useState } from 'react';
import type { Layer7Result, BenchmarkScore } from '../types';

interface Layer7CardProps {
  data: Layer7Result;
}

const BenchmarkBar: React.FC<{ score: BenchmarkScore }> = ({ score }) => {
  const barColor =
    score.color === 'emerald'
      ? 'bg-emerald-500'
      : score.color === 'red'
      ? 'bg-red-500'
      : score.color === 'amber'
      ? 'bg-amber-500'
      : 'bg-blue-500';

  const textColor =
    score.color === 'emerald'
      ? 'text-emerald-400'
      : score.color === 'red'
      ? 'text-red-400'
      : score.color === 'amber'
      ? 'text-amber-400'
      : 'text-blue-400';

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[10px] font-bold text-white">{score.dataset}</p>
          <p className="text-[8px] text-slate-500">{score.description}</p>
        </div>
        <span className={`text-[11px] font-black ${textColor}`}>{score.accuracy}%</span>
      </div>
      <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full ${barColor} transition-all duration-700`}
          style={{ width: `${score.accuracy}%` }}
        />
      </div>
    </div>
  );
};

const Layer7Card: React.FC<Layer7CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'benchmark'>('overview');

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel =
    data.status === 'pass'
      ? 'AI Model Confident'
      : data.status === 'warn'
      ? 'Model Has Some Doubt'
      : 'Model Flags This Strongly';
  const statusColor =
    data.status === 'pass'
      ? 'text-emerald-400'
      : data.status === 'warn'
      ? 'text-amber-400'
      : 'text-red-400';

  const feedbackColor =
    data.feedbackScore >= 70 ? 'text-emerald-400' : data.feedbackScore >= 40 ? 'text-amber-400' : 'text-red-400';
  const feedbackBarColor =
    data.feedbackScore >= 70 ? 'bg-emerald-500' : data.feedbackScore >= 40 ? 'bg-amber-500' : 'bg-red-500';

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-[11px] font-bold text-white">AI Training & Accuracy</p>
            <span className="text-[8px] bg-blue-500/20 text-blue-300 border border-blue-500/20 px-1.5 py-0.5 rounded-full font-bold">Layer 7</span>
          </div>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="text-[9px] font-black text-blue-400">{data.overallBenchmarkAccuracy}%</span>
          <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
        </div>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">

          {/* Tab switcher */}
          <div className="flex rounded-xl overflow-hidden border border-slate-700/40 bg-slate-800/60">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex-1 py-2 text-[10px] font-bold transition-colors ${
                activeTab === 'overview'
                  ? 'bg-blue-500/20 text-blue-300'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              🧠 AI Overview
            </button>
            <button
              onClick={() => setActiveTab('benchmark')}
              className={`flex-1 py-2 text-[10px] font-bold transition-colors ${
                activeTab === 'benchmark'
                  ? 'bg-blue-500/20 text-blue-300'
                  : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              📊 Benchmark Accuracy
            </button>
          </div>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-3">
              {/* Model info */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-2">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">AI Model Details</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-slate-800/60 p-2">
                    <p className="text-[9px] text-slate-500">Version</p>
                    <p className="text-[10px] font-bold text-white">{data.modelVersion}</p>
                  </div>
                  <div className="rounded-lg bg-slate-800/60 p-2">
                    <p className="text-[9px] text-slate-500">Updated</p>
                    <p className="text-[10px] font-bold text-white">{data.lastUpdated}</p>
                  </div>
                </div>
              </div>

              {/* Training datasets */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Trained on these datasets:</p>
                <div className="space-y-1">
                  {data.trainingDatasets.map((ds, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <div className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                      <p className="text-[10px] text-slate-200 font-semibold">{ds}</p>
                    </div>
                  ))}
                </div>
                <p className="text-[9px] text-slate-500 mt-1">
                  Fine-tuned on Indian news data including WhatsApp forwards, regional outlets, and fact-checker databases.
                </p>
              </div>

              {/* Community feedback */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Community Trust Score</p>
                <div className="flex items-center justify-between">
                  <p className={`text-[12px] font-bold ${feedbackColor}`}>
                    {data.feedbackScore >= 70 ? 'Highly Trusted' : data.feedbackScore >= 40 ? 'Mixed Feedback' : 'Not Trusted'}
                  </p>
                  <span className={`text-[10px] font-bold ${feedbackColor}`}>{data.feedbackScore}/100</span>
                </div>
                <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${feedbackBarColor}`} style={{ width: `${data.feedbackScore}%` }} />
                </div>
              </div>

              {/* Similar articles + community flags */}
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl bg-slate-700/30 p-3 text-center">
                  <p className="text-[18px] font-black text-white">{data.similarArticlesChecked.toLocaleString()}</p>
                  <p className="text-[9px] text-slate-400">Similar articles<br />AI has checked</p>
                </div>
                <div className={`rounded-xl p-3 text-center ${data.communityFlags > 100 ? 'bg-red-900/25' : data.communityFlags > 20 ? 'bg-amber-900/20' : 'bg-emerald-900/20'}`}>
                  <p className={`text-[18px] font-black ${data.communityFlags > 100 ? 'text-red-400' : data.communityFlags > 20 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {data.communityFlags}
                  </p>
                  <p className="text-[9px] text-slate-400">Community<br />reports flagged</p>
                </div>
              </div>

              {data.communityFlags > 100 && (
                <div className="rounded-xl bg-red-900/20 border border-red-500/30 p-2.5">
                  <p className="text-[10px] text-red-300 font-bold">🚨 {data.communityFlags} users have flagged this as fake or misleading</p>
                </div>
              )}
              {data.communityFlags === 0 && (
                <div className="rounded-xl bg-emerald-900/20 border border-emerald-700/20 p-2.5">
                  <p className="text-[10px] text-emerald-300">✓ No users have flagged this article as suspicious</p>
                </div>
              )}
            </div>
          )}

          {/* BENCHMARK TAB */}
          {activeTab === 'benchmark' && (
            <div className="space-y-3">
              {/* Overall accuracy banner */}
              <div className="rounded-xl bg-gradient-to-br from-blue-900/30 to-slate-800/50 border border-blue-500/20 p-3 text-center">
                <p className="text-[9px] text-slate-400 uppercase tracking-widest mb-1">Overall AI Accuracy</p>
                <p className="text-[28px] font-black text-blue-300">{data.overallBenchmarkAccuracy}%</p>
                <p className="text-[9px] text-slate-400">across all benchmark datasets</p>
                <div className="w-full h-2 bg-slate-700/50 rounded-full overflow-hidden mt-2">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-blue-500 to-cyan-500"
                    style={{ width: `${data.overallBenchmarkAccuracy}%` }}
                  />
                </div>
              </div>

              {/* Per-dataset accuracy */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-3">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Performance per dataset:</p>
                {data.benchmarkScores.map((score, i) => (
                  <BenchmarkBar key={i} score={score} />
                ))}
              </div>

              {/* What these datasets are */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-2">
                <p className="text-[10px] text-white font-bold">What are these datasets?</p>
                <div className="space-y-1.5">
                  {[
                    { name: 'LIAR', desc: 'US political fact-checks (2007–2017) with 6 truthfulness levels' },
                    { name: 'FakeNewsNet', desc: 'News articles from PolitiFact & GossipCop with social context' },
                    { name: 'IFND (India)', desc: 'Indian Fake News Dataset — English & Hindi news articles' },
                    { name: 'WNFD (WhatsApp)', desc: 'Real WhatsApp forwards from India verified by fact-checkers' },
                  ].map((item, i) => (
                    <div key={i} className="flex gap-2">
                      <span className="text-blue-400 text-[11px] font-black flex-shrink-0">→</span>
                      <div>
                        <span className="text-[10px] font-bold text-white">{item.name}: </span>
                        <span className="text-[9px] text-slate-400">{item.desc}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[8px] text-slate-600 text-center">
                Model continuously re-trained as new verified data becomes available from Indian fact-checkers.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Layer7Card;
