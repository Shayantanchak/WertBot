import { useState, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bot,
  CandlestickChart,
  LayoutDashboard,
  Scale,
  Search,
  Settings,
  Wallet,
  type LucideIcon,
} from 'lucide-react';

/* Edit this list to match your router. `to` must match your route paths. */
export interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/wallet', label: 'Wallet', icon: Wallet },
  { to: '/trading', label: 'Signals', icon: CandlestickChart },
  { to: '/chat', label: 'Advisor', icon: Bot },
  { to: '/valuation', label: 'Valuation', icon: Scale },
];

const SETTINGS_ITEM: NavItem = { to: '/settings', label: 'Settings', icon: Settings };

const COLLAPSED = 76;
const EXPANDED = 232;

export function GlassBackdrop() {
  return (
    <div className="glass-backdrop" aria-hidden="true">
      <span className="glass-orb glass-orb--a" />
      <span className="glass-orb glass-orb--b" />
      <span className="glass-orb glass-orb--c" />
    </div>
  );
}

/* ---------------- Liquid glass sidebar (desktop) ---------------- */

function SidebarLink({ item, expanded }: { item: NavItem; expanded: boolean }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      className="glass-focus group relative flex h-12 items-center gap-4 rounded-2xl px-[14px] text-white/70 transition-colors hover:text-white"
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <motion.span
              layoutId="sidebar-indicator"
              className="glass-pill absolute inset-0 rounded-2xl"
              transition={{ type: 'spring', stiffness: 380, damping: 32 }}
            />
          )}
          <Icon
            size={22}
            className={`relative z-10 shrink-0 ${isActive ? 'text-white' : ''}`}
            aria-hidden="true"
          />
          <span
            className={`relative z-10 whitespace-nowrap text-sm font-medium transition-opacity duration-200 ${
              expanded ? 'opacity-100' : 'opacity-0'
            } ${isActive ? 'text-white' : ''}`}
          >
            {item.label}
          </span>
          {!expanded && <span className="sr-only">{item.label}</span>}
        </>
      )}
    </NavLink>
  );
}

function Sidebar() {
  const [expanded, setExpanded] = useState(false);
  const reduce = useReducedMotion();

  return (
    <motion.aside
      aria-label="Primary"
      onMouseEnter={() => setExpanded(true)}
      onMouseLeave={() => setExpanded(false)}
      onFocusCapture={() => setExpanded(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setExpanded(false);
      }}
      animate={{ width: expanded ? EXPANDED : COLLAPSED }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
      className="glass-liquid fixed bottom-4 left-4 top-4 z-40 hidden flex-col justify-between overflow-hidden px-[10px] py-5 md:flex"
    >
      <div className="relative z-10 space-y-6">
        <div className="flex h-12 items-center gap-4 px-[10px]">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 via-fuchsia-500 to-cyan-400 text-lg font-extrabold shadow-lg shadow-violet-900/50">
            W
          </div>
          <span
            className={`whitespace-nowrap text-lg font-semibold tracking-tight transition-opacity duration-200 ${
              expanded ? 'opacity-100' : 'opacity-0'
            }`}
          >
            WertBot
          </span>
        </div>
        <nav className="space-y-1.5">
          {NAV_ITEMS.map((item) => (
            <SidebarLink key={item.to} item={item} expanded={expanded} />
          ))}
        </nav>
      </div>
      <div className="relative z-10">
        <SidebarLink item={SETTINGS_ITEM} expanded={expanded} />
      </div>
    </motion.aside>
  );
}

/* ---------------- Bottom glass bar (mobile) ---------------- */

function MobileNav() {
  return (
    <nav
      aria-label="Primary"
      className="glass-liquid fixed inset-x-3 bottom-3 z-40 flex justify-around rounded-[32px] px-2 py-2 md:hidden"
      style={{ borderRadius: 32 }}
    >
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        return (
          <NavLink
            key={item.to}
            to={item.to}
            aria-label={item.label}
            className="glass-focus relative flex h-12 w-12 items-center justify-center rounded-2xl text-white/70"
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="mobile-indicator"
                    className="glass-pill absolute inset-0 rounded-2xl"
                    transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                  />
                )}
                <Icon
                  size={22}
                  className={`relative z-10 ${isActive ? 'text-white' : ''}`}
                  aria-hidden="true"
                />
              </>
            )}
          </NavLink>
        );
      })}
    </nav>
  );
}

/* ---------------- Top bar ---------------- */

function TopBar({
  title,
  actions,
  onOpenSearch,
}: {
  title: string;
  actions?: ReactNode;
  onOpenSearch?: () => void;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 pb-6">
      <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenSearch}
          className="glass-card glass-focus flex items-center gap-2 rounded-full px-4 py-2 text-sm text-white/70 hover:text-white"
          aria-label="Open command palette"
        >
          <Search size={16} aria-hidden="true" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded bg-white/10 px-1.5 text-xs sm:inline">Ctrl K</kbd>
        </button>
        {actions}
      </div>
    </header>
  );
}

/* ---------------- Shell ---------------- */

export interface AppShellProps {
  /** Optional right-side actions in the top bar (theme toggle, avatar, ...). */
  topBarActions?: ReactNode;
  /** Optional callback triggered when clicking the TopBar Search button. */
  onOpenSearch?: () => void;
}

/** Use as a layout route:  <Route element={<AppShell />}> ...child routes... </Route> */
export function AppShell({ topBarActions, onOpenSearch }: AppShellProps) {
  const location = useLocation();
  const current = [...NAV_ITEMS, SETTINGS_ITEM].find((n) => location.pathname.startsWith(n.to));

  return (
    <div className="min-h-screen text-white">
      <GlassBackdrop />
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-slate-900"
      >
        Skip to content
      </a>
      <Sidebar />
      <MobileNav />
      <main id="main" className="px-4 pb-28 pt-6 md:pb-10 md:pl-[116px] md:pr-8">
        <div className="mx-auto max-w-7xl">
          <TopBar title={current?.label ?? 'WertBot'} actions={topBarActions} onOpenSearch={onOpenSearch} />
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

export default AppShell;
