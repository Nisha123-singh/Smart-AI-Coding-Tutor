import {
  Code2,
  Languages,
  LayoutDashboard,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { usePortalAuth } from '../context/PortalAuthContext';
import { usePreferences } from '../context/PreferencesContext';
import type { SectionId } from '../types';

interface NavbarProps {
  activeSection: SectionId;
  onNavigate: (section: SectionId) => void;
}

export function Navbar({ activeSection, onNavigate }: NavbarProps) {
  const { adminSession, clearAdminSession } = usePortalAuth();
  const { theme, toggleTheme, uiLang, toggleUiLang, t } = usePreferences();

  const navLinks: Array<{ id: SectionId; label: string }> = [
    { id: 'home', label: t.nav.home },
    { id: 'learn', label: t.nav.learn },
    { id: 'theory', label: t.nav.theory },
    { id: 'tutor', label: t.nav.tutor },
    { id: 'lab', label: t.nav.lab },
    { id: 'practice', label: t.nav.practice },
    { id: 'coding-practice', label: t.nav.codingPractice },
    { id: 'debugger', label: t.nav.debugger },
    { id: 'student', label: t.nav.student },
  ];

  const isLandingPage = activeSection === 'home';

  const adminFirstName =
    adminSession?.user.name?.split(' ')[0] || adminSession?.user.email?.split('@')[0] || '';

  return (
    <header className="lg:sticky lg:top-0 z-30 bg-white/95 backdrop-blur-xl border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        {/* Main Top Row */}
        <div className="min-h-16 py-2 flex flex-wrap items-center justify-between gap-2.5">
          {/* Zone 1: Brand Wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            title={!isLandingPage ? t.nav.backToHome : t.brand}
            className="group inline-flex items-center gap-2 text-base sm:text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-lg px-1 -ml-1 active:scale-[0.98] transition-transform"
          >
            <span className="icon-glow inline-flex items-center justify-center w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-sm group-hover:brightness-110 transition-all shrink-0">
              <Code2 className="w-4 h-4" />
            </span>
            <span>{t.brand}</span>
          </button>

          {/* Zone 2: Main Sections (Hidden on Landing Page, visible inside Learning Dashboard & sections) */}
          {!isLandingPage && (
            <nav
              aria-label="Primary navigation"
              className="hidden xl:flex items-center gap-2.5 text-[13px] font-medium text-slate-600"
            >
            {navLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 px-1 whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 rounded-sm active:scale-[0.97] ${
                    isActive
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="nav-active-bar absolute inset-x-0 -bottom-[19px] h-[3px] rounded-full"
                    />
                  )}
                </button>
              );
            })}
            </nav>
          )}

          {/* Zone 3: Language, Theme, Dashboard & Admin Sign In */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleUiLang}
              aria-label={t.nav.switchLanguageAria}
              title={uiLang === 'en' ? 'Switch to Hindi (हिंदी)' : 'Switch to English'}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              <Languages className="w-3.5 h-3.5 text-sky-600" />
              <span>{uiLang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
              title={theme === 'dark' ? t.nav.switchToLight : t.nav.switchToDark}
              className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-violet-600" />
              )}
              <span className="hidden sm:inline">
                {theme === 'dark' ? t.nav.lightMode : t.nav.darkMode}
              </span>
            </button>

            {!isLandingPage && (
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                title={t.nav.dashboard}
                className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg border active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 ${
                  activeSection === 'dashboard'
                    ? 'futuristic-btn-primary border-transparent'
                    : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{t.nav.dashboard}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onNavigate('admin')}
              aria-label={adminSession ? t.dashboard.openAdminPanel : t.nav.adminSignIn}
              title={
                adminSession
                  ? `${t.admin.signedInAs} ${adminSession.user.email}`
                  : t.nav.adminSignIn
              }
              className={`futuristic-btn-primary inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2 ${
                activeSection === 'admin' ? 'ring-2 ring-cyan-400/70' : ''
              }`}
            >
              <ShieldCheck className="w-4 h-4 icon-glow" />
              <span>
                {adminSession
                  ? `${t.nav.admin}${adminFirstName ? ` (${adminFirstName})` : ''}`
                  : t.nav.adminSignIn}
              </span>
            </button>

            {adminSession && (
              <button
                type="button"
                onClick={clearAdminSession}
                aria-label={t.nav.signOut}
                title={t.nav.signOut}
                className="inline-flex items-center justify-center gap-1 px-2.5 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-50 active:scale-[0.97] transition-all whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
              >
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{t.nav.signOut}</span>
              </button>
            )}
          </div>
        </div>

        {/* Always-Visible Navigation Strip for Narrow/Preview Viewports (< 1280px) when inside Learning Dashboard */}
        {!isLandingPage && (
          <nav
            aria-label="Section navigation"
            className="xl:hidden border-t border-slate-100 py-2 flex items-center gap-4 overflow-x-auto text-sm font-medium text-slate-600"
          >
            {navLinks.map((item) => {
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`relative py-1.5 px-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="nav-active-bar absolute inset-x-0 bottom-0 h-0.5 rounded-full"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        )}
      </div>
    </header>
  );
}
