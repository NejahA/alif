'use client';

import React from 'react';
import { ShieldCheck, Heart, Droplets, Users, Sparkles, TrendingUp, CheckCircle2 } from 'lucide-react';

interface ImpactHubProps {
  totalRaised: number;
  totalDonors: number;
}

export const ImpactHub: React.FC<ImpactHubProps> = ({ totalRaised, totalDonors }) => {
  const stats = [
    {
      label: 'Direct Frontline Aid',
      value: `$${totalRaised.toLocaleString()}`,
      sub: '100% verified allocation',
      icon: Heart,
      color: 'text-rose-600 bg-rose-50 border-rose-100',
    },
    {
      label: 'Humanitarian Beneficiaries',
      value: '22,900+',
      sub: 'Families & children sustained',
      icon: Users,
      color: 'text-emerald-600 bg-emerald-50 border-emerald-100',
    },
    {
      label: 'Clean Water Delivered',
      value: '1.4M Liters',
      sub: 'Solar powered distribution',
      icon: Droplets,
      color: 'text-teal-600 bg-teal-50 border-teal-100',
    },
    {
      label: 'Global Contributors',
      value: totalDonors.toLocaleString(),
      sub: 'Joined across 48 nations',
      icon: Sparkles,
      color: 'text-amber-600 bg-amber-50 border-amber-100',
    },
  ];

  const transparentLedger = [
    {
      id: 'tx-101',
      date: 'Today, 09:40 AM',
      cause: 'Emergency Winter Warmth',
      amount: '$4,200',
      action: 'Disbursed to Thermal Blanket Procurement (Zone A)',
      status: 'Audited & Verified',
    },
    {
      id: 'tx-102',
      date: 'Yesterday, 04:15 PM',
      cause: 'Solar Desalination Well',
      amount: '$6,800',
      action: 'Pump Installation & Filtration Replacement',
      status: 'Audited & Verified',
    },
    {
      id: 'tx-103',
      date: 'Nov 14, 2026',
      cause: 'Mobile Pediatric Clinic',
      amount: '$3,150',
      action: 'Purchased Trauma Counseling Supplies & Vaccines',
      status: 'Audited & Verified',
    },
    {
      id: 'tx-104',
      date: 'Nov 12, 2026',
      cause: 'Daily Hot Meals Kitchen',
      amount: '$2,450',
      action: 'Wholesome Grains & Fresh Produce Delivery',
      status: 'Audited & Verified',
    },
  ];

  return (
    <div className="space-y-10">
      
      {/* Hero Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div
              key={idx}
              className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs flex flex-col justify-between space-y-4"
            >
              <div className="flex items-center justify-between">
                <span className={`p-3 rounded-2xl border ${stat.color}`}>
                  <Icon className="w-5 h-5" />
                </span>
                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                  <TrendingUp className="w-3 h-3" /> Live
                </span>
              </div>
              <div>
                <p className="text-2xl sm:text-3xl font-black text-zinc-900 tracking-tight">
                  {stat.value}
                </p>
                <p className="text-xs font-semibold text-zinc-700 mt-1">{stat.label}</p>
                <p className="text-[11px] text-zinc-400 mt-0.5">{stat.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Transparent Ledger Table */}
      <div className="bg-white rounded-3xl border border-zinc-200/80 shadow-xs overflow-hidden">
        <div className="p-6 border-b border-zinc-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-600" />
              <h3 className="text-lg font-bold text-zinc-900">Insani Open Humanitarian Ledger</h3>
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Every dollar accounted for. Real-time disbursement tracking with transparent receipts.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1.5 rounded-xl bg-zinc-100 text-zinc-700">
            Public Audit Hash #0x9F4A...88E
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-zinc-600">
            <thead className="bg-zinc-50 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider border-b border-zinc-100">
              <tr>
                <th className="py-3 px-6">Timestamp</th>
                <th className="py-3 px-6">Designated Cause</th>
                <th className="py-3 px-6">Disbursement Action</th>
                <th className="py-3 px-6">Allocation</th>
                <th className="py-3 px-6 text-right">Verification</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100">
              {transparentLedger.map((row) => (
                <tr key={row.id} className="hover:bg-zinc-50/60 transition-colors">
                  <td className="py-4 px-6 text-zinc-400 whitespace-nowrap">{row.date}</td>
                  <td className="py-4 px-6 font-semibold text-zinc-800">{row.cause}</td>
                  <td className="py-4 px-6 text-zinc-600">{row.action}</td>
                  <td className="py-4 px-6 font-bold text-emerald-700">{row.amount}</td>
                  <td className="py-4 px-6 text-right whitespace-nowrap">
                    <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200/60">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};
