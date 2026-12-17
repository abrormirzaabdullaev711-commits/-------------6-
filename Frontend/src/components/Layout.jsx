import { useState } from 'react';
import { Outlet, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const activeSubject = searchParams.get('subject') || 'All';
  const searchQuery = searchParams.get('search') || '';

  const handleSelectSubject = (subject) => {
    const next = new URLSearchParams(searchParams);
    if (!subject || subject === 'All') {
      next.delete('subject');
    } else {
      next.set('subject', subject);
    }
    next.delete('page');
    const queryString = next.toString();
    navigate(queryString ? `/?${queryString}` : '/');
  };

  const handleSearchSubmit = (query) => {
    const next = new URLSearchParams(searchParams);
    if (query && query.trim()) {
      next.set('search', query.trim());
    } else {
      next.delete('search');
    }
    next.delete('page');
    const queryString = next.toString();
    navigate(queryString ? `/?${queryString}` : '/');
  };

  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100">
      {/* Ambient Animated Background Orbs */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="anim-float absolute -left-24 top-24 h-72 w-72 rounded-full bg-cyan-600/10 blur-3xl" />
        <div className="anim-float-reverse absolute -right-24 top-1/3 h-80 w-80 rounded-full bg-purple-600/10 blur-3xl" />
        <div className="anim-float absolute bottom-0 left-1/3 h-72 w-72 rounded-full bg-indigo-600/10 blur-3xl" />
      </div>

      <Navbar
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      <div className="relative mx-auto flex max-w-7xl">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeSubject={activeSubject}
          onSelectSubject={handleSelectSubject}
        />

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
