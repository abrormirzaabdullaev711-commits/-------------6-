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
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
        searchQuery={searchQuery}
        onSearchSubmit={handleSearchSubmit}
      />

      <div className="mx-auto flex max-w-7xl">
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
