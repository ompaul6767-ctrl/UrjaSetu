import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Outlet, useLocation } from 'react-router-dom';
import api from '../api/axios';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

export default function DashboardLayout() {
  const [gridStatus, setGridStatus] = useState({
    frequencyHz: null,
    lastSync: null,
  });
  const [showGridNotification, setShowGridNotification] = useState(false);
  const location = useLocation();

  useEffect(() => {
    if (location.pathname !== '/dashboard') return undefined;

    let active = true;
    const timeouts = [];
    const schedule = (callback, delay) => {
      timeouts.push(window.setTimeout(callback, delay));
    };

    api
      .get('/health')
      .then(({ data }) => {
        if (
          !active ||
          data?.status !== 'ok' ||
          data?.database !== 'connected'
        ) {
          return;
        }

        setShowGridNotification(true);
        schedule(() => setShowGridNotification(false), 3000);
        schedule(() => setShowGridNotification(true), 4000);
        schedule(() => setShowGridNotification(false), 7000);
        schedule(() => setShowGridNotification(true), 8000);
        schedule(() => setShowGridNotification(false), 11000);
      })
      .catch((error) => {
        if (active) {
          console.warn('Unable to verify grid status for notification.', error);
        }
      });

    return () => {
      active = false;
      timeouts.forEach((timeout) => window.clearTimeout(timeout));
      setShowGridNotification(false);
    };
  }, [location.pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <Navbar />
      <AnimatePresence>
        {showGridNotification && (
          <motion.div
            initial={{ opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            role="status"
            aria-live="polite"
            className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4 sm:top-6"
          >
            <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-slate-800 bg-slate-900/90 px-3.5 py-1.5 text-xs font-medium text-slate-300 shadow-xl backdrop-blur-md">
              <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-400" />
              <span className="truncate">
                Grid Telemetry API Online • DB: connected
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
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
