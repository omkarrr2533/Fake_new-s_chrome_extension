import type { ScanProgress } from '../types';

export const SCAN_STEPS: ScanProgress[] = [
  { layer: 1, label: 'Reading & understanding the article...', icon: '🔍', progress: 0, done: false },
  { layer: 2, label: 'Checking images for tampering...', icon: '🖼️', progress: 0, done: false },
  { layer: 3, label: 'Verifying the news source...', icon: '🌐', progress: 0, done: false },
  { layer: 4, label: 'Generating your verdict...', icon: '⚖️', progress: 0, done: false },
  { layer: 5, label: 'Checking article citations & author...', icon: '📰', progress: 0, done: false },
  { layer: 6, label: 'Analysing regional language content...', icon: '🇮🇳', progress: 0, done: false },
  { layer: 7, label: 'Cross-checking with AI training data...', icon: '🧠', progress: 0, done: false },
];

export function getRiskColor(risk: string): string {
  switch (risk) {
    case 'TRUSTWORTHY': return 'text-emerald-400';
    case 'BE CAREFUL': return 'text-amber-400';
    case 'MISLEADING': return 'text-orange-400';
    case 'FAKE NEWS': return 'text-red-400';
    default: return 'text-slate-400';
  }
}

export function getRiskBg(risk: string): string {
  switch (risk) {
    case 'TRUSTWORTHY': return 'bg-emerald-500/10 border-emerald-500/30';
    case 'BE CAREFUL': return 'bg-amber-500/10 border-amber-500/30';
    case 'MISLEADING': return 'bg-orange-500/10 border-orange-500/30';
    case 'FAKE NEWS': return 'bg-red-500/10 border-red-500/30';
    default: return 'bg-slate-500/10 border-slate-500/30';
  }
}

export function getRiskGradient(risk: string): string {
  switch (risk) {
    case 'TRUSTWORTHY': return 'from-emerald-500 to-teal-500';
    case 'BE CAREFUL': return 'from-amber-500 to-yellow-500';
    case 'MISLEADING': return 'from-orange-500 to-amber-500';
    case 'FAKE NEWS': return 'from-red-500 to-rose-600';
    default: return 'from-slate-500 to-slate-600';
  }
}

export function getRiskEmoji(risk: string): string {
  switch (risk) {
    case 'TRUSTWORTHY': return '✅';
    case 'BE CAREFUL': return '⚠️';
    case 'MISLEADING': return '🔶';
    case 'FAKE NEWS': return '🚨';
    default: return '❓';
  }
}

export function getRiskDescription(risk: string): string {
  switch (risk) {
    case 'TRUSTWORTHY': return 'This news appears to be genuine and safe to read and share.';
    case 'BE CAREFUL': return 'Some parts of this news are unverified. Read with caution before sharing.';
    case 'MISLEADING': return 'This news is likely misleading. The headline may not match the actual story.';
    case 'FAKE NEWS': return 'This is almost certainly fake news. Do not share this article anywhere.';
    default: return '';
  }
}

export function getLayerStatusColor(status: string): string {
  switch (status) {
    case 'pass': return 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20';
    case 'warn': return 'text-amber-400 bg-amber-500/10 border-amber-500/20';
    case 'fail': return 'text-red-400 bg-red-500/10 border-red-500/20';
    default: return 'text-slate-400 bg-slate-500/10 border-slate-500/20';
  }
}

export function getSeverityColor(severity: string): string {
  switch (severity) {
    case 'high': return 'text-red-300 bg-red-500/10 border-red-500/20';
    case 'medium': return 'text-amber-300 bg-amber-500/10 border-amber-500/20';
    case 'low': return 'text-blue-300 bg-blue-500/10 border-blue-500/20';
    default: return 'text-slate-300';
  }
}
