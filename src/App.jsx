import React, { useEffect, useState } from 'react';
import { Home, Eye, Bot, Bell, User, Moon, Sun, Shield, WifiOff, X } from 'lucide-react';
import { TRANSLATIONS } from './i18n/translations';
import { isFirebaseConfigured } from './config/firebase';
import {
  subscribeTempleStatus,
  subscribeTempleTimings,
  subscribeRituals,
  subscribeTempleInfo,
  subscribeDarshanConfig,
  subscribeAnnouncements,
  subscribeEvents,
} from './services/templeService';
import { logoutUser, subscribeAuthState } from './services/authService';
import SplashScreen from './components/SplashScreen';
import OnboardingScreen from './components/OnboardingScreen';
import AuthScreen from './components/AuthScreen';
import HomeScreen from './components/HomeScreen';
import TimingsScreen from './components/TimingsScreen';
import TempleInfoScreen from './components/TempleInfoScreen';
import MahadevAIScreen from './components/MahadevAIScreen';
import DarshanScreen from './components/DarshanScreen';
import UpdatesScreen from './components/UpdatesScreen';
import ProfileScreen from './components/ProfileScreen';
import AdminPanelScreen from './components/AdminPanelScreen';

function isAdminUrl() {
  return window.location.hash === '#admin' || window.location.pathname === '/admin';
}

export default function App() {
  const [flow, setFlow] = useState(() => {
    if (isAdminUrl()) return 'main';
    const saved = localStorage.getItem('shemradh_flow');
    return saved === 'main' ? 'main' : 'splash';
  });
  const [tab, setTab] = useState(() => (isAdminUrl() ? 'admin' : 'home'));
  const [adminInitialTab, setAdminInitialTab] = useState('status');
  const [updatesSection, setUpdatesSection] = useState('announcements');
  const [lang, setLang] = useState(() => localStorage.getItem('shemradh_lang') || 'en');
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('shemradh_dark') === 'true');
  const [largeText, setLargeText] = useState(false);
  const [offlineMode, setOfflineMode] = useState(false);
  const [syncError, setSyncError] = useState(null);
  const [dismissSyncNotice, setDismissSyncNotice] = useState(false);

  const [user, setUser] = useState(null);
  const [templeStatus, setTempleStatus] = useState(null);
  const [timings, setTimings] = useState([]);
  const [rituals, setRituals] = useState([]);
  const [templeInfo, setTempleInfo] = useState(null);
  const [darshanConfig, setDarshanConfig] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [events, setEvents] = useState([]);

  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    localStorage.setItem('shemradh_dark', String(darkMode));
  }, [darkMode]);

  useEffect(() => {
    localStorage.setItem('shemradh_lang', lang);
  }, [lang]);

  useEffect(() => {
    const onHashChange = () => {
      if (isAdminUrl()) {
        setFlow('main');
        setTab('admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    const unsubAuth = subscribeAuthState((authUser) => {
      if (authUser) {
        setUser(authUser);
        setFlow('main');
        localStorage.setItem('shemradh_flow', 'main');
      }
    });
    return () => unsubAuth();
  }, []);

  useEffect(() => {
    if (offlineMode) return undefined;
    const onListenerError = (err) => {
      if (err?.code === 'unavailable' || err?.code === 'permission-denied') {
        setSyncError(err.message);
      }
    };
    setSyncError(null);
    const unsubStatus = subscribeTempleStatus(setTempleStatus, onListenerError);
    const unsubTimings = subscribeTempleTimings(setTimings, onListenerError);
    const unsubRituals = subscribeRituals(setRituals, onListenerError);
    const unsubInfo = subscribeTempleInfo(setTempleInfo, onListenerError);
    const unsubDarshan = subscribeDarshanConfig(setDarshanConfig, onListenerError);
    const unsubAnn = subscribeAnnouncements(setAnnouncements, onListenerError);
    const unsubEvents = subscribeEvents(setEvents, onListenerError);

    return () => {
      unsubStatus();
      unsubTimings();
      unsubRituals();
      unsubInfo();
      unsubDarshan();
      unsubAnn();
      unsubEvents();
    };
  }, [offlineMode]);

  function openAdmin(section = 'status') {
    setAdminInitialTab(section);
    setTab('admin');
  }

  function handleNavigate(target) {
    if (target.startsWith('updates:')) {
      const [, section] = target.split(':');
      setUpdatesSection(section || 'announcements');
      setTab('updates');
      return;
    }
    if (target === 'updates') {
      setUpdatesSection('announcements');
    }
    setTab(target);
  }

  if (flow === 'splash') {
    return (
      <SplashScreen
        t={t}
        onContinue={() => {
          const onboarded = localStorage.getItem('shemradh_onboarded') === 'true';
          setFlow(onboarded ? 'auth' : 'onboarding');
        }}
      />
    );
  }

  if (flow === 'onboarding') {
    return (
      <OnboardingScreen
        t={t}
        onFinish={() => {
          localStorage.setItem('shemradh_onboarded', 'true');
          setFlow('auth');
        }}
      />
    );
  }

  if (flow === 'auth') {
    return (
      <AuthScreen
        t={t}
        onAuthSuccess={(u) => {
          setUser(u);
          localStorage.setItem('shemradh_flow', 'main');
          setFlow('main');
        }}
        onGuest={() => {
          setUser({ fullName: 'Guest Devotee', role: 'guest' });
          localStorage.setItem('shemradh_flow', 'main');
          setFlow('main');
        }}
      />
    );
  }

  const navItems = [
    { id: 'home', label: t.home, icon: Home },
    { id: 'darshan', label: t.darshan, icon: Eye },
    { id: 'ai', label: t.mahadevAI, icon: Bot },
    { id: 'updates', label: t.updates, icon: Bell },
    { id: 'profile', label: t.profile, icon: User },
  ];

  return (
    <div className={`min-h-screen bg-ivory dark:bg-navy text-charcoal dark:text-ivory ${largeText ? 'text-lg' : 'text-base'}`}>
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-ivory/95 dark:bg-navy/95 backdrop-blur border-b border-gold/20 px-4 py-3">
        <div className="max-w-md mx-auto flex items-center justify-between">
          <div>
            <h1 className="font-bold text-sm text-maroon dark:text-gold">{t.appName}</h1>
            <p className="text-[10px] opacity-70">
              {isFirebaseConfigured ? 'Firebase Connected (shemradh-nath-app)' : 'Local Demo Mode (.env pending)'}
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value)}
              aria-label="Select Language"
              className="text-xs bg-white dark:bg-gray-800 border border-gold/30 rounded-lg px-2 py-1"
            >
              <option value="en">EN</option>
              <option value="hi">हिंदी</option>
              <option value="gu">ગુજરાતી</option>
            </select>
            <button
              type="button"
              onClick={() => setOfflineMode(!offlineMode)}
              title="Toggle Offline Simulation"
              aria-label="Toggle Offline Simulation"
              className={`p-2 rounded-lg border ${offlineMode ? 'bg-amber-100 text-amber-800 border-amber-300' : 'border-gold/30'}`}
            >
              <WifiOff className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => openAdmin('status')}
              title="Open Temple Admin Panel"
              aria-label="Open Temple Admin Panel"
              className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1 ${
                tab === 'admin' ? 'bg-saffron text-white border-saffron' : 'border-gold/30 text-saffron'
              }`}
            >
              <Shield className="w-4 h-4" />
              <span className="hidden sm:inline">Admin</span>
            </button>
            <button
              type="button"
              onClick={() => setDarkMode(!darkMode)}
              title="Toggle Dark Mode"
              aria-label="Toggle Dark Mode"
              className="p-2 rounded-lg border border-gold/30"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-md mx-auto p-4">
        {syncError && !offlineMode && !dismissSyncNotice && tab !== 'admin' && (
          <div className="mb-3 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-200 text-xs flex items-start justify-between gap-2">
            <div className="space-y-1">
              <p className="font-medium">
                Firestore cloud sync needs rules published ({syncError}). Showing local &amp; official schedule.
              </p>
              <button
                type="button"
                onClick={() => openAdmin('firebase')}
                className="font-semibold text-saffron hover:underline"
              >
                Open Admin Panel → Fix Firebase Rules
              </button>
            </div>
            <button
              type="button"
              onClick={() => setDismissSyncNotice(true)}
              aria-label="Dismiss notice"
              className="p-0.5 opacity-70 hover:opacity-100"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {tab === 'home' && (
          <HomeScreen
            templeStatus={templeStatus}
            timings={timings}
            offlineMode={offlineMode}
            onNavigate={handleNavigate}
            onOpenAdmin={openAdmin}
            t={t}
          />
        )}
        {tab === 'timings' && (
          <TimingsScreen
            timings={timings}
            rituals={rituals}
            onBack={() => setTab('home')}
            onOpenAdmin={() => openAdmin('timings')}
          />
        )}
        {tab === 'info' && (
          <TempleInfoScreen
            templeInfo={templeInfo}
            onBack={() => setTab('home')}
            onOpenAdmin={() => openAdmin('info')}
          />
        )}
        {tab === 'ai' && (
          <MahadevAIScreen
            templeStatus={templeStatus}
            timings={timings}
            rituals={rituals}
            templeInfo={templeInfo}
            announcements={announcements}
            events={events}
            darshanConfig={darshanConfig}
            lang={lang}
          />
        )}
        {tab === 'darshan' && (
          <DarshanScreen
            darshanConfig={darshanConfig}
            onOpenAdmin={() => openAdmin('darshan')}
          />
        )}
        {tab === 'updates' && (
          <UpdatesScreen
            initialSection={updatesSection}
            announcements={announcements}
            events={events}
            templeInfo={templeInfo}
            user={user}
            onOpenAdmin={() => openAdmin('updates')}
          />
        )}
        {tab === 'profile' && (
          <ProfileScreen
            user={user}
            onUserUpdated={setUser}
            largeText={largeText}
            setLargeText={setLargeText}
            lang={lang}
            setLang={setLang}
            onOpenAdmin={() => openAdmin('status')}
            onLogout={async () => {
              await logoutUser();
              localStorage.removeItem('shemradh_flow');
              setUser(null);
              setFlow('auth');
            }}
          />
        )}
        {tab === 'admin' && (
          <AdminPanelScreen
            initialTab={adminInitialTab}
            user={user}
            templeStatus={templeStatus}
            timings={timings}
            rituals={rituals}
            templeInfo={templeInfo}
            darshanConfig={darshanConfig}
            announcements={announcements}
            events={events}
            onBack={() => setTab('home')}
            onStatusUpdated={setTempleStatus}
            onTimingsUpdated={setTimings}
            onRitualsUpdated={setRituals}
            onTempleInfoUpdated={setTempleInfo}
            onDarshanUpdated={setDarshanConfig}
            onAnnouncementsUpdated={setAnnouncements}
            onEventsUpdated={setEvents}
          />
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-30 bg-white dark:bg-gray-900 border-t border-gold/20">
        <div className="max-w-md mx-auto grid grid-cols-5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`flex flex-col items-center py-2.5 text-[11px] font-medium ${
                  active ? 'text-saffron' : 'opacity-65'
                }`}
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
