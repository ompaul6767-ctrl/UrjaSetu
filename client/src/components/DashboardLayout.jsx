import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar
        showSidebarToggle
        onToggleSidebar={() => setSidebarOpen((prev) => !prev)}
      />
      <div className="flex flex-1">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className="flex flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-8">
          <div className="mx-auto w-full max-w-6xl flex-1">
            <Outlet />
          </div>
          <footer className="mx-auto mt-10 flex w-full max-w-6xl flex-col items-start justify-between gap-2 border-t border-slate-800/80 pt-5 text-xs text-slate-500 sm:flex-row sm:items-center">
            <span>
              UrjaSetu Renewable Grid Operations • Nominal Frequency 50.00 Hz
            </span>
            <span>© {new Date().getFullYear()} UrjaSetu Energy Systems</span>
          </footer>
        </main>
      </div>
    </div>
  );
}
