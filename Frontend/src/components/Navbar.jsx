import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bookmark, GraduationCap, LogIn, LogOut, Menu, PlusCircle, Sparkles } from 'lucide-react';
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
        {/* Left: Hamburger + Brand */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            aria-label="Toggle navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-300 transition hover:border-slate-700 hover:text-white lg:hidden cursor-pointer"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/25 transition group-hover:scale-105">
              <GraduationCap className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="flex items-center gap-1 text-lg font-extrabold tracking-tight text-white">
                Edu<span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">Clip</span>
              </span>
              <span className="hidden text-[10px] font-medium uppercase tracking-widest text-slate-400 sm:block">
                Micro-Learning
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Search bar (desktop) */}
        <div className="hidden max-w-md flex-1 md:block">
          <SearchBar
            value={localSearch}
            onChange={setLocalSearch}
            onSubmit={handleSubmit}
            onClear={handleClear}
          />
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/upload"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-purple-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 transition hover:from-blue-500 hover:to-purple-500 sm:text-sm"
          >
            <PlusCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Upload Clip</span>
            <span className="sm:hidden">Upload</span>
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/saved"
                className="hidden items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white sm:inline-flex"
              >
                <Bookmark className="h-4 w-4 text-purple-400" />
                <span>Saved</span>
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/80 py-1.5 pl-2.5 pr-1.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500/25 to-purple-500/25 text-xs font-bold uppercase text-indigo-300 ring-1 ring-indigo-500/40">
                  {user?.username?.slice(0, 2) || 'EC'}
                </div>
                <div className="hidden flex-col text-left lg:flex">
                  <span className="max-w-[110px] truncate text-xs font-semibold text-slate-100">
                    {user?.username}
                  </span>
                  <span className="text-[10px] capitalize text-slate-400">{user?.role || 'student'}</span>
                </div>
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
                <LogIn className="h-4 w-4 text-blue-400" />
                <span>Sign In</span>
              </Link>
              <Link
                to="/register"
                className="hidden items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-indigo-500/10 px-3 py-2 text-sm font-semibold text-indigo-300 transition hover:bg-indigo-500/20 sm:inline-flex"
              >
                <Sparkles className="h-4 w-4" />
                <span>Join Free</span>
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Search Bar */}
      <div className="border-t border-slate-800/60 px-4 py-2.5 md:hidden">
        <SearchBar
          value={localSearch}
          onChange={setLocalSearch}
          onSubmit={handleSubmit}
          onClear={handleClear}
        />
      </div>
    </header>
  );
}
