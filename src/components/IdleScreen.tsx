import React from 'react';
import type { MockScenario } from '../data/mockAnalysis';

interface IdleScreenProps {
  onScan: (scenario: MockScenario) => void;
  isScanning: boolean;
}

const demoButtons: { label: string; scenario: MockScenario; emoji: string; color: string; badge: string; badgeColor: string }[] = [
  {
    label: 'Trusted News Article',
    scenario: 'safe',
    emoji: '✅',
    color: 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-500/30',
    badge: 'REAL',
    badgeColor: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    label: 'Suspicious Article',
    scenario: 'suspicious',
    emoji: '⚠️',
    color: 'bg-amber-500/10 hover:bg-amber-500/20 border-amber-500/30',
    badge: 'CAUTION',
    badgeColor: 'bg-amber-500/20 text-amber-300',
  },
  {
    label: 'Fake News Article',
    scenario: 'fake',
    emoji: '🚨',
    color: 'bg-red-500/10 hover:bg-red-500/20 border-red-500/30',
    badge: 'FAKE',
    badgeColor: 'bg-red-500/20 text-red-300',
  },
];

const IdleScreen: React.FC<IdleScreenProps> = ({ onScan, isScanning }) => {
  return (
    <div className="space-y-5">
      {/* Hero */}
      <div className="text-center space-y-3 pt-2">
        <div className="flex items-center justify-center">
          <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-orange-500 via-orange-600 to-green-600 flex items-center justify-center shadow-xl shadow-orange-900/30">
            <span className="text-3xl">🔍</span>
          </div>
        </div>
        <div>
          <h1 className="text-[22px] font-black text-white tracking-tight">
            Satya<span className="text-orange-400">Check</span>
          </h1>
          <p className="text-[11px] text-slate-400 mt-0.5">
            सत्य की जाँच — Verify Before You Share
          </p>
        </div>
        <p className="text-[11px] text-slate-400 leading-relaxed max-w-[230px] mx-auto">
          SatyaCheck uses AI to instantly tell you whether a news article is real or fake — in plain, simple language.
        </p>
      </div>

      {/* Main Scan Button */}
      <button
        onClick={() => onScan('suspicious')}
        disabled={isScanning}
        className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-2xl bg-gradient-to-r from-orange-500 to-orange-600 hover:from-orange-400 hover:to-orange-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-[13px] shadow-lg shadow-orange-900/30 transition-all duration-200 active:scale-95"
      >
        <span>🔍</span>
        Check This Page Now
      </button>

      {/* How it works */}
      <div className="rounded-2xl border border-slate-700/40 bg-slate-800/40 p-4 space-y-3">
        <p className="text-[11px] font-bold text-white">How SatyaCheck works:</p>
        <div className="space-y-2.5">
          {[
            { icon: '📖', title: 'Reads the article', desc: 'Checks if the headline matches what the article actually says' },
            { icon: '🖼️', title: 'Checks the images', desc: 'Detects recycled, fake, or AI-generated images' },
            { icon: '🌐', title: 'Verifies the source', desc: 'Checks if the website is trustworthy and how old it is' },
            { icon: '⚖️', title: 'Gives you a verdict', desc: 'Tells you in clear language: Real, Suspicious, or Fake' },
          ].map((item, i) => (
            <div key={i} className="flex items-start gap-3">
              <span className="text-[16px] flex-shrink-0 mt-0.5">{item.icon}</span>
              <div>
                <p className="text-[10px] font-bold text-white">{item.title}</p>
                <p className="text-[10px] text-slate-400">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Try Demo */}
      <div className="space-y-2">
        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Try a Demo:</p>
        <div className="space-y-2">
          {demoButtons.map((btn) => (
            <button
              key={btn.scenario}
              onClick={() => onScan(btn.scenario)}
              disabled={isScanning}
              className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl border ${btn.color} transition-all duration-150 disabled:opacity-50 disabled:cursor-not-allowed`}
            >
              <div className="flex items-center gap-2.5">
                <span className="text-[16px]">{btn.emoji}</span>
                <span className="text-[11px] font-semibold text-white">{btn.label}</span>
              </div>
              <span className={`text-[9px] font-bold px-2 py-0.5 rounded-lg ${btn.badgeColor}`}>{btn.badge}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default IdleScreen;
