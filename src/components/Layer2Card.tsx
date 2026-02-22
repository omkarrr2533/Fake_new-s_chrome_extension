import React, { useState } from 'react';
import type { Layer2Result } from '../types';

interface Layer2CardProps {
  data: Layer2Result;
}

const Layer2Card: React.FC<Layer2CardProps> = ({ data }) => {
  const [expanded, setExpanded] = useState(false);

  const deepfakeLabel = data.deepfakeScore < 0.2 ? 'Looks Real' : data.deepfakeScore < 0.5 ? 'Possibly Edited' : 'Likely Fake / AI-Generated';
  const deepfakeColor = data.deepfakeScore < 0.2 ? 'text-emerald-400' : data.deepfakeScore < 0.5 ? 'text-amber-400' : 'text-red-400';
  const deepfakeBarColor = data.deepfakeScore < 0.2 ? 'bg-emerald-500' : data.deepfakeScore < 0.5 ? 'bg-amber-500' : 'bg-red-500';

  const icon = data.status === 'pass' ? '✅' : data.status === 'warn' ? '⚠️' : '❌';
  const statusLabel = data.status === 'pass' ? 'Images Look Genuine' : data.status === 'warn' ? 'Images Need Scrutiny' : 'Image Problems Found';
  const statusColor = data.status === 'pass' ? 'text-emerald-400' : data.status === 'warn' ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="rounded-2xl border border-slate-700/40 bg-slate-800/50 overflow-hidden">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-700/20 transition-colors text-left"
      >
        <span className="text-xl flex-shrink-0">{icon}</span>
        <div className="flex-1 min-w-0">
          <p className="text-[11px] font-bold text-white">Image Check</p>
          <p className={`text-[10px] font-semibold ${statusColor}`}>{statusLabel}</p>
        </div>
        <span className="text-slate-400 text-[10px]">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 border-t border-slate-700/30 space-y-3 pt-3">
          {!data.imageFound && (
            <div className="rounded-xl bg-slate-700/30 p-3 text-center">
              <p className="text-[10px] text-slate-400">No images found in this article to check.</p>
            </div>
          )}

          {data.imageFound && (
            <>
              {/* Old Image Reuse */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-1">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Is the image original?</p>
                {data.reverseSearchMatch ? (
                  <>
                    <p className="text-[12px] font-bold text-red-400">❌ Old image being reused!</p>
                    <p className="text-[10px] text-slate-400">
                      This image was originally published <strong>{data.imageAge}</strong> — it is being falsely used for this new story. This is a common fake news trick.
                    </p>
                  </>
                ) : (
                  <>
                    <p className="text-[12px] font-bold text-emerald-400">✅ Image appears to be original</p>
                    <p className="text-[10px] text-slate-400">This image has not been found in older, unrelated news stories.</p>
                  </>
                )}
              </div>

              {/* Deepfake / Manipulation */}
              <div className="rounded-xl bg-slate-700/30 p-3 space-y-1.5">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide">Has the image been faked or edited?</p>
                <div className="flex items-center justify-between">
                  <p className={`text-[12px] font-bold ${deepfakeColor}`}>{deepfakeLabel}</p>
                  <span className={`text-[10px] font-bold ${deepfakeColor}`}>{(data.deepfakeScore * 100).toFixed(0)}% risk</span>
                </div>
                <div className="w-full h-2 bg-slate-700 rounded-full overflow-hidden">
                  <div className={`h-full rounded-full ${deepfakeBarColor}`} style={{ width: `${data.deepfakeScore * 100}%` }} />
                </div>
              </div>

              {/* Metadata */}
              <div className="rounded-xl bg-slate-700/30 p-3">
                <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wide mb-1">Image data integrity</p>
                {data.metadataIntegrity ? (
                  <p className="text-[10px] text-emerald-400 font-semibold">✅ Image data is intact — not tampered</p>
                ) : (
                  <p className="text-[10px] text-red-400 font-semibold">❌ Image data deleted — possibly hiding the real origin</p>
                )}
              </div>

              {/* Manipulation Indicators */}
              {data.manipulationIndicators.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] text-red-400 font-bold">⚠ What we found:</p>
                  {data.manipulationIndicators.map((item, i) => (
                    <div key={i} className="flex gap-2 rounded-xl bg-red-900/15 border border-red-700/20 px-3 py-2">
                      <span className="text-red-400 text-[11px]">•</span>
                      <p className="text-[10px] text-red-200">{item}</p>
                    </div>
                  ))}
                </div>
              )}

              {data.manipulationIndicators.length === 0 && (
                <div className="rounded-xl bg-emerald-900/20 border border-emerald-700/20 p-2.5 text-center">
                  <p className="text-[10px] text-emerald-300">✓ No image manipulation detected</p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Layer2Card;
