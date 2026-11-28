import { NavLink } from 'react-router-dom';
import {
  Atom,
  Bookmark,
  BookOpen,
  Calculator,
  Clapperboard,
  Compass,
  Cpu,
  FlaskConical,
  Globe2,
  Landmark,
  PlusCircle,
  TrendingUp,
  X,
} from 'lucide-react';

export const SUBJECT_CATEGORIES = [
  { label: 'All Subjects', value: 'All', icon: Compass },
  { label: 'Computer Science', value: 'Computer Science', icon: Cpu },
  { label: 'Mathematics', value: 'Mathematics', icon: Calculator },
  { label: 'Physics', value: 'Physics', icon: Atom },
  { label: 'Chemistry', value: 'Chemistry', icon: FlaskConical },
  { label: 'Biology', value: 'Biology', icon: BookOpen },
  { label: 'Economics', value: 'Economics', icon: TrendingUp },
  { label: 'History', value: 'History', icon: Landmark },
  { label: 'Languages', value: 'Languages', icon: Globe2 },
];

export default function Sidebar({
  isOpen,
  onClose,
  activeSubject = 'All',
  onSelectSubject,
}) {
  const navItemClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-gradient-to-r from-blue-600/20 to-purple-600/20 text-white ring-1 ring-indigo-500/40'
        : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
    }`;

  const content = (
    <div className="flex h-full flex-col gap-6 overflow-y-auto px-3 py-5">
      <div className="flex items-center justify-between px-2 lg:hidden">
        <span className="text-sm font-bold uppercase tracking-wider text-slate-300">Menu</span>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close sidebar"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="space-y-1">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Platform
        </p>
        <NavLink to="/" end onClick={onClose} className={navItemClass}>
          <Compass className="h-4 w-4 text-blue-400" />
          <span>Explore Lessons</span>
        </NavLink>
        <NavLink to="/clips" onClick={onClose} className={navItemClass}>
          <Clapperboard className="h-4 w-4 text-indigo-400" />
          <span>Clips Feed</span>
        </NavLink>
        <NavLink to="/saved" onClick={onClose} className={navItemClass}>
          <Bookmark className="h-4 w-4 text-purple-400" />
          <span>Saved Videos</span>
        </NavLink>
        <NavLink to="/upload" onClick={onClose} className={navItemClass}>
          <PlusCircle className="h-4 w-4 text-indigo-400" />
          <span>Upload Lesson</span>
        </NavLink>
      </nav>

      {/* Subject Filter */}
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
                  ? 'bg-indigo-500/15 text-indigo-200 ring-1 ring-indigo-500/35'
                  : 'text-slate-400 hover:bg-slate-900 hover:text-slate-100'
              }`}
            >
              <Icon className={`h-4 w-4 ${isSelected ? 'text-blue-400' : 'text-slate-500'}`} />
              <span className="truncate">{label}</span>
            </button>
          );
        })}
      </div>

      {/* Info Banner */}
      <div className="mt-auto rounded-2xl border border-indigo-500/20 bg-gradient-to-br from-blue-950/50 via-slate-900 to-purple-950/50 p-4">
        <p className="text-xs font-semibold text-indigo-200">Share Knowledge</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-400">
          Publish short, focused study clips and help peers master tough concepts faster.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sticky Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-800/80 bg-slate-950/60 lg:block">
        <div className="sticky top-16 h-[calc(100vh-4rem)]">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-800 bg-slate-950 shadow-2xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
