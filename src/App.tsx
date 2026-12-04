import { Component, type ReactNode, useState, useEffect } from 'react';
import { BookOpen, CheckCircle, Clock, Globe, Lock, LogOut, Menu, Palette, ShieldCheck, User as UserIcon, X } from 'lucide-react';
import { AuthModal, type UserRole } from './components/AuthModal';
import { CaseOverviewScreen } from './components/CaseOverviewScreen';
import { FooterDisclaimer, ShadowShieldLogo } from './components/DesignPrimitives';
import { DocumentVerificationView } from './components/DocumentVerificationView';
import { HistoryScreen } from './components/HistoryScreen';
import { IntakeScreen } from './components/IntakeScreen';
import { InvestigationScreen } from './components/InvestigationScreen';
import { PatternLibraryPanel } from './components/PatternLibraryPanel';
import { RiskReportScreen } from './components/RiskReportScreen';
import { SafePathFlow } from './components/SafePathFlow';
import { SafetySupportCard } from './components/SafetySupportCard';
import { StudentHubScreen } from './components/StudentHubScreen';
import { Workflow3DShowcase } from './components/Workflow3DShowcase';
import { DEMO_EXAMPLES } from './patterns';
import type { SavedRoadmapItem } from './services/historyDb';
import { CaseProvider, useCaseStore } from './store/caseStore';
import type { SafePathLanguage, StepVerificationRecord } from './types/safePath';

type ActiveTab = 'home' | 'check' | 'safe_path' | 'student_hub' | 'library' | 'history';
type HomeUiLang = 'en' | 'ur';
type ThemeColor = 'indigo' | 'emerald' | 'coral' | 'violet';

const COUNTRIES = [
  { name: 'Pakistan', flag: '🇵🇰' },
  { name: 'United Kingdom', flag: '🇬🇧' },
  { name: 'United States', flag: '🇺🇸' },
  { name: 'Germany', flag: '🇩🇪' },
  { name: 'Canada', flag: '🇨🇦' },
  { name: 'Australia', flag: '🇦🇺' },
  { name: 'United Arab Emirates', flag: '🇦🇪' },
];

const THEMES: Array<{ id: ThemeColor; name: string; colorClass: string }> = [
  { id: 'indigo', name: 'Royal Indigo', colorClass: 'bg-indigo-600' },
  { id: 'emerald', name: 'Emerald Mint', colorClass: 'bg-emerald-600' },
  { id: 'coral', name: 'Sunset Coral', colorClass: 'bg-orange-500' },
  { id: 'violet', name: 'Violet Berry', colorClass: 'bg-purple-600' },
];

function ShadowShieldShell() {
  const {
    activeCase,
    applyDemoExample,
    openSavedCase,
    startInvestigation,
    generateReport,
    goBackToOverview,
    goBackToInvestigation,
    resetCase,
  } = useCaseStore();

  const [tab, setTab] = useState<ActiveTab>('home');
  const [uiLang, setUiLang] = useState<HomeUiLang>('en');
  const [selectedCountry, setSelectedCountry] = useState<string>(() => {
    return localStorage.getItem('shadowshield_country') || 'Pakistan';
  });
  const [currentTheme, setCurrentTheme] = useState<ThemeColor>(() => {
    return (localStorage.getItem('shadowshield_theme') as ThemeColor) || 'indigo';
  });
  const [userProfile, setUserProfile] = useState<{ name: string; email: string; role: UserRole } | null>(() => {
    const saved = localStorage.getItem('shadowshield_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [authNoticeMessage, setAuthNoticeMessage] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState<boolean>(false);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState<boolean>(false);
  const [themeDropdownOpen, setThemeDropdownOpen] = useState<boolean>(false);
  const [reopenedRoadmap, setReopenedRoadmap] = useState<{
    roadmap: SavedRoadmapItem;
    checks: StepVerificationRecord[];
  } | null>(null);

  useEffect(() => {
    localStorage.setItem('shadowshield_country', selectedCountry);
  }, [selectedCountry]);

  useEffect(() => {
    localStorage.setItem('shadowshield_theme', currentTheme);
    document.body.className = `theme-${currentTheme}`;
  }, [currentTheme]);

  const requireAuthForTab = (targetTab: ActiveTab) => {
    if (targetTab === 'home' || targetTab === 'library') {
      setTab(targetTab);
      return;
    }
    if (!userProfile) {
      setAuthNoticeMessage('Sign in or create a free account to unlock AI Document Verification, Safe Roadmaps & Scholarships.');
      setAuthModalOpen(true);
      return;
    }
    setTab(targetTab);
  };

  const handleStartOver = () => {
    if (!userProfile) {
      setAuthNoticeMessage('Sign in to continue verifying documents.');
      setAuthModalOpen(true);
      return;
    }
    resetCase();
    setReopenedRoadmap(null);
    setTab('check');
    setMenuOpen(false);
  };

  const handleGoHome = () => {
    resetCase();
    setReopenedRoadmap(null);
    setTab('home');
    setMenuOpen(false);
  };

  const handlePickDemo = (exampleIndex: number) => {
    if (!userProfile) {
      setAuthNoticeMessage('Sign in to test document and message verification.');
      setAuthModalOpen(true);
      return;
    }
    const example = DEMO_EXAMPLES[exampleIndex];
    if (!example) return;
    setReopenedRoadmap(null);
    applyDemoExample(example.text, example.categoryHint);
    setTab('check');
  };

  const safePathInitialLang: SafePathLanguage = uiLang === 'ur' ? 'ur' : 'en';

  return (
    <div className="min-h-screen text-[var(--ink)]">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-[var(--line)] bg-[var(--paper)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1120px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={handleGoHome}
            className="rounded-xl p-1 text-start"
          >
            <ShadowShieldLogo />
          </button>

          {/* Primary Tabs (Strict Auth Gating with Lock Icons) */}
          <nav aria-label="Main Navigation" className="hidden md:flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--surface)] p-1">
            <button
              type="button"
              onClick={() => requireAuthForTab('home')}
              className={`rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
                tab === 'home' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => requireAuthForTab('check')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
                tab === 'check' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span>Verify Document</span>
              {!userProfile && <Lock className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={2} />}
            </button>
            <button
              type="button"
              onClick={() => requireAuthForTab('safe_path')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
                tab === 'safe_path' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span>Safe Opportunities</span>
              {!userProfile && <Lock className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={2} />}
            </button>
            <button
              type="button"
              onClick={() => requireAuthForTab('student_hub')}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[14px] font-bold transition-all ${
                tab === 'student_hub' ? 'bg-[var(--ink)] text-[var(--paper)] shadow-xs' : 'text-[var(--muted)] hover:text-[var(--ink)]'
              }`}
            >
              <span>Student & Scholarships</span>
              {!userProfile && <Lock className="h-3.5 w-3.5 text-[var(--muted)]" strokeWidth={2} />}
            </button>
          </nav>

          <div className="flex items-center gap-2.5">
            {/* Theme Color Switcher Pill */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setThemeDropdownOpen((prev) => !prev)}
                title="Color Swipe / Theme Switcher"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Palette className="h-5 w-5" strokeWidth={1.75} />
              </button>

              {themeDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setThemeDropdownOpen(false)} aria-hidden="true" />
                  <div className="ss-card absolute right-0 top-full z-50 mt-2 w-48 p-2.5 space-y-1.5 bg-white shadow-xl rounded-2xl">
                    <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Accent Palette
                    </div>
                    {THEMES.map((th) => (
                      <button
                        key={th.id}
                        type="button"
                        onClick={() => {
                          setCurrentTheme(th.id);
                          setThemeDropdownOpen(false);
                        }}
                        className={`flex min-h-[38px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-[14px] font-medium transition-colors ${
                          currentTheme === th.id ? 'bg-[var(--highlight)] font-bold text-[var(--ink)]' : 'hover:bg-[var(--surface)] text-[var(--ink)]'
                        }`}
                      >
                        <span className={`h-3.5 w-3.5 rounded-full ${th.colorClass}`} />
                        <span>{th.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Country Selector Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCountryDropdownOpen((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[14px] border border-[var(--line)] bg-[var(--surface)] px-3 text-[14px] font-bold text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <Globe className="h-4 w-4 text-[var(--muted)]" strokeWidth={2} />
                <span>{COUNTRIES.find((c) => c.name === selectedCountry)?.flag || '🇵🇰'} {selectedCountry}</span>
              </button>

              {countryDropdownOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setCountryDropdownOpen(false)} aria-hidden="true" />
                  <div className="ss-card absolute right-0 top-full z-50 mt-2 w-52 p-2 space-y-1 bg-white shadow-lg rounded-2xl">
                    <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                      Target Location
                    </div>
                    {COUNTRIES.map((c) => (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setSelectedCountry(c.name);
                          setCountryDropdownOpen(false);
                        }}
                        className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[14px] font-medium transition-colors ${
                          selectedCountry === c.name ? 'bg-[var(--highlight)] font-bold text-[var(--ink)]' : 'hover:bg-[var(--surface)] text-[var(--ink)]'
                        }`}
                      >
                        <span>{c.flag}</span>
                        <span>{c.name}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Language Switch */}
            <div
              role="group"
              aria-label="Language"
              className="inline-flex items-center rounded-[14px] border border-[var(--line)] bg-[var(--surface)] p-1"
            >
              <button
                type="button"
                onClick={() => setUiLang('en')}
                aria-pressed={uiLang === 'en'}
                className={`min-h-[40px] rounded-[10px] px-3 text-[14px] font-bold transition-colors ${
                  uiLang === 'en'
                    ? 'bg-[var(--highlight)] text-[var(--ink)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setUiLang('ur')}
                aria-pressed={uiLang === 'ur'}
                className={`min-h-[40px] rounded-[10px] px-3 text-[14px] font-bold transition-colors ${
                  uiLang === 'ur'
                    ? 'bg-[var(--highlight)] text-[var(--ink)]'
                    : 'text-[var(--muted)] hover:text-[var(--ink)]'
                }`}
              >
                اردو
              </button>
            </div>

            {/* Auth / Profile Menu */}
            {userProfile ? (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setProfileDropdownOpen((prev) => !prev)}
                  className="flex min-h-[44px] items-center gap-2 rounded-[14px] border border-[var(--ink)] bg-[var(--ink)] px-3.5 text-[14px] font-bold text-[var(--paper)] shadow-xs"
                >
                  <UserIcon className="h-4 w-4" strokeWidth={2} />
                  <span className="hidden sm:inline">{userProfile.name.split(' ')[0]}</span>
                </button>

                {profileDropdownOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setProfileDropdownOpen(false)} aria-hidden="true" />
                    <div className="ss-card absolute right-0 top-full z-50 mt-2 w-64 p-3 space-y-2 bg-white shadow-xl rounded-2xl">
                      <div className="border-b border-[var(--line)] pb-2.5">
                        <p className="text-[15px] font-extrabold text-[var(--ink)]">{userProfile.name}</p>
                        <p className="text-[12px] text-[var(--muted)] truncate">{userProfile.email}</p>
                        <span className="mt-1.5 inline-block rounded-full bg-[#E6F5EE] px-2.5 py-0.5 text-[11px] font-bold text-[#145338]">
                          {userProfile.role}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <button
                          type="button"
                          onClick={() => {
                            requireAuthForTab('history');
                            setProfileDropdownOpen(false);
                          }}
                          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                        >
                          <Clock className="h-4 w-4" strokeWidth={1.75} />
                          <span>My Saved Roadmaps</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setTab('library');
                            setProfileDropdownOpen(false);
                          }}
                          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[14px] font-medium text-[var(--ink)] hover:bg-[var(--surface)]"
                        >
                          <BookOpen className="h-4 w-4" strokeWidth={1.75} />
                          <span>Pattern Library</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            localStorage.removeItem('shadowshield_user');
                            setUserProfile(null);
                            setProfileDropdownOpen(false);
                            setTab('home');
                          }}
                          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 text-left text-[14px] font-medium text-red-600 hover:bg-red-50"
                        >
                          <LogOut className="h-4 w-4" strokeWidth={1.75} />
                          <span>Sign Out</span>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setAuthNoticeMessage('Sign in or create a free account to unlock AI Document Verification, Safe Roadmaps & Scholarships.');
                  setAuthModalOpen(true);
                }}
                className="ss-btn-primary py-2.5 px-5 text-[14px] font-bold"
              >
                Sign In
              </button>
            )}

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              aria-label="Menu"
              className="flex md:hidden min-h-[44px] min-w-[44px] items-center justify-center rounded-[14px] border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)]"
            >
              {menuOpen ? <X className="h-6 w-6" strokeWidth={1.75} /> : <Menu className="h-6 w-6" strokeWidth={1.75} />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Nav */}
        {menuOpen && (
          <nav aria-label="Mobile Navigation" className="border-t border-[var(--line)] bg-white p-4 space-y-2 md:hidden">
            <button
              type="button"
              onClick={() => {
                setTab('home');
                setMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 text-[15px] font-bold text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => {
                requireAuthForTab('check');
                setMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-[15px] font-bold text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <span>Verify Document</span>
              {!userProfile && <Lock className="h-4 w-4 text-[var(--muted)]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                requireAuthForTab('safe_path');
                setMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-[15px] font-bold text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <span>Safe Opportunities</span>
              {!userProfile && <Lock className="h-4 w-4 text-[var(--muted)]" />}
            </button>
            <button
              type="button"
              onClick={() => {
                requireAuthForTab('student_hub');
                setMenuOpen(false);
              }}
              className="flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 text-[15px] font-bold text-[var(--ink)] hover:bg-[var(--surface)]"
            >
              <span>Student & Scholarships</span>
              {!userProfile && <Lock className="h-4 w-4 text-[var(--muted)]" />}
            </button>
          </nav>
        )}
      </header>

      <main className="mx-auto max-w-[1120px] px-4 py-6 sm:px-6 sm:py-8">
        {tab === 'home' ? (
          <Workflow3DShowcase
            onGetStarted={() => requireAuthForTab('check')}
            onExplore={() => requireAuthForTab('student_hub')}
          />
        ) : tab === 'student_hub' ? (
          <StudentHubScreen
            selectedCountry={selectedCountry}
            onGoToOpportunities={() => requireAuthForTab('safe_path')}
          />
        ) : tab === 'check' ? (
          <DocumentVerificationView selectedCountry={selectedCountry} />
        ) : tab === 'history' ? (
          <HistoryScreen
            uiLang={uiLang}
            onBackHome={() => setTab('home')}
            onOpenCase={(hydratedCase) => {
              setReopenedRoadmap(null);
              openSavedCase(hydratedCase);
              setTab('check');
            }}
            onOpenRoadmap={(roadmap, checks) => {
              setReopenedRoadmap({ roadmap, checks });
              setTab('safe_path');
            }}
          />
        ) : tab === 'library' ? (
          <PatternLibraryPanel onBack={() => setTab('home')} />
        ) : tab === 'safe_path' ? (
          <SafePathFlow
            key={reopenedRoadmap ? reopenedRoadmap.roadmap.id : safePathInitialLang}
            initialLanguage={safePathInitialLang}
            initialSaved={reopenedRoadmap}
            onExitHome={handleGoHome}
          />
        ) : activeCase.status === 'safety_halt' ? (
          <SafetySupportCard onStartOver={handleStartOver} />
        ) : activeCase.status === 'report' ? (
          <RiskReportScreen
            activeCase={activeCase}
            onBackToInvestigation={goBackToInvestigation}
            onStartOver={handleStartOver}
          />
        ) : activeCase.status === 'investigation' ? (
          <InvestigationScreen
            activeCase={activeCase}
            onBack={goBackToOverview}
            onSeeRiskReport={() => void generateReport()}
            onStartOver={handleStartOver}
          />
        ) : activeCase.status === 'overview' ? (
          <CaseOverviewScreen
            activeCase={activeCase}
            onStartInvestigation={() => void startInvestigation()}
            onStartOver={handleStartOver}
          />
        ) : (
          <IntakeScreen onBackHome={handleGoHome} />
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onLoginSuccess={(profile) => {
          setUserProfile(profile);
          setAuthModalOpen(false);
        }}
      />
    </div>
  );
}

class AppErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[var(--paper)] px-4 py-12 text-[var(--ink)]">
          <div className="ss-card mx-auto max-w-lg p-6 text-center space-y-4">
            <h1 className="text-[24px] font-extrabold">Something went wrong</h1>
            <p className="text-[16px] text-[var(--muted)]">
              Please reload to continue safely.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="ss-btn-primary px-6 text-[16px]"
            >
              Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  return (
    <AppErrorBoundary>
      <CaseProvider>
        <ShadowShieldShell />
      </CaseProvider>
    </AppErrorBoundary>
  );
}
