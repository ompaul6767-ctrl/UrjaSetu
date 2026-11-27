import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  Settings,
  Sparkles,
} from 'lucide-react';

const NAV_ITEMS = [
  {
    to: '/dashboard',
    route: '/dashboard',
    label: 'Control Room',
    mobileLabel: 'Control Room',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/workspace#fleet-grid-balance',
    route: '/workspace',
    label: 'Fleet and Grid Balance',
    mobileLabel: 'Fleet & Grid',
    icon: Sparkles,
  },
  {
    to: '/settings',
    route: '/settings',
    label: 'Settings',
    mobileLabel: 'Settings',
    icon: Settings,
  },
];

function isItemActive(item, pathname, sectionInView) {
  const routeActive = pathname === item.route;
  return (
    routeActive &&
    (item.route !== '/workspace' || sectionInView !== false)
  );
}

function scrollToFleetSection() {
  document.getElementById('fleet-grid-balance')?.scrollIntoView({
    behavior: 'smooth',
    block: 'start',
  });
}

function NavigationLink({
  item,
  collapsed = false,
  sectionInView,
  pathname,
}) {
  const { to, route, label, icon: Icon, end } = item;
  const active = isItemActive(item, pathname, sectionInView);

  return (
    <NavLink
      to={to}
      end={end}
      title={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={route === '/workspace' && pathname === route ? scrollToFleetSection : undefined}
      className={`group relative flex min-h-11 select-none items-center rounded-xl px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
        collapsed ? 'justify-center' : 'gap-3'
      } ${
        active
          ? 'bg-gradient-to-r from-emerald-500/20 to-transparent text-emerald-300 shadow-[0_0_20px_rgba(16,185,129,0.08)] before:absolute before:bottom-2 before:left-0 before:top-2 before:w-[3px] before:rounded-full before:bg-emerald-400 before:shadow-[0_0_10px_rgba(52,211,153,0.8)]'
          : 'text-slate-400 hover:bg-white/5 hover:text-slate-100'
      }`}
    >
      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
      {!collapsed && <span className="truncate">{label}</span>}
      {collapsed && (
        <span
          role="tooltip"
          className="pointer-events-none absolute left-full z-50 ml-3 hidden whitespace-nowrap rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-xs text-white shadow-xl group-hover:block group-focus-visible:block"
        >
          {label}
        </span>
      )}
    </NavLink>
  );
}

export default function Sidebar({ gridStatus }) {
  const [collapsed, setCollapsed] = useState(false);
  const [sectionInView, setSectionInView] = useState(null);
  const location = useLocation();

  useEffect(() => {
    setSectionInView(null);
    const section = document.getElementById('fleet-grid-balance');
    if (!section) return undefined;

    const observer = new IntersectionObserver(
      ([entry]) => setSectionInView(entry.isIntersecting),
      { rootMargin: '-80px 0px -60% 0px', threshold: 0 }
    );
    observer.observe(section);
    return () => observer.disconnect();
  }, [location.pathname]);

  useEffect(() => {
    if (location.pathname !== '/workspace' || !location.hash) return undefined;
    const frame = window.requestAnimationFrame(scrollToFleetSection);
    return () => window.cancelAnimationFrame(frame);
  }, [location.hash, location.pathname]);

  const syncTime = gridStatus?.lastSync
    ? new Intl.DateTimeFormat(undefined, {
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(gridStatus.lastSync))
    : 'Awaiting data';

  return (
    <>
      <aside
        className={`sticky top-16 hidden h-[calc(100vh-4rem)] shrink-0 flex-col overflow-y-auto border-r border-white/10 bg-white/[0.03] backdrop-blur-xl transition-[width] duration-200 lg:flex [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div
          className={`flex h-16 shrink-0 items-center border-b border-white/10 ${
            collapsed ? 'justify-center px-2' : 'justify-between px-4'
          }`}
        >
          {!collapsed && (
            <span className="text-sm font-semibold tracking-wide text-white">
              UrjaSetu
            </span>
          )}
          <button
            type="button"
            onClick={() => setCollapsed((current) => !current)}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 transition hover:bg-white/5 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav
          className={`flex-1 space-y-1.5 py-4 ${collapsed ? 'px-2' : 'px-3'}`}
          aria-label="Dashboard navigation"
        >
          {NAV_ITEMS.map((item) => (
            <NavigationLink
              key={item.route}
              item={item}
              collapsed={collapsed}
              pathname={location.pathname}
              sectionInView={sectionInView}
            />
          ))}
        </nav>

        <div
          className={`shrink-0 border-t border-white/10 ${
            collapsed ? 'p-2' : 'p-3'
          }`}
        >
          <div
            className={`rounded-xl border border-white/10 bg-white/[0.04] ${
              collapsed ? 'flex justify-center p-3' : 'p-3'
            }`}
          >
            <span
              className="relative flex h-2.5 w-2.5 shrink-0"
              aria-label="Grid online"
            >
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
              <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-400" />
            </span>
            {!collapsed && (
              <div className="mt-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                  System status
                </p>
                <p className="text-xs font-semibold text-white">Grid online</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {gridStatus?.frequencyHz ?? '--'} Hz
                  <span className="mx-1.5 text-slate-600">·</span>
                  Sync {syncTime}
                </p>
              </div>
            )}
          </div>
          {!collapsed && (
            <p className="mt-3 text-center text-[10px] font-medium tracking-wide text-slate-500">
              RS-02 - TechForce
            </p>
          )}
        </div>
      </aside>

      <nav
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-3 border-t border-white/10 bg-slate-950/85 px-2 pt-2 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,0.25)] backdrop-blur-xl lg:hidden"
        aria-label="Dashboard navigation"
      >
        {NAV_ITEMS.map((item) => {
          const { icon: Icon, mobileLabel } = item;
          const active = isItemActive(
            item,
            location.pathname,
            sectionInView
          );
          return (
            <NavLink
              key={item.route}
              to={item.to}
              end={item.end}
              aria-current={active ? 'page' : undefined}
              onClick={
                item.route === '/workspace' &&
                location.pathname === item.route
                  ? scrollToFleetSection
                  : undefined
              }
              className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
                active ? 'text-emerald-300' : 'text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-full truncate">{mobileLabel}</span>
            </NavLink>
          );
        })}
      </nav>
    </>
  );
}
