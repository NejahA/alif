'use client';

import React, { useState } from 'react';
import { X, Heart, ShieldCheck, CheckCircle2, Sparkles, CreditCard, Gift, Users } from 'lucide-react';
import { Campaign } from '../types';

interface DonationModalProps {
  isOpen: boolean;
  onClose: () => void;
  campaigns: Campaign[];
  selectedCampaignId?: string | null;
  onDonationSuccess?: (amount: number, campaignId: string) => void;
}

export const DonationModal: React.FC<DonationModalProps> = ({
  isOpen,
  onClose,
  campaigns,
  selectedCampaignId,
  onDonationSuccess,
}) => {
  const [selectedCampaign, setSelectedCampaign] = useState<string>(
    selectedCampaignId || campaigns[0]?.id || ''
  );
  const [amount, setAmount] = useState<number>(35);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [isCustom, setIsCustom] = useState<boolean>(false);
  const [donorName, setDonorName] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const currentAmount = isCustom ? Number(customAmount) || 0 : amount;

  const getImpactDescription = (amt: number) => {
    if (amt >= 150) {
      return `Supplies clean solar water access to over 25 families for 6 months, plus essential medicine packages.`;
    }
    if (amt >= 75) {
      return `Provides 1 full month of pediatric health checks, trauma counseling, and nutritional recovery food.`;
    }
    if (amt >= 35) {
      return `Delivers 1 emergency insulated winter shelter kit with 2 heavy thermal blankets and thermal clothing.`;
    }
    if (amt >= 15) {
      return `Prepares 5 hot wholesome meals and fresh clean drinking water for displaced individuals.`;
    }
    return `Every single dollar contributes directly to direct frontline survival supplies.`;
  };

  const handleDonate = (e: React.FormEvent) => {
    e.preventDefault();
    if (currentAmount <= 0) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSuccess(true);
      if (onDonationSuccess) {
        onDonationSuccess(currentAmount, selectedCampaign);
      }
    }, 1200);
  };

  const handleClose = () => {
    setIsSuccess(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs transition-all">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-zinc-100 relative animate-in fade-in zoom-in-95 duration-200">
        
        {/* Close Button */}
        <button
          onClick={handleClose}
          className="absolute top-6 right-6 p-2 rounded-full text-zinc-400 hover:text-zinc-700 hover:bg-zinc-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        {isSuccess ? (
          <div className="text-center py-8 space-y-5">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-zinc-900">May You Be Blessed</h3>
              <p className="text-emerald-700 font-semibold text-lg mt-1">
                ${currentAmount.toLocaleString()} Pledged with Compassion
              </p>
              <p className="text-sm text-zinc-500 mt-2 max-w-sm mx-auto">
                Your contribution has been recorded in the Insani transparent ledger. A receipt and impact report have been dispatched.
              </p>
            </div>

            <div className="p-4 bg-emerald-50 rounded-2xl border border-emerald-100 text-xs text-emerald-800 text-left space-y-1">
              <div className="flex items-center gap-1.5 font-bold">
                <Sparkles className="w-4 h-4 text-emerald-600" />
                <span>Immediate Humanitarian Impact:</span>
              </div>
              <p>{getImpactDescription(currentAmount)}</p>
            </div>

            <button
              onClick={handleClose}
              className="w-full py-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 text-white font-semibold transition cursor-pointer"
            >
              Back to Insani
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
                <Heart className="w-5 h-5 fill-emerald-600 stroke-emerald-600" />
              </div>
              <div>
                <h3 className="text-xl font-bold text-zinc-900">Make an Insani Pledge</h3>
                <p className="text-xs text-zinc-500">100% of your pledge delivers direct frontline aid</p>
              </div>
            </div>

            <form onSubmit={handleDonate} className="space-y-5">
              {/* Target Campaign */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-1.5">
                  Designated Cause
                </label>
                <select
                  value={selectedCampaign}
                  onChange={(e) => setSelectedCampaign(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm text-zinc-800 focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600 bg-white"
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* Amount Presets */}
              <div>
                <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider mb-2">
                  Select Giving Amount (USD)
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[15, 35, 75, 150].map((amt) => {
                    const isSelected = !isCustom && amount === amt;
                    return (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => {
                          setAmount(amt);
                          setIsCustom(false);
                        }}
                        className={`py-2.5 rounded-xl text-sm font-bold border transition cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 border-emerald-600 text-white shadow-md shadow-emerald-600/20'
                            : 'bg-zinc-50 hover:bg-zinc-100 border-zinc-200 text-zinc-700'
                        }`}
                      >
                        ${amt}
                      </button>
                    );
                  })}
                </div>

                {/* Custom Amount input */}
                <div className="mt-3">
                  <div className="relative">
                    <span className="absolute left-3.5 top-2.5 text-zinc-400 font-bold">$</span>
                    <input
                      type="number"
                      placeholder="Custom amount"
                      value={customAmount}
                      onChange={(e) => {
                        setCustomAmount(e.target.value);
                        setIsCustom(true);
                      }}
                      className="w-full pl-8 pr-4 py-2.5 rounded-xl border border-zinc-200 text-sm text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-emerald-600 focus:ring-1 focus:ring-emerald-600"
                    />
                  </div>
                </div>
              </div>

              {/* Realtime Impact Preview Card */}
              <div className="bg-emerald-50/70 border border-emerald-200/60 rounded-2xl p-4 text-xs text-emerald-900 flex items-start gap-3">
                <Sparkles className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold block text-emerald-800 mb-0.5">Your Direct Impact:</span>
                  <p className="leading-relaxed">{getImpactDescription(currentAmount)}</p>
                </div>
              </div>

              {/* Dedication & Name */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-zinc-700 uppercase tracking-wider">
                  Donor Name / Dedication
                </label>
                <input
                  type="text"
                  placeholder="Your Name (or In Honor of...)"
                  disabled={isAnonymous}
                  value={donorName}
                  onChange={(e) => setDonorName(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-200 text-sm text-zinc-800 placeholder-zinc-400 focus:outline-hidden focus:border-emerald-600 disabled:bg-zinc-100 disabled:text-zinc-400"
                />

                <label className="flex items-center gap-2 text-xs text-zinc-600 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={isAnonymous}
                    onChange={(e) => setIsAnonymous(e.target.checked)}
                    className="rounded border-zinc-300 text-emerald-600 focus:ring-emerald-500"
                  />
                  <span>Keep my donation private & anonymous</span>
                </label>
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
                disabled={isSubmitting || currentAmount <= 0}
                className="w-full py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 disabled:opacity-50 cursor-pointer"
              >
                {isSubmitting ? (
                  <span>Processing Safe Pledge...</span>
                ) : (
                  <>
                    <Heart className="w-4 h-4 fill-white" />
                    <span>Complete Pledge of ${currentAmount.toLocaleString()}</span>
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-2 text-xs text-zinc-400">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Verified Zero-Fee Channel · Verified Relief Delivery</span>
              </div>
            </form>
          </div>
        )}

      </div>
    </div>
  );
};
