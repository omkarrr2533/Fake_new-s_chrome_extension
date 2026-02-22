import React, { useState } from 'react';

interface Settings {
  autoScan: boolean;
  alertOnFake: boolean;
  checkImages: boolean;
  checkSources: boolean;
  sensitivity: 'normal' | 'strict';
  language: 'english' | 'hindi';
}

const defaultSettings: Settings = {
  autoScan: false,
  alertOnFake: true,
  checkImages: true,
  checkSources: true,
  sensitivity: 'strict',
  language: 'english',
};

const Toggle: React.FC<{
  value: boolean;
  onChange: (v: boolean) => void;
  label: string;
  desc?: string;
}> = ({ value, onChange, label, desc }) => (
  <div className="flex items-center justify-between py-2.5 border-b border-slate-700/30 last:border-0">
    <div className="flex-1 pr-3">
      <p className="text-[11px] font-semibold text-white">{label}</p>
      {desc && <p className="text-[9px] text-slate-500 mt-0.5">{desc}</p>}
    </div>
    <button
      onClick={() => onChange(!value)}
      className={`relative w-10 h-5 rounded-full transition-colors duration-200 flex-shrink-0 ${value ? 'bg-orange-500' : 'bg-slate-600'}`}
    >
      <span
        className="absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all duration-200"
        style={{ left: value ? '22px' : '2px' }}
      />
    </button>
  </div>
);

const SettingsPanel: React.FC = () => {
  const [settings, setSettings] = useState<Settings>(defaultSettings);

  const update = <K extends keyof Settings>(key: K) => (val: Settings[K]) => {
    setSettings(prev => ({ ...prev, [key]: val }));
  };

  return (
    <div className="space-y-4">
      {/* About */}
      <div className="rounded-2xl bg-gradient-to-br from-orange-900/30 to-green-900/20 border border-orange-500/20 p-4 text-center space-y-1.5">
        <span className="text-3xl">🔍</span>
        <p className="text-[14px] font-black text-white">SatyaCheck</p>
        <p className="text-[10px] text-slate-400">सत्य की जाँच — India's AI Fake News Detector</p>
        <div className="flex items-center justify-center gap-3 pt-1">
          <span className="text-[9px] bg-slate-800 px-2 py-0.5 rounded-full text-slate-400 border border-slate-700">v1.0</span>
          <span className="text-[9px] bg-orange-500/10 px-2 py-0.5 rounded-full text-orange-400 border border-orange-500/20">99% Accuracy</span>
          <span className="text-[9px] bg-green-500/10 px-2 py-0.5 rounded-full text-green-400 border border-green-500/20">Made in India</span>
        </div>
      </div>

      {/* Main Settings */}
      <div className="rounded-2xl border border-slate-700/40 bg-slate-800/40 px-4 py-1">
        <Toggle
          value={settings.autoScan}
          onChange={update('autoScan')}
          label="Auto-check articles"
          desc="Automatically check every news article you open"
        />
        <Toggle
          value={settings.alertOnFake}
          onChange={update('alertOnFake')}
          label="Alert me about fake news"
          desc="Show a warning badge on pages with fake content"
        />
        <Toggle
          value={settings.checkImages}
          onChange={update('checkImages')}
          label="Check images"
          desc="Detect recycled or AI-generated images"
        />
        <Toggle
          value={settings.checkSources}
          onChange={update('checkSources')}
          label="Verify the news source"
          desc="Check website age, trust score and security"
        />
      </div>

      {/* Sensitivity */}
      <div className="rounded-2xl border border-slate-700/40 bg-slate-800/40 px-4 py-3 space-y-3">
        <p className="text-[11px] font-bold text-white">Detection Strictness</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { val: 'normal' as const, label: 'Normal', desc: 'Flags obvious fake news', color: 'amber' },
            { val: 'strict' as const, label: 'Strict', desc: 'Flags suspicious content too', color: 'orange' },
          ].map(opt => (
            <button
              key={opt.val}
              onClick={() => update('sensitivity')(opt.val)}
              className={`py-2.5 px-3 rounded-xl border text-left transition-all ${
                settings.sensitivity === opt.val
                  ? `bg-${opt.color}-500/20 border-${opt.color}-500/40 ring-1 ring-${opt.color}-500/30`
                  : 'bg-slate-700/30 border-slate-600/30 hover:border-slate-500/40'
              }`}
            >
              <p className={`text-[10px] font-bold ${settings.sensitivity === opt.val ? `text-${opt.color}-300` : 'text-slate-300'}`}>{opt.label}</p>
              <p className="text-[9px] text-slate-500 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Language */}
      <div className="rounded-2xl border border-slate-700/40 bg-slate-800/40 px-4 py-3 space-y-3">
        <p className="text-[11px] font-bold text-white">Result Language</p>
        <div className="grid grid-cols-2 gap-2">
          {[
            { val: 'english' as const, label: '🇬🇧 English', desc: 'Results in English' },
            { val: 'hindi' as const, label: '🇮🇳 हिंदी', desc: 'Results in Hindi' },
          ].map(opt => (
            <button
              key={opt.val}
              onClick={() => update('language')(opt.val)}
              className={`py-2.5 px-3 rounded-xl border text-left transition-all ${
                settings.language === opt.val
                  ? 'bg-orange-500/20 border-orange-500/40 ring-1 ring-orange-500/30'
                  : 'bg-slate-700/30 border-slate-600/30 hover:border-slate-500/40'
              }`}
            >
              <p className={`text-[10px] font-bold ${settings.language === opt.val ? 'text-orange-300' : 'text-slate-300'}`}>{opt.label}</p>
              <p className="text-[9px] text-slate-500 mt-0.5">{opt.desc}</p>
            </button>
          ))}
        </div>
      </div>

      <button className="w-full py-2.5 rounded-2xl bg-orange-500 hover:bg-orange-400 text-white text-[11px] font-bold transition-colors shadow-lg shadow-orange-900/30">
        Save Settings
      </button>

      <p className="text-[9px] text-slate-600 text-center">
        SatyaCheck uses AI to protect you from misinformation.
        <br />Built with ❤️ for India.
      </p>
    </div>
  );
};

export default SettingsPanel;
