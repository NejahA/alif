'use client';

import React, { useState } from 'react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { CampaignCard } from '../components/CampaignCard';
import { DonationModal } from '../components/DonationModal';
import { BreathingWidget } from '../components/BreathingWidget';
import { HabitTracker } from '../components/HabitTracker';
import { KindnessBoard } from '../components/KindnessBoard';
import { EmpathyWall } from '../components/EmpathyWall';
import { VolunteerSection } from '../components/VolunteerSection';
import { ImpactHub } from '../components/ImpactHub';

import {
  initialCampaigns,
  initialVolunteers,
  initialHabits,
  initialKindnessPosts,
  initialEmpathyMessages,
} from '../data/mockData';
import { Campaign, HabitItem, KindnessPost, EmpathyMessage } from '../types';
import { Heart, Sparkles, HandHeart, Activity, Users, ShieldCheck, ArrowRight, Check } from 'lucide-react';

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>('aid');
  const [campaigns, setCampaigns] = useState<Campaign[]>(initialCampaigns);
  const [volunteers, setVolunteers] = useState(initialVolunteers);
  const [habits, setHabits] = useState<HabitItem[]>(initialHabits);
  const [kindnessPosts, setKindnessPosts] = useState<KindnessPost[]>(initialKindnessPosts);
  const [empathyMessages, setEmpathyMessages] = useState<EmpathyMessage[]>(initialEmpathyMessages);

  // Donation Modal states
  const [isDonateOpen, setIsDonateOpen] = useState(false);
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);

  const totalRaised = campaigns.reduce((acc, c) => acc + c.raisedAmount, 0);
  const totalDonors = campaigns.reduce((acc, c) => acc + c.donorsCount, 0);

  // Handlers
  const handleOpenDonate = (campaignId?: string) => {
    setSelectedCampaignId(campaignId || null);
    setIsDonateOpen(true);
  };

  const handleDonationSuccess = (amount: number, campaignId: string) => {
    setCampaigns((prev) =>
      prev.map((c) => {
        if (c.id === campaignId) {
          return {
            ...c,
            raisedAmount: c.raisedAmount + amount,
            donorsCount: c.donorsCount + 1,
          };
        }
        return c;
      })
    );
  };

  const handleToggleHabit = (id: string) => {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id === id) {
          const isDone = !h.completed;
          return {
            ...h,
            completed: isDone,
            streak: isDone ? h.streak + 1 : Math.max(0, h.streak - 1),
          };
        }
        return h;
      })
    );
  };

  const handleAddHabit = (name: string, category: 'mindfulness' | 'kindness' | 'health' | 'growth') => {
    const newHabit: HabitItem = {
      id: `h-${Date.now()}`,
      name,
      category,
      frequency: 'Daily',
      completed: false,
      streak: 1,
    };
    setHabits([newHabit, ...habits]);
  };

  const handleAddKindnessPost = (
    post: Omit<KindnessPost, 'id' | 'timeAgo' | 'responsesCount' | 'likesCount'>
  ) => {
    const newPost: KindnessPost = {
      ...post,
      id: `kp-${Date.now()}`,
      timeAgo: 'Just now',
      responsesCount: 0,
      likesCount: 1,
    };
    setKindnessPosts([newPost, ...kindnessPosts]);
  };

  const handleLikeKindnessPost = (id: string) => {
    setKindnessPosts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, likesCount: p.likesCount + 1 } : p))
    );
  };

  const handleAddEmpathyMessage = (author: string, message: string, tag: string) => {
    const newMsg: EmpathyMessage = {
      id: `em-${Date.now()}`,
      author,
      message,
      tag,
      hearts: 1,
      createdAt: 'Just now',
    };
    setEmpathyMessages([newMsg, ...empathyMessages]);
  };

  const handleHeartEmpathyMessage = (id: string) => {
    setEmpathyMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, hearts: m.hearts + 1 } : m))
    );
  };

  const handleApplyVolunteer = (volId: string) => {
    setVolunteers((prev) =>
      prev.map((v) => (v.id === volId ? { ...v, spotsFilled: v.spotsFilled + 1 } : v))
    );
  };

  return (
    <div className="flex flex-col min-h-screen">
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenDonate={() => handleOpenDonate()}
      />

      <main className="flex-1 pb-20">
        
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-b from-emerald-50/60 via-zinc-50 to-zinc-50 pt-12 pb-16 border-b border-zinc-200/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
            <div className="text-center max-w-3xl mx-auto space-y-6">
              
              <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-emerald-200 shadow-xs text-xs font-semibold text-emerald-800">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Uniting Humanitarian Aid, Inner Peace & Mutual Solidarity</span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black text-zinc-900 tracking-tight leading-[1.15]">
                Dignity for Every <br />
                <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-800 bg-clip-text text-transparent">
                  Human Spirit
                </span>
                <span className="block text-2xl sm:text-3xl font-bold text-emerald-800/80 mt-2 font-serif">
                  إنساني · نحو كرامة الإنسان وتراحمه
                </span>
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-2xl mx-auto">
                Insani is an integrated ecosystem dedicated to relieving urgent human distress, nurturing inner mental harmony through mindful habits, and uniting neighbors in acts of selfless kindness.
              </p>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  onClick={() => handleOpenDonate()}
                  className="px-6 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg shadow-emerald-600/25 flex items-center gap-2 transition cursor-pointer"
                >
                  <HandHeart className="w-4 h-4" />
                  <span>Support Active Relief</span>
                </button>
                <button
                  onClick={() => setActiveTab('wellbeing')}
                  className="px-6 py-3.5 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-800 font-bold text-sm border border-zinc-200 shadow-xs flex items-center gap-2 transition cursor-pointer"
                >
                  <Activity className="w-4 h-4 text-emerald-600" />
                  <span>Explore Nafs Wellbeing</span>
                </button>
                <button
                  onClick={() => setActiveTab('kindness')}
                  className="px-6 py-3.5 rounded-2xl bg-white hover:bg-zinc-100 text-zinc-800 font-bold text-sm border border-zinc-200 shadow-xs flex items-center gap-2 transition cursor-pointer"
                >
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>Kindness Board</span>
                </button>
              </div>

              {/* Quick Trust Highlights */}
              <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 max-w-2xl mx-auto text-left">
                <div className="p-3 bg-white/70 rounded-2xl border border-zinc-200/60 shadow-2xs">
                  <span className="text-xl font-black text-zinc-900">${(totalRaised / 1000).toFixed(1)}k+</span>
                  <p className="text-[11px] text-zinc-500 font-medium">Relief Provided</p>
                </div>
                <div className="p-3 bg-white/70 rounded-2xl border border-zinc-200/60 shadow-2xs">
                  <span className="text-xl font-black text-zinc-900">22,900+</span>
                  <p className="text-[11px] text-zinc-500 font-medium">Beneficiaries</p>
                </div>
                <div className="p-3 bg-white/70 rounded-2xl border border-zinc-200/60 shadow-2xs">
                  <span className="text-xl font-black text-zinc-900">100%</span>
                  <p className="text-[11px] text-zinc-500 font-medium">Transparent Fund</p>
                </div>
                <div className="p-3 bg-white/70 rounded-2xl border border-zinc-200/60 shadow-2xs">
                  <span className="text-xl font-black text-zinc-900">3,980+</span>
                  <p className="text-[11px] text-zinc-500 font-medium">Kindness Deeds</p>
                </div>
              </div>

            </div>
          </div>
        </section>

        {/* Content Body Based on Active Tab */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
          
          {/* TAB 1: Humanitarian Aid */}
          {activeTab === 'aid' && (
            <div className="space-y-16 animate-in fade-in duration-300">
              
              {/* Campaigns section */}
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4">
                  <div>
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-1.5 mb-1">
                      <HandHeart className="w-4 h-4 text-emerald-600" />
                      Active Relief Missions
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-zinc-900">
                      Emergency Campaigns & Urgent Appeals
                    </h2>
                  </div>
                  <button
                    onClick={() => handleOpenDonate()}
                    className="text-xs font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 px-4 py-2 rounded-xl transition cursor-pointer"
                  >
                    Quick General Donation →
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {campaigns.map((campaign) => (
                    <CampaignCard
                      key={campaign.id}
                      campaign={campaign}
                      onDonate={(id) => handleOpenDonate(id)}
                    />
                  ))}
                </div>
              </div>

              {/* Volunteer Opportunities */}
              <div className="pt-8 border-t border-zinc-200/60">
                <VolunteerSection
                  volunteers={volunteers}
                  onApply={handleApplyVolunteer}
                />
              </div>

            </div>
          )}

          {/* TAB 2: Nafs & Well-Being */}
          {activeTab === 'wellbeing' && (
            <div className="space-y-12 animate-in fade-in duration-300">
              
              {/* 4-7-8 Breathing Guide */}
              <BreathingWidget />

              {/* Daily Habit & Gratitude Tracker */}
              <HabitTracker
                habits={habits}
                onToggleHabit={handleToggleHabit}
                onAddHabit={handleAddHabit}
              />

            </div>
          )}

          {/* TAB 3: Kindness & Silah */}
          {activeTab === 'kindness' && (
            <div className="space-y-12 animate-in fade-in duration-300">
              
              {/* Mutual Aid and Offers Board */}
              <KindnessBoard
                posts={kindnessPosts}
                onAddPost={handleAddKindnessPost}
                onLikePost={handleLikeKindnessPost}
              />

              {/* Empathy Wall */}
              <div className="pt-8 border-t border-zinc-200/60">
                <EmpathyWall
                  messages={empathyMessages}
                  onAddMessage={handleAddEmpathyMessage}
                  onHeartMessage={handleHeartEmpathyMessage}
                />
              </div>

            </div>
          )}

          {/* TAB 4: Our Impact */}
          {activeTab === 'impact' && (
            <div className="animate-in fade-in duration-300">
              <ImpactHub totalRaised={totalRaised} totalDonors={totalDonors} />
            </div>
          )}

        </div>

      </main>

      {/* Donation Pledge Modal */}
      <DonationModal
        isOpen={isDonateOpen}
        onClose={() => setIsDonateOpen(false)}
        campaigns={campaigns}
        selectedCampaignId={selectedCampaignId}
        onDonationSuccess={handleDonationSuccess}
      />

      <Footer />
    </div>
  );
}
