'use client';

import React, { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Wind, Heart, Sparkles } from 'lucide-react';

export const BreathingWidget: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const [phase, setPhase] = useState<'inhale' | 'hold' | 'exhale'>('inhale');
  const [timeLeft, setTimeLeft] = useState(4);
  const [completedCycles, setCompletedCycles] = useState(0);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isActive) {
      timer = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev > 1) {
            return prev - 1;
          }
          // Transition phases:
          if (phase === 'inhale') {
            setPhase('hold');
            return 7;
          } else if (phase === 'hold') {
            setPhase('exhale');
            return 8;
          } else {
            setPhase('inhale');
            setCompletedCycles((c) => c + 1);
            return 4;
          }
        });
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [isActive, phase]);

  const handleReset = () => {
    setIsActive(false);
    setPhase('inhale');
    setTimeLeft(4);
  };

  const getPhaseText = () => {
    switch (phase) {
      case 'inhale':
        return 'Inhale deeply through the nose...';
      case 'hold':
        return 'Hold gently & rest in the stillness...';
      case 'exhale':
        return 'Slowly release all tension & worry...';
    }
  };

  const getCircleScale = () => {
    if (!isActive) return 'scale-100';
    if (phase === 'inhale') return 'scale-125 duration-[4000ms]';
    if (phase === 'hold') return 'scale-125 duration-0';
    return 'scale-90 duration-[8000ms]';
  };

  return (
    <div className="bg-gradient-to-br from-emerald-900 to-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl relative overflow-hidden border border-emerald-800/40">
      {/* Background ambient accents */}
      <div className="absolute -top-24 -right-24 w-60 h-60 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-24 -left-24 w-60 h-60 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-emerald-300 bg-emerald-800/50 px-3 py-1 rounded-full mb-4 border border-emerald-700/50">
          <Wind className="w-3.5 h-3.5" />
          <span>Nafs Tranquility · 4-7-8 Breathing Reset</span>
        </div>

        <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-2">
          Center Your Inner State
        </h3>
        <p className="text-sm text-emerald-200/80 max-w-md mb-8">
          A proven practice to lower cortisol, calm autonomic anxiety, and return your mind to quiet clarity.
        </p>

        {/* Breathing Circle */}
        <div className="relative flex items-center justify-center w-56 h-56 mb-8">
          {/* Outer glow ring */}
          <div
            className={`absolute inset-0 rounded-full bg-emerald-500/20 transition-all ease-in-out ${getCircleScale()} blur-lg`}
          />
          {/* Middle Ring */}
          <div
            className={`absolute inset-4 rounded-full border-2 border-emerald-400/40 transition-all ease-in-out ${getCircleScale()}`}
          />
          {/* Main Breathing Core */}
          <div
            className={`w-36 h-36 rounded-full bg-gradient-to-tr from-emerald-600 to-teal-400 flex flex-col items-center justify-center text-white shadow-lg shadow-emerald-500/40 transition-transform ease-in-out ${getCircleScale()}`}
          >
            <span className="text-3xl font-extrabold tracking-tight">{timeLeft}s</span>
            <span className="text-xs uppercase font-medium tracking-widest text-emerald-100">
              {phase}
            </span>
          </div>
        </div>

        {/* Dynamic Instructional Text */}
        <p className="text-base font-medium text-emerald-100 h-8 transition-opacity duration-300 mb-6">
          {isActive ? getPhaseText() : 'Press start to begin your breathing session'}
        </p>

        {/* Controls */}
        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsActive(!isActive)}
            className="flex items-center gap-2 px-6 py-2.5 rounded-xl font-semibold bg-white text-emerald-950 hover:bg-emerald-50 active:scale-95 transition cursor-pointer shadow-md"
          >
            {isActive ? (
              <>
                <Pause className="w-4 h-4 fill-emerald-950" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-emerald-950" />
                <span>Begin Flow</span>
              </>
            )}
          </button>
          
          <button
            onClick={handleReset}
            className="p-2.5 rounded-xl bg-emerald-800/60 hover:bg-emerald-700/60 text-emerald-200 transition cursor-pointer border border-emerald-700/40"
            title="Reset"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Cycles counter */}
        <div className="mt-6 flex items-center gap-2 text-xs text-emerald-300/80">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Completed Cycles Today: <strong>{completedCycles}</strong></span>
        </div>
      </div>
    </div>
  );
};
