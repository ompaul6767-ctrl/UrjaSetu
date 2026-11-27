import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function DashboardLayout() {
  const [gridStatus, setGridStatus] = useState({
    frequencyHz: null,
    lastSync: null,
  });

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar />
      <div className="flex flex-1 items-start">
        <Sidebar gridStatus={gridStatus} />
        <main className="min-w-0 flex-1 px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:pb-8">
          <div className="mx-auto w-full max-w-[1600px]">
            <Outlet context={{ setGridStatus }} />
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
