import React, { useEffect, useState, useRef } from 'react';
import { Volume2, Sliders, X, Radio, Music, Sparkles } from 'lucide-react';
import { audio, type BinauralMode } from '../audio/AudioEngine';

interface SoundscapeMixerProps {
  isOpen: boolean;
  onClose: () => void;
  binauralMode: BinauralMode;
  onSetBinauralMode: (mode: BinauralMode) => void;
}

export const SoundscapeMixer: React.FC<SoundscapeMixerProps> = ({
  isOpen,
  onClose,
  binauralMode,
  onSetBinauralMode
}) => {
  const [masterVol, setMasterVol] = useState(0.6);
  const [droneVol, setDroneVol] = useState(0.25);
  const [windVol, setWindVol] = useState(0.08);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Audio spectrum visualizer loop
  useEffect(() => {
    if (!isOpen) return;

    let animId: number;
    const render = () => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const freqData = audio.getFrequencyData();
          ctx.clearRect(0, 0, canvas.width, canvas.height);

          const barCount = 20;
          const barWidth = canvas.width / barCount - 2;

          for (let i = 0; i < barCount; i++) {
            const val = freqData[i] || 0;
            const percent = val / 255;
            const height = Math.max(3, percent * canvas.height);
            const x = i * (barWidth + 2);
            const y = canvas.height - height;

            const grad = ctx.createLinearGradient(0, y, 0, canvas.height);
            grad.addColorStop(0, '#38bdf8');
            grad.addColorStop(1, '#a855f7');

            ctx.fillStyle = grad;
            ctx.fillRect(x, y, barWidth, height);
          }
        }
      }
      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [isOpen]);

  if (!isOpen) return null;

  const handleMasterChange = (val: number) => {
    setMasterVol(val);
    audio.setMasterVolume(val);
  };

  const handleDroneChange = (val: number) => {
    setDroneVol(val);
    audio.setDroneVolume(val);
  };

  const handleWindChange = (val: number) => {
    setWindVol(val);
    audio.setWindVolume(val);
  };

  const binauralOptions: { id: BinauralMode; label: string; freq: string; desc: string }[] = [
    { id: 'theta', label: 'Theta', freq: '6 Hz', desc: 'Subconscious drift & deep visualization' },
    { id: 'alpha', label: 'Alpha', freq: '10 Hz', desc: 'Flow state & creative calm' },
    { id: 'gamma', label: 'Gamma', freq: '40 Hz', desc: 'High-intensity analytical problem solving' },
    { id: 'off', label: 'Off', freq: '—', desc: 'Ambient soundscape only' }
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="glass-panel w-full max-w-md rounded-2xl border border-white/10 p-6 shadow-2xl flex flex-col gap-5">
        <div className="flex items-center justify-between border-b border-white/5 pb-3">
          <div className="flex items-center gap-2 text-white font-semibold">
            <Sliders className="w-5 h-5 text-sky-400" />
            <span>Harmonic Soundscape Mixer</span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/5 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Real-Time Frequency Spectrum Visualizer */}
        <div className="flex flex-col gap-1.5 bg-slate-950/60 p-3 rounded-xl border border-white/5">
          <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
            <span>ACOUSTIC SPECTRUM</span>
            <span className="text-sky-400">REAL-TIME</span>
          </div>
          <canvas ref={canvasRef} width={360} height={48} className="w-full h-12 rounded" />
        </div>

        {/* Volume Faders */}
        <div className="flex flex-col gap-3.5">
          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-sky-400" /> Master Volume
              </span>
              <span className="text-slate-400 font-mono text-[11px]">{Math.round(masterVol * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={masterVol}
              onChange={e => handleMasterChange(Number(e.target.value))}
              className="w-full accent-sky-400 cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Music className="w-3.5 h-3.5 text-purple-400" /> Cosmic Sub-Drone
              </span>
              <span className="text-slate-400 font-mono text-[11px]">{Math.round((droneVol / 0.5) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.01}
              value={droneVol}
              onChange={e => handleDroneChange(Number(e.target.value))}
              className="w-full accent-purple-400 cursor-pointer"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between text-xs">
              <span className="text-slate-300 font-medium flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-400" /> Solar Wind & Pink Noise
              </span>
              <span className="text-slate-400 font-mono text-[11px]">{Math.round((windVol / 0.3) * 100)}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={0.3}
              step={0.01}
              value={windVol}
              onChange={e => handleWindChange(Number(e.target.value))}
              className="w-full accent-amber-400 cursor-pointer"
            />
          </div>
        </div>

        {/* Binaural Brainwave State Selection */}
        <div className="flex flex-col gap-2 pt-2 border-t border-white/5">
          <label className="text-[11px] uppercase tracking-wider text-slate-400 font-mono flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-sky-400" /> Binaural Wave Synchronization
          </label>
          <div className="grid grid-cols-2 gap-2">
            {binauralOptions.map(opt => (
              <button
                key={opt.id}
                onClick={() => onSetBinauralMode(opt.id)}
                className={`p-2.5 rounded-xl border text-left flex flex-col gap-0.5 transition ${
                  binauralMode === opt.id
                    ? 'bg-sky-500/20 border-sky-500/50 text-white shadow-lg shadow-sky-500/10'
                    : 'bg-white/5 border-white/5 text-slate-400 hover:text-white hover:bg-white/10'
                }`}
              >
                <div className="flex justify-between items-center w-full">
                  <span className="text-xs font-semibold text-white">{opt.label}</span>
                  <span className="text-[10px] font-mono text-sky-400 font-bold">{opt.freq}</span>
                </div>
                <span className="text-[10px] text-slate-400 leading-tight">{opt.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <button
          onClick={onClose}
          className="w-full py-2 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-medium transition"
        >
          Close Deck
        </button>
      </div>
    </div>
  );
};
