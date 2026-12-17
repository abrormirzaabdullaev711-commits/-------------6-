import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bookmark,
  Crown,
  Gamepad2,
  GraduationCap,
  LogIn,
  LogOut,
  Menu,
  PlusCircle,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import SearchBar from './SearchBar';

export default function Navbar({ onToggleSidebar, searchQuery, onSearchSubmit }) {
  const { user, isAuthenticated, logout } = useAuth();
  const [localSearch, setLocalSearch] = useState(searchQuery || '');

  useEffect(() => {
    setLocalSearch(searchQuery || '');
  }, [searchQuery]);

  const handleSubmit = (val) => {
    if (onSearchSubmit) onSearchSubmit(val);
  };

  const handleClear = () => {
    if (onSearchSubmit) onSearchSubmit('');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-cyan-500/50 hover:text-white lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="group flex items-center gap-2.5">
            <div className="anim-pulse-glow anim-wiggle flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-500 via-indigo-500 to-fuchsia-600 shadow-lg shadow-indigo-500/30 transition group-hover:scale-105">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="flex items-center gap-1 text-lg font-black tracking-tight text-white">
                playful
                <span className="anim-gradient bg-gradient-to-r from-cyan-400 via-indigo-400 to-fuchsia-400 bg-clip-text text-transparent">
                  Edu
                </span>
              </span>
              <span className="hidden text-[10px] font-semibold uppercase tracking-widest text-cyan-300/75 sm:block">
                Learn • Chess • Play
              </span>
            </div>
          </Link>
        </div>

        <div className="hidden max-w-md flex-1 md:block">
          <SearchBar
            value={localSearch}
            onChange={setLocalSearch}
            onSubmit={handleSubmit}
            onClear={handleClear}
            placeholder="Search lessons, chess, math, physics..."
          />
        </div>

        <div className="flex items-center gap-2 sm:gap-2.5">
          <Link
            to="/games"
            className="anim-shimmer-wrap inline-flex items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-500/15 px-3 py-2 text-xs font-bold text-amber-200 transition hover:bg-amber-500/25 sm:text-sm"
          >
            <Gamepad2 className="h-4 w-4 text-amber-300 anim-wiggle" />
            <span className="hidden sm:inline">Chess & Games</span>
          </Link>

          <Link
            to="/upload"
            className="anim-gradient inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-600 via-indigo-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:brightness-110 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Upload</span>
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/saved"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-cyan-500/50 hover:text-white xl:inline-flex"
              >
                <Bookmark className="h-4 w-4 text-purple-400" />
                <span>Saved</span>
              </Link>

              <Link
                to="/profile"
                className="hidden items-center gap-1.5 rounded-xl border border-indigo-500/35 bg-indigo-500/10 px-2.5 py-1.5 text-xs font-bold text-indigo-200 transition hover:bg-indigo-500/20 sm:inline-flex"
                title="Your XP & Chess Rating"
              >
                <Zap className="h-3.5 w-3.5 text-amber-400 anim-heartbeat" />
                <span>{user?.xp ?? 0} XP</span>
                <span className="text-slate-500">•</span>
                <Crown className="h-3.5 w-3.5 text-cyan-300" />
                <span>{user?.chessRating ?? 1200}</span>
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 py-1.5 pl-2.5 pr-1.5">
                <Link
                  to="/profile"
                  className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-500/30 to-purple-500/30 text-xs font-bold uppercase text-cyan-200 ring-1 ring-cyan-500/40"
                >
                  {user?.username?.slice(0, 2) || 'PE'}
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  title="Log out"
                  aria-label="Log out"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-slate-700 hover:text-white sm:text-sm"
              >
                <LogIn className="h-4 w-4 text-cyan-400" />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                className="hidden items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-sm font-semibold text-indigo-300 transition hover:bg-indigo-500/20 sm:inline-flex"
              >
                <Sparkles className="h-4 w-4 anim-twinkle" />
                <span>Join Free</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-800/60 px-4 py-2.5 md:hidden">
        <SearchBar
          value={localSearch}
          onChange={setLocalSearch}
          onSubmit={handleSubmit}
          onClear={handleClear}
          placeholder="Search lessons, chess, math..."
        />
      </div>
    </header>
  );
}
