'use client';

import React, { useState } from 'react';
import { KindnessPost } from '../types';
import { Heart, MessageSquare, Plus, MapPin, HandHeart, Sparkles, Filter, CheckCircle2 } from 'lucide-react';

interface KindnessBoardProps {
  posts: KindnessPost[];
  onAddPost: (post: Omit<KindnessPost, 'id' | 'timeAgo' | 'responsesCount' | 'likesCount'>) => void;
  onLikePost: (id: string) => void;
}

export const KindnessBoard: React.FC<KindnessBoardProps> = ({
  posts,
  onAddPost,
  onLikePost,
}) => {
  const [filter, setFilter] = useState<'all' | 'request' | 'offer' | 'story'>('all');
  const [showModal, setShowModal] = useState(false);

  // Form states
  const [author, setAuthor] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [type, setType] = useState<'request' | 'offer' | 'story'>('offer');
  const [category, setCategory] = useState<'food' | 'mental_support' | 'elderly' | 'tutoring' | 'general'>('general');
  const [location, setLocation] = useState('');

  const filteredPosts = posts.filter((p) => {
    if (filter === 'all') return true;
    return p.type === filter;
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    onAddPost({
      author: author.trim() || 'Caring Neighbor',
      avatarBg: type === 'offer' ? 'bg-emerald-600' : type === 'request' ? 'bg-amber-600' : 'bg-purple-600',
      type,
      category,
      title: title.trim(),
      content: content.trim(),
      location: location.trim() || 'Community Wide',
      resolved: false,
    });

    setTitle('');
    setContent('');
    setAuthor('');
    setLocation('');
    setShowModal(false);
  };

  const typeBadge = (postType: string) => {
    switch (postType) {
      case 'offer':
        return { label: 'Offering Help', bg: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'request':
        return { label: 'Assistance Needed', bg: 'bg-amber-50 text-amber-700 border-amber-200' };
      default:
        return { label: 'Heartwarming Story', bg: 'bg-purple-50 text-purple-700 border-purple-200' };
    }
  };

  return (
    <div className="space-y-6">
      
      {/* Header and Filter Controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-4 sm:p-6 rounded-3xl border border-zinc-200/80 shadow-xs">
        <div>
          <h3 className="text-xl font-bold text-zinc-900 flex items-center gap-2">
            <HandHeart className="w-5 h-5 text-emerald-600" />
            <span>Kindness & Silah Board (صلة الرحم والتكافل)</span>
          </h3>
          <p className="text-xs sm:text-sm text-zinc-500 mt-1">
            A peer-to-peer sanctuary to request neighborly aid, offer warm skills, and inspire hope.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm transition shadow-md shadow-emerald-600/20 cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Post an Offer or Request</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { id: 'all', label: 'All Community Posts' },
          { id: 'offer', label: 'Offers of Help' },
          { id: 'request', label: 'Requests for Aid' },
          { id: 'story', label: 'Uplifting Stories' },
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as any)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer shrink-0 ${
              filter === tab.id
                ? 'bg-zinc-900 text-white shadow-xs'
                : 'bg-white text-zinc-600 hover:bg-zinc-100 border border-zinc-200/60'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Posts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredPosts.map((post) => {
          const badge = typeBadge(post.type);
          return (
            <div
              key={post.id}
              className="bg-white rounded-3xl p-6 border border-zinc-200/80 shadow-xs hover:shadow-lg transition-all flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                {/* Author and Type */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-full ${post.avatarBg} text-white flex items-center justify-center font-bold text-xs uppercase shadow-xs`}>
                      {post.author.slice(0, 1)}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-zinc-800">{post.author}</p>
                      <p className="text-[11px] text-zinc-400">{post.timeAgo}</p>
                    </div>
                  </div>
                  <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${badge.bg}`}>
                    {badge.label}
                  </span>
                </div>

                <h4 className="text-base font-bold text-zinc-900 leading-snug">
                  {post.title}
                </h4>

                <p className="text-xs text-zinc-600 leading-relaxed">
                  {post.content}
                </p>
              </div>

              {/* Bottom Meta */}
              <div className="pt-3 border-t border-zinc-100 flex items-center justify-between text-xs text-zinc-500">
                <div className="flex items-center gap-1 text-[11px]">
                  <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                  <span>{post.location}</span>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    onClick={() => onLikePost(post.id)}
                    className="flex items-center gap-1 hover:text-rose-600 transition cursor-pointer"
                  >
                    <Heart className="w-3.5 h-3.5 fill-rose-100 text-rose-500" />
                    <span>{post.likesCount}</span>
                  </button>
                  <div className="flex items-center gap-1 text-zinc-400">
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{post.responsesCount}</span>
                  </div>
                </div>
              </div>

            </div>
          );
        })}
      </div>

      {/* Create Post Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-zinc-100 space-y-4">
            <h3 className="text-lg font-bold text-zinc-900">Share with the Insani Community</h3>
            <p className="text-xs text-zinc-500">
              Offer a talent or item, ask for support, or share a story that reminded you of the beauty of humans.
            </p>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="grid grid-cols-3 gap-2">
                {[
                  { id: 'offer', label: 'Offer Help' },
                  { id: 'request', label: 'Request Aid' },
                  { id: 'story', label: 'Inspiring Story' },
                ].map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setType(t.id as any)}
                    className={`py-2 rounded-xl text-xs font-bold border transition ${
                      type === t.id
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-zinc-50 text-zinc-700 border-zinc-200'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Your Name</label>
                <input
                  type="text"
                  placeholder="e.g. Fatima, Brother Omar, or Anonymous"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Title</label>
                <input
                  type="text"
                  placeholder="Brief summary of your note..."
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Description / Message</label>
                <textarea
                  rows={3}
                  placeholder="Share details kindly..."
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-700 mb-1">Location / Neighborhood</label>
                <input
                  type="text"
                  placeholder="City, District, or Online"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-200 focus:outline-hidden focus:border-emerald-600"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-zinc-600 hover:bg-zinc-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-700 shadow-md shadow-emerald-600/20"
                >
                  Publish to Board
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
};
