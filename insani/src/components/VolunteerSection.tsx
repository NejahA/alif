'use client';

import React, { useState } from 'react';
import { VolunteerOpportunity } from '../types';
import { Users, Clock, MapPin, CheckCircle2, ChevronRight, Award } from 'lucide-react';

interface VolunteerSectionProps {
  volunteers: VolunteerOpportunity[];
  onApply: (volId: string) => void;
}

export const VolunteerSection: React.FC<VolunteerSectionProps> = ({
  volunteers,
  onApply,
}) => {
  const [appliedIds, setAppliedIds] = useState<string[]>([]);
  const [activeVol, setActiveVol] = useState<VolunteerOpportunity | null>(null);

  const handleConfirmApply = () => {
    if (activeVol) {
      setAppliedIds([...appliedIds, activeVol.id]);
      onApply(activeVol.id);
      setActiveVol(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold text-emerald-700 uppercase tracking-widest flex items-center gap-1.5 mb-1">
            <Award className="w-4 h-4 text-emerald-600" />
            Humanitarian Volunteering
          </span>
          <h3 className="text-xl sm:text-2xl font-bold text-zinc-900">
            Lend Your Time, Heart & Hands
          </h3>
          <p className="text-sm text-zinc-500 mt-1">
            Whether mentoring virtually or delivering relief packages in your area, your presence makes humanity whole.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {volunteers.map((vol) => {
          const isApplied = appliedIds.includes(vol.id);
          const percentSpots = Math.round((vol.spotsFilled / vol.spotsNeeded) * 100);

          return (
            <div
              key={vol.id}
              className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200/60">
                    {vol.category}
                  </span>
                  <span className="text-[11px] font-medium text-zinc-400 capitalize">
                    {vol.type}
                  </span>
                </div>

                <h4 className="text-base font-bold text-zinc-900 leading-snug">
                  {vol.title}
                </h4>

                <p className="text-xs text-zinc-500 font-medium">
                  Led by: <span className="text-zinc-700">{vol.organization}</span>
                </p>

                <p className="text-xs text-zinc-600 leading-relaxed">
                  {vol.description}
                </p>
              </div>

              {/* Meta information */}
              <div className="pt-3 border-t border-zinc-100 space-y-3">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-zinc-400" />
                    {vol.hoursPerWeek} hrs/week
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                    {vol.location}
                  </span>
                </div>

                {/* Progress spots */}
                <div className="space-y-1">
                  <div className="flex justify-between text-[11px] text-zinc-500 font-medium">
                    <span>Volunteers joined</span>
                    <span>{vol.spotsFilled} / {vol.spotsNeeded}</span>
                  </div>
                  <div className="w-full h-1.5 bg-zinc-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-500 rounded-full"
                      style={{ width: `${percentSpots}%` }}
                    />
                  </div>
                </div>

                <button
                  disabled={isApplied}
                  onClick={() => setActiveVol(vol)}
                  className={`w-full py-2.5 rounded-xl font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    isApplied
                      ? 'bg-emerald-100 text-emerald-800 cursor-default'
                      : 'bg-zinc-900 hover:bg-emerald-600 text-white shadow-xs'
                  }`}
                >
                  {isApplied ? (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span>Application Submitted</span>
                    </>
                  ) : (
                    <>
                      <span>Volunteer for this Role</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>

            </div>
          );
        })}
      </div>

      {/* Confirmation modal */}
      {activeVol && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-zinc-100 space-y-4">
            <h3 className="text-lg font-bold text-zinc-900">Volunteer Application</h3>
            <p className="text-xs text-zinc-600 leading-relaxed">
              You are signing up for: <strong>{activeVol.title}</strong> with <strong>{activeVol.organization}</strong> ({activeVol.hoursPerWeek} hrs/wk).
            </p>
            <p className="text-xs text-zinc-500">
              Our community coordinator will reach out via email to arrange your onboarding and materials.
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setActiveVol(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
              >
                Back
              </button>
              <button
                onClick={handleConfirmApply}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Confirm Volunteer Interest
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
