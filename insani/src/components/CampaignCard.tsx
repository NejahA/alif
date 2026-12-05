'use client';

import React from 'react';
import { Campaign } from '../types';
import { ShieldCheck, Users, MapPin, AlertCircle, Heart, ArrowUpRight } from 'lucide-react';

interface CampaignCardProps {
  campaign: Campaign;
  onDonate: (campaignId: string) => void;
}

export const CampaignCard: React.FC<CampaignCardProps> = ({ campaign, onDonate }) => {
  const percentRaised = Math.min(100, Math.round((campaign.raisedAmount / campaign.targetAmount) * 100));

  const urgencyBadge = {
    critical: { label: 'Urgent Priority', bg: 'bg-rose-50 text-rose-700 border-rose-200' },
    high: { label: 'High Need', bg: 'bg-amber-50 text-amber-700 border-amber-200' },
    medium: { label: 'Ongoing', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  }[campaign.urgency];

  return (
    <div className="bg-white rounded-3xl border border-zinc-200/80 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 flex flex-col group">
      
      {/* Image Banner */}
      <div className="relative h-52 w-full overflow-hidden bg-zinc-100">
        <img
          src={campaign.image}
          alt={campaign.title}
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />
        
        {/* Badges on image */}
        <div className="absolute top-4 left-4 flex items-center gap-2">
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full border backdrop-blur-md ${urgencyBadge.bg}`}>
            {urgencyBadge.label}
          </span>
          {campaign.verified && (
            <span className="flex items-center gap-1 text-xs font-medium px-2.5 py-1 rounded-full bg-emerald-950/80 text-emerald-300 border border-emerald-500/40 backdrop-blur-md">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              Verified
            </span>
          )}
        </div>

        {/* Location pill */}
        <div className="absolute bottom-4 left-4 flex items-center gap-1.5 text-xs text-white/90 bg-black/40 backdrop-blur-md px-3 py-1 rounded-full">
          <MapPin className="w-3.5 h-3.5 text-emerald-400" />
          <span>{campaign.location}</span>
        </div>
      </div>

      {/* Card Content */}
      <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
        <div>
          {campaign.arabicTitle && (
            <p className="text-xs font-medium text-emerald-700 mb-1">{campaign.arabicTitle}</p>
          )}
          <h3 className="text-lg font-bold text-zinc-900 group-hover:text-emerald-700 transition-colors leading-snug">
            {campaign.title}
          </h3>
          <p className="text-sm text-zinc-600 line-clamp-2 mt-2 leading-relaxed">
            {campaign.description}
          </p>
        </div>

        {/* Progress Bar & Financials */}
        <div className="space-y-2 pt-2">
          <div className="flex justify-between items-end text-sm">
            <div>
              <span className="text-xl font-extrabold text-zinc-900">${campaign.raisedAmount.toLocaleString()}</span>
              <span className="text-xs text-zinc-400 ml-1.5 font-medium">raised of ${campaign.targetAmount.toLocaleString()}</span>
            </div>
            <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100">
              {percentRaised}%
            </span>
          </div>

          <div className="w-full h-2.5 bg-zinc-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-700"
              style={{ width: `${percentRaised}%` }}
            />
          </div>

          <div className="flex justify-between items-center text-xs text-zinc-400 pt-1">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-zinc-400" />
              {campaign.donorsCount} contributors
            </span>
            <span>{campaign.beneficiariesCount.toLocaleString()} lives supported</span>
          </div>
        </div>

        {/* Action Button */}
        <div className="pt-2">
          <button
            onClick={() => onDonate(campaign.id)}
            className="w-full py-2.5 px-4 rounded-xl font-semibold text-sm bg-zinc-900 group-hover:bg-emerald-600 text-white flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm group-hover:shadow-md group-hover:shadow-emerald-600/20"
          >
            <Heart className="w-4 h-4 fill-white/20 stroke-white" />
            <span>Support This Cause</span>
            <ArrowUpRight className="w-4 h-4 opacity-70 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </button>
        </div>

      </div>

    </div>
  );
};
