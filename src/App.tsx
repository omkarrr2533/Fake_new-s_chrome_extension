import { useState, useCallback } from 'react';
import type { AnalysisResult, ScanProgress as ScanProgressType } from './types';
import type { MockScenario } from './data/mockAnalysis';
import { getMockResult } from './data/mockAnalysis';
import { SCAN_STEPS } from './utils/analysis';
import IdleScreen from './components/IdleScreen';
import ScanProgress from './components/ScanProgress';
import ResultHeader from './components/ResultHeader';
import Layer1Card from './components/Layer1Card';
import Layer2Card from './components/Layer2Card';
import Layer3Card from './components/Layer3Card';
import Layer4Card from './components/Layer4Card';
import Layer5Card from './components/Layer5Card';
import Layer6Card from './components/Layer6Card';
import Layer7Card from './components/Layer7Card';
import HistoryPanel from './components/HistoryPanel';
import SettingsPanel from './components/SettingsPanel';

type Tab = 'scan' | 'history' | 'settings';
type AppState = 'idle' | 'scanning' | 'result';

export function App() {
  const [tab, setTab] = useState<Tab>('scan');
  const [appState, setAppState] = useState<AppState>('idle');
  const [scanSteps, setScanSteps] = useState<ScanProgressType[]>(SCAN_STEPS.map(s => ({ ...s })));
  const [currentLayer, setCurrentLayer] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [history, setHistory] = useState<AnalysisResult[]>([]);

  const runScan = useCallback((scenario: MockScenario) => {
    setAppState('scanning');
    setTab('scan');
    setCurrentLayer(1);
    setScanSteps(SCAN_STEPS.map(s => ({ ...s, progress: 0, done: false })));

    const mockResult = getMockResult(scenario);
    // 7 layers — durations in ms
    const layerDurations = [1400, 1200, 1100, 900, 1000, 900, 800];
    const progressIntervals: ReturnType<typeof setInterval>[] = [];

    SCAN_STEPS.forEach((step, layerIdx) => {
      const startDelay = layerDurations.slice(0, layerIdx).reduce((a, b) => a + b, 0);
      const duration = layerDurations[layerIdx];

      setTimeout(() => {
        setCurrentLayer(step.layer);
        const startTime = Date.now();
        const interval = setInterval(() => {
          const elapsed = Date.now() - startTime;
          const progress = Math.min((elapsed / duration) * 100, 98);
          setScanSteps(prev => prev.map((s, i) => i === layerIdx ? { ...s, progress } : s));
          if (elapsed >= duration - 50) clearInterval(interval);
        }, 50);
        progressIntervals.push(interval);
        setTimeout(() => {
          setScanSteps(prev => prev.map((s, i) => i === layerIdx ? { ...s, progress: 100, done: true } : s));
        }, duration);
      }, startDelay);
    });

    const totalElapsed = layerDurations.reduce((a, b) => a + b, 0) + 300;
    setTimeout(() => {
      progressIntervals.forEach(clearInterval);
      setResult(mockResult);
      setHistory(prev => [{ ...mockResult, analyzedAt: new Date().toISOString() }, ...prev.slice(0, 9)]);
      setAppState('result');
      setCurrentLayer(0);
    }, totalElapsed);
  }, []);

  const handleReset = () => {
    setAppState('idle');
    setResult(null);
    setScanSteps(SCAN_STEPS.map(s => ({ ...s })));
    setCurrentLayer(0);
  };

  const handleReview = (r: AnalysisResult) => {
    setResult(r);
    setAppState('result');
    setTab('scan');
  };

  const tabs: { id: Tab; emoji: string; label: string }[] = [
    { id: 'scan', emoji: '🔍', label: 'Check' },
    { id: 'history', emoji: '📋', label: 'History' },
    { id: 'settings', emoji: '⚙️', label: 'Settings' },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center p-4">
      {/* Extension Popup Frame */}
      <div
        className="relative flex flex-col bg-slate-900 border border-slate-700/50 shadow-2xl shadow-black/70 overflow-hidden"
        style={{ width: '390px', minHeight: '600px', maxHeight: '760px', borderRadius: '20px' }}
      >
        {/* Header */}
        <div className="flex-shrink-0 flex items-center justify-between px-4 py-3 border-b border-slate-700/40 bg-slate-900/95">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-orange-500 to-green-600 flex items-center justify-center shadow">
              <span className="text-[15px]">🔍</span>
            </div>
            <div>
              <span className="text-[14px] font-black text-white tracking-tight">Satya</span>
              <span className="text-[14px] font-black text-orange-400">Check</span>
              <span className="text-[8px] text-slate-500 ml-1.5">सत्य की जाँच</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[8px] bg-orange-500/15 text-orange-400 border border-orange-500/25 px-2 py-0.5 rounded-full font-bold">7-Layer AI</span>
            {appState === 'result' && (
              <button
                onClick={handleReset}
                className="flex items-center gap-1.5 text-[10px] text-slate-400 hover:text-white transition-colors bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 rounded-xl border border-slate-700"
              >
                ← Back
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3">

          {/* IDLE STATE */}
          {appState === 'idle' && tab === 'scan' && (
            <IdleScreen onScan={runScan} isScanning={false} />
          )}

          {/* SCANNING STATE */}
          {appState === 'scanning' && (
            <div className="space-y-4">
              <div className="text-center py-3">
                <div className="inline-flex items-center gap-2.5 bg-orange-900/20 border border-orange-700/30 rounded-full px-4 py-2">
                  <span className="text-base animate-spin inline-block">⏳</span>
                  <span className="text-[11px] font-bold text-orange-300">Running 7-layer AI check...</span>
                </div>
                <p className="text-[10px] text-slate-500 mt-2">Please wait, this usually takes a few seconds</p>
              </div>
              <ScanProgress steps={scanSteps} currentLayer={currentLayer} />
            </div>
          )}

          {/* RESULT STATE */}
          {appState === 'result' && result && tab === 'scan' && (
            <div className="space-y-3">
              <ResultHeader result={result} />
              <Layer4Card data={result.layer4} />

              {/* Detail checks — collapsible */}
              <div className="space-y-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest px-0.5">All 7 Check Results:</p>
                <Layer1Card data={result.layer1} />
                <Layer2Card data={result.layer2} />
                <Layer3Card data={result.layer3} />
                <Layer5Card data={result.layer5} />
                <Layer6Card data={result.layer6} />
                <Layer7Card data={result.layer7} />
              </div>

              {/* Share / Report actions */}
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  onClick={() => runScan('fake')}
                  className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/50 text-[10px] text-slate-300 font-semibold transition-colors"
                >
                  🔄 Check Again
                </button>
                <button className="py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700/50 text-[10px] text-slate-300 font-semibold transition-colors">
                  📤 Share Result
                </button>
              </div>

              <p className="text-[9px] text-slate-600 text-center pb-1">
                SatyaCheck is AI-powered and may not be 100% perfect. Always use your own judgement.
              </p>
            </div>
          )}

          {/* HISTORY TAB */}
          {tab === 'history' && (
            <HistoryPanel history={history} onReview={handleReview} onClear={() => setHistory([])} />
          )}

          {/* SETTINGS TAB */}
          {tab === 'settings' && <SettingsPanel />}
        </div>

        {/* Bottom Navigation */}
        <div className="flex-shrink-0 flex items-center border-t border-slate-700/40 bg-slate-900/95">
          {tabs.map(({ id, emoji, label }) => (
            <button
              key={id}
              onClick={() => setTab(id)}
              className={`flex-1 flex flex-col items-center gap-1 py-3 transition-all ${
                tab === id ? 'text-orange-400' : 'text-slate-500 hover:text-slate-300'
              }`}
            >
              <span className={`text-[18px] transition-transform ${tab === id ? 'scale-110' : ''}`}>{emoji}</span>
              <span className={`text-[9px] font-bold ${tab === id ? 'text-orange-400' : ''}`}>{label}</span>
              {tab === id && (
                <div className="w-5 h-0.5 bg-orange-400 rounded-full" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Background decorations */}
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/4 w-80 h-80 bg-orange-900/8 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 right-1/4 w-80 h-80 bg-green-900/8 rounded-full blur-3xl" />
      </div>

      {/* Info bar */}
      <div className="fixed bottom-4 left-0 right-0 text-center">
        <p className="text-[9px] text-slate-700">
          SatyaCheck — India's AI Fake News Detector · Made with ❤️ for Bharat
        </p>
      </div>
    </div>
  );
}
