import { NavLink } from 'react-router-dom';
import {
  Atom,
  Bookmark,
  BookOpen,
  Brain,
  Calculator,
  Clapperboard,
  Compass,
  Cpu,
  Crown,
  Flame,
  Gamepad2,
  PlusCircle,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const SUBJECT_CATEGORIES = [
  { label: 'All Subjects', value: 'All', icon: Compass },
  { label: 'Chess & Logic', value: 'Chess & Logic', icon: Crown },
  { label: 'Computer Science', value: 'Computer Science', icon: Cpu },
  { label: 'Mathematics', value: 'Mathematics', icon: Calculator },
  { label: 'Physics', value: 'Physics', icon: Atom },
  { label: 'Biology', value: 'Biology', icon: BookOpen },
];

export default function Sidebar({
  isOpen,
  onClose,
  activeSubject = 'All',
  onSelectSubject,
}) {
  const { user, isAuthenticated } = useAuth();

  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition duration-200 ${
      isActive
        ? 'anim-neon-border bg-gradient-to-r from-cyan-600/20 via-indigo-600/20 to-purple-600/20 text-white border border-cyan-500/40 shadow-lg shadow-cyan-500/10'
        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100 hover:translate-x-0.5'
    }`;

  const content = (
    <div className="flex h-full flex-col gap-5 overflow-y-auto px-3 py-5">
      <div className="flex items-center justify-between px-2 lg:hidden">
        <span className="text-sm font-bold uppercase tracking-wider text-slate-300">playfulEdu</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="space-y-1">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Explore
        </p>
        <NavLink to="/" end onClick={onClose} className={navItemClass}>
          <Compass className="h-4 w-4 text-cyan-400" />
          <span>Video Lessons</span>
        </NavLink>
        <NavLink to="/clips" onClick={onClose} className={navItemClass}>
          <Clapperboard className="h-4 w-4 text-indigo-400" />
          <span>Study Clips</span>
        </NavLink>
        <NavLink to="/games" onClick={onClose} className={navItemClass}>
          <Gamepad2 className="h-4 w-4 text-amber-400 anim-wiggle" />
          <span>Chess & Games</span>
          <span className="ml-auto rounded-md bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
            6
          </span>
        </NavLink>
        <NavLink to="/quizzes" onClick={onClose} className={navItemClass}>
          <Brain className="h-4 w-4 text-emerald-400" />
          <span>Interactive Quizzes</span>
        </NavLink>
        <NavLink to="/leaderboard" onClick={onClose} className={navItemClass}>
          <Trophy className="h-4 w-4 text-yellow-400" />
          <span>Leaderboard</span>
        </NavLink>
        <NavLink to="/saved" onClick={onClose} className={navItemClass}>
          <Bookmark className="h-4 w-4 text-purple-400" />
          <span>Saved Library</span>
        </NavLink>
        <NavLink to="/upload" onClick={onClose} className={navItemClass}>
          <PlusCircle className="h-4 w-4 text-pink-400" />
          <span>Upload Lesson</span>
        </NavLink>
        {isAuthenticated && (
          <NavLink to="/profile" onClick={onClose} className={navItemClass}>
            <User className="h-4 w-4 text-sky-400" />
            <span>My Profile</span>
          </NavLink>
        )}
      </nav>

      <div className="space-y-1">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Subjects
        </p>
        {SUBJECT_CATEGORIES.map(({ label, value, icon: Icon }) => {
          const isSelected = activeSubject.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={value}
              type="button"
              onClick={() => {
                if (onSelectSubject) onSelectSubject(value);
                onClose?.();
              }}
              className={`flex w-full items-center gap-3 rounded-xl px-3.5 py-2 text-left text-sm font-medium transition cursor-pointer ${
                isSelected
                  ? 'bg-indigo-500/15 text-cyan-200 ring-1 ring-cyan-500/35'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <Icon className={`h-4 w-4 ${isSelected ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-auto anim-neon-border rounded-2xl border border-indigo-500/25 bg-gradient-to-br from-cyan-950/40 via-slate-900 to-purple-950/40 p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-bold text-cyan-200">
            {isAuthenticated ? `Level ${user?.level ?? 1} Scholar` : 'Play & Earn XP'}
          </p>
          <Flame className="h-4 w-4 text-amber-400 anim-heartbeat" />
        </div>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          {isAuthenticated
            ? `${user?.xp ?? 0} XP • Chess ELO ${user?.chessRating ?? 1200}`
            : 'Watch lessons, win Chess matches, and climb the playfulEdu ranks.'}
        </p>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-slate-950/60 lg:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{content}</div>
      </aside>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="anim-slide-right relative z-10 w-72 max-w-[85vw] border-r border-slate-800 bg-slate-950 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
