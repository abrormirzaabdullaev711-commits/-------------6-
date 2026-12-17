import { useState } from 'react';
import { Award, Check, Crown, Flame, Save, Sparkles, Zap } from 'lucide-react';
import { extractErrorMessage } from '../api/client';
import { usersApi } from '../api/playfuleduApi';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');

  if (!user) return null;

  const xp = user.xp || 0;
  const level = user.level || Math.floor(xp / 100) + 1;
  const levelProgress = xp % 100;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    try {
      const res = await usersApi.update(user._id, {
        name: name.trim(),
        bio: bio.trim(),
      });
      if (res.user) updateUser(res.user);
      setNotice('Profile updated!');
    } catch (err) {
      setNotice(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="anim-board-reveal rounded-3xl border border-indigo-500/30 bg-gradient-to-br from-slate-900 via-indigo-950/40 to-purple-950/30 p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="anim-pulse-glow flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-500 to-purple-600 text-2xl font-black uppercase text-white shadow-xl">
              {user.username?.slice(0, 2)}
            </div>
            <div>
              <h1 className="text-2xl font-black text-white">{user.name}</h1>
              <p className="text-sm text-cyan-300">
                @{user.username} • <span className="capitalize">{user.role}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500/15 px-3.5 py-2 text-xs font-bold text-amber-300">
              <Crown className="h-4 w-4 anim-crown" />
              Chess ELO: {user.chessRating ?? 1200}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-rose-500/15 px-3.5 py-2 text-xs font-bold text-rose-300">
              <Flame className="h-4 w-4 anim-heartbeat" />
              {user.streak ?? 1} Day Streak
            </span>
          </div>
        </div>

        {/* XP Bar */}
        <div className="mt-6 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="flex items-center gap-1.5 text-cyan-200">
              <Zap className="h-4 w-4 text-amber-400" />
              Level {level} • {xp} Total XP
            </span>
            <span className="text-slate-400">{levelProgress}/100 XP to next level</span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-950 p-0.5 ring-1 ring-slate-800">
            <div
              className="anim-xp-fill h-full rounded-full bg-gradient-to-r from-cyan-500 via-indigo-500 to-fuchsia-500"
              style={{ width: `${Math.max(6, levelProgress)}%` }}
            />
          </div>
        </div>

        {/* Chess W/L/D */}
        <div className="mt-6 grid grid-cols-3 gap-3 text-center">
          <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-3">
            <p className="text-[11px] font-semibold text-emerald-300">Chess Wins</p>
            <p className="text-xl font-black text-white">{user.chessStats?.wins ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-slate-700 bg-slate-950/60 p-3">
            <p className="text-[11px] font-semibold text-slate-400">Draws</p>
            <p className="text-xl font-black text-white">{user.chessStats?.draws ?? 0}</p>
          </div>
          <div className="rounded-2xl border border-rose-500/25 bg-rose-500/10 p-3">
            <p className="text-[11px] font-semibold text-rose-300">Losses</p>
            <p className="text-xl font-black text-white">{user.chessStats?.losses ?? 0}</p>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/75 p-6">
        <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
          <Award className="h-5 w-5 text-amber-400" />
          Earned Badges
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {(user.badges?.length ? user.badges : ['Playful Pioneer']).map((badge, i) => (
            <span
              key={badge}
              style={{ animationDelay: `${i * 80}ms` }}
              className="anim-pop-in inline-flex items-center gap-1.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-200"
            >
              <Sparkles className="h-3.5 w-3.5 anim-twinkle" />
              {badge}
            </span>
          ))}
        </div>
      </div>

      {/* Edit Profile */}
      <form
        onSubmit={handleSave}
        className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/75 p-6"
      >
        <h2 className="text-base font-bold text-white">Edit Profile</h2>
        {notice && (
          <div className="flex items-center gap-2 rounded-xl border border-cyan-500/35 bg-cyan-500/15 px-3 py-2 text-xs font-bold text-cyan-200">
            <Check className="h-4 w-4" />
            {notice}
          </div>
        )}
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Display Name</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-300">Bio</label>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-slate-800 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-cyan-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-indigo-600 px-5 py-2.5 text-xs font-bold text-white cursor-pointer"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </form>
    </div>
  );
}
