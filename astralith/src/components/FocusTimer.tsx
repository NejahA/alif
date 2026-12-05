import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Sparkles, Brain } from 'lucide-react';
import confetti from 'canvas-confetti';
import { audio } from '../audio/AudioEngine';

interface FocusTimerProps {
  onCompleteSession: (durationMinutes: number) => void;
  binauralActive: boolean;
  onToggleBinaural: (enabled: boolean) => void;
}

export const FocusTimer: React.FC<FocusTimerProps> = ({
  onCompleteSession,
  binauralActive,
  onToggleBinaural
}) => {
  const [mode, setMode] = useState<25 | 50>(25);
  const [timeLeft, setTimeLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  useEffect(() => {
    setTimeLeft(mode * 60);
    setIsRunning(false);
  }, [mode]);

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | null = null;
    if (isRunning && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft(prev => prev - 1);
      }, 1000);
    } else if (isRunning && timeLeft === 0) {
      setIsRunning(false);
      // Celebrate completion!
      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.8 },
        colors: ['#38bdf8', '#a855f7', '#f59e0b', '#10b981']
      });
      audio.playResonanceChord();
      onCompleteSession(mode);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isRunning, timeLeft, mode, onCompleteSession]);

  const toggleRun = () => {
    if (!isRunning && !binauralActive) {
      onToggleBinaural(true);
    }
    setIsRunning(!isRunning);
  };

  const resetTimer = () => {
    setIsRunning(false);
    setTimeLeft(mode * 60);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = 1 - timeLeft / (mode * 60);

  return (
    <div className="glass-panel rounded-2xl p-4 shadow-2xl flex flex-col items-center gap-3 w-64 border border-white/10 select-none">
      <div className="flex items-center justify-between w-full px-1">
        <div className="flex items-center gap-1.5 text-xs font-semibold tracking-wider text-sky-400 uppercase">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Resonance Anchor</span>
        </div>
        <div className="flex gap-1 text-[11px]">
          <button
            onClick={() => setMode(25)}
            className={`px-2 py-0.5 rounded transition ${mode === 25 ? 'bg-sky-500/20 text-sky-300 border border-sky-500/40' : 'text-slate-400 hover:text-white'}`}
          >
            25m
          </button>
          <button
            onClick={() => setMode(50)}
            className={`px-2 py-0.5 rounded transition ${mode === 50 ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40' : 'text-slate-400 hover:text-white'}`}
          >
            50m
          </button>
        </div>
      </div>

      {/* Radial Progress / Display */}
      <div className="relative flex items-center justify-center my-1">
        <svg className="w-28 h-28 transform -rotate-90">
          <circle
            cx="56"
            cy="56"
            r="48"
            stroke="rgba(255, 255, 255, 0.08)"
            strokeWidth="5"
            fill="transparent"
          />
          <circle
            cx="56"
            cy="56"
            r="48"
            stroke="url(#gradient)"
            strokeWidth="5"
            strokeDasharray={2 * Math.PI * 48}
            strokeDashoffset={2 * Math.PI * 48 * (1 - progress)}
            strokeLinecap="round"
            fill="transparent"
            className="transition-all duration-300"
          />
          <defs>
            <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
        </svg>

        <div className="absolute flex flex-col items-center">
          <span className="text-2xl font-mono font-bold tracking-tight text-white drop-shadow">
            {formatTime(timeLeft)}
          </span>
          <span className="text-[10px] text-slate-400 uppercase tracking-widest mt-0.5">
            {isRunning ? 'Synthesizing' : 'Calm'}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-3">
        <button
          onClick={resetTimer}
          className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition"
          title="Reset timer"
        >
          <RotateCcw className="w-4 h-4" />
        </button>

        <button
          onClick={toggleRun}
          className={`flex items-center gap-2 px-5 py-2 rounded-xl font-medium text-xs tracking-wider transition ${
            isRunning
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40 hover:bg-amber-500/30'
              : 'bg-sky-500 text-slate-950 hover:bg-sky-400 shadow-lg shadow-sky-500/20'
          }`}
        >
          {isRunning ? (
            <>
              <Pause className="w-3.5 h-3.5" /> Pause
            </>
          ) : (
            <>
              <Play className="w-3.5 h-3.5 fill-current" /> Begin Focus
            </>
          )}
        </button>

        <button
          onClick={() => onToggleBinaural(!binauralActive)}
          className={`p-2 rounded-xl border transition ${
            binauralActive
              ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
              : 'text-slate-400 border-transparent hover:bg-white/5 hover:text-white'
          }`}
          title="Toggle 10Hz Alpha Binaural Wave"
        >
          <Brain className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
