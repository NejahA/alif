import React from 'react';
import { Heart, ShieldCheck, Sparkles, Mail, Github, Twitter, Instagram } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="bg-zinc-950 text-zinc-300 pt-16 pb-12 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
          
          {/* Brand & Purpose */}
          <div className="md:col-span-1 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center text-white shadow-md shadow-emerald-500/20">
                <Heart className="w-5 h-5 fill-white/20 stroke-white" />
              </div>
              <span className="text-xl font-bold tracking-tight text-white">Insani · إنساني</span>
            </div>
            <p className="text-sm text-zinc-400 leading-relaxed">
              Bridging humanitarian mutual aid, inner mental tranquility, and community compassion. Built to uplift the human spirit.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 bg-emerald-950/60 border border-emerald-800/40 px-3 py-1.5 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Transparent & Community Governed</span>
            </div>
          </div>

          {/* Quick Pillars */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-4">Pillars of Insani</h4>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li><span className="hover:text-emerald-400 transition cursor-pointer">Emergency Relief & Water</span></li>
              <li><span className="hover:text-emerald-400 transition cursor-pointer">Nafs Mindfulness & Habits</span></li>
              <li><span className="hover:text-emerald-400 transition cursor-pointer">Silah & Mutual Assistance</span></li>
              <li><span className="hover:text-emerald-400 transition cursor-pointer">Empathy Wall & Healing</span></li>
              <li><span className="hover:text-emerald-400 transition cursor-pointer">Volunteer Exchange</span></li>
            </ul>
          </div>

          {/* Core Values */}
          <div>
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase mb-4">Human Dignity</h4>
            <p className="text-sm text-zinc-400 italic mb-3">
              “Whoever relieves a hardship from a believer in this world, relief shall be granted to them in return.”
            </p>
            <p className="text-xs text-zinc-500">
              Honoring every individual with unconditional respect, dignity, and sincere presence.
            </p>
          </div>

          {/* Newsletter */}
          <div className="space-y-3">
            <h4 className="text-white text-sm font-semibold tracking-wider uppercase">Relief Dispatches</h4>
            <p className="text-xs text-zinc-400">
              Receive verified updates on campaigns, community stories, and mindfulness reflections.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                placeholder="your.email@domain.com"
                className="bg-zinc-900 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm text-zinc-200 placeholder-zinc-500 focus:outline-hidden focus:border-emerald-500 w-full"
              />
              <button className="bg-emerald-600 hover:bg-emerald-700 text-white px-3.5 py-2 rounded-xl text-sm font-medium transition cursor-pointer shrink-0">
                Join
              </button>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="pt-8 border-t border-zinc-800/80 flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-500 gap-4">
          <p>© {new Date().getFullYear()} Insani Initiative. Crafted with care for all humankind.</p>
          <div className="flex items-center gap-6">
            <span className="hover:text-zinc-400 cursor-pointer">Privacy & Dignity</span>
            <span className="hover:text-zinc-400 cursor-pointer">Transparent Financials</span>
            <span className="hover:text-zinc-400 cursor-pointer">Code of Ethics</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
