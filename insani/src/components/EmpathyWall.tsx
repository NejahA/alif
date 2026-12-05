'use client';

import React, { useState } from 'react';
import { EmpathyMessage } from '../types';
import { Heart, Sparkles, Send, MessageCircleHeart } from 'lucide-react';

interface EmpathyWallProps {
  messages: EmpathyMessage[];
  onAddMessage: (author: string, message: string, tag: string) => void;
  onHeartMessage: (id: string) => void;
}

export const EmpathyWall: React.FC<EmpathyWallProps> = ({
  messages,
  onAddMessage,
  onHeartMessage,
}) => {
  const [author, setAuthor] = useState('');
  const [message, setMessage] = useState('');
  const [tag, setTag] = useState('Comfort');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    onAddMessage(author.trim() || 'A Gentle Soul', message.trim(), tag);
    setMessage('');
    setAuthor('');
  };

  const tagColors: Record<string, string> = {
    Comfort: 'bg-teal-50 text-teal-700 border-teal-200',
    Inspiration: 'bg-amber-50 text-amber-700 border-amber-200',
    Peace: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    Hope: 'bg-rose-50 text-rose-700 border-rose-200',
  };

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-emerald-50 via-teal-50 to-warmth-50 rounded-3xl p-6 sm:p-8 border border-emerald-100 flex flex-col md:flex-row items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold text-emerald-800 uppercase tracking-widest flex items-center gap-1.5 mb-1">
            <MessageCircleHeart className="w-4 h-4 text-emerald-600" />
            Empathy Wall · كلمات تُحيي الأمل
          </span>
          <h3 className="text-2xl font-bold text-zinc-900">Words That Heal</h3>
          <p className="text-sm text-zinc-600 max-w-lg mt-1">
            Leave an anonymous blessing or comforting reflection for a stranger who might be enduring a silent battle today.
          </p>
        </div>

        {/* Input box */}
        <form onSubmit={handleSubmit} className="w-full md:w-96 bg-white p-4 rounded-2xl border border-zinc-200/80 shadow-xs space-y-2.5 shrink-0">
          <textarea
            rows={2}
            placeholder="Write words of encouragement or healing..."
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full text-xs p-2.5 rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600 resize-none text-zinc-800"
          />
          <div className="flex items-center justify-between gap-2">
            <select
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              className="text-[11px] p-1.5 rounded-lg border border-zinc-200 bg-zinc-50 text-zinc-700"
            >
              <option value="Comfort">Comfort</option>
              <option value="Inspiration">Inspiration</option>
              <option value="Peace">Peace</option>
              <option value="Hope">Hope</option>
            </select>
            <button
              type="submit"
              className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer"
            >
              <Send className="w-3 h-3" />
              <span>Leave Note</span>
            </button>
          </div>
        </form>
      </div>

      {/* Grid of cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {messages.map((item) => (
          <div
            key={item.id}
            className="bg-white p-5 rounded-2xl border border-zinc-200/80 shadow-xs hover:shadow-md transition flex flex-col justify-between space-y-3"
          >
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${tagColors[item.tag] || 'bg-zinc-50 text-zinc-600 border-zinc-200'}`}>
                  {item.tag}
                </span>
                <span className="text-[11px] text-zinc-400">{item.createdAt}</span>
              </div>
              <p className="text-xs sm:text-sm text-zinc-700 leading-relaxed italic">
                "{item.message}"
              </p>
            </div>

            <div className="pt-2 border-t border-zinc-100 flex items-center justify-between text-xs">
              <span className="text-[11px] font-semibold text-zinc-500">— {item.author}</span>
              <button
                onClick={() => onHeartMessage(item.id)}
                className="flex items-center gap-1 text-xs text-rose-500 hover:text-rose-600 transition cursor-pointer"
              >
                <Heart className="w-3.5 h-3.5 fill-rose-500" />
                <span className="font-bold">{item.hearts}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
