/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  AlertTriangle,
  Compass,
  Globe,
  HeartHandshake,
  Home,
  LayoutDashboard,
  WifiOff,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { getLanguageOption } from './data/languages';
import { AdminScreen } from './screens/AdminScreen';
import { CheckInScreen } from './screens/CheckInScreen';
import { ComplaintScreen } from './screens/ComplaintScreen';
import { HelpScreen } from './screens/HelpScreen';
import { HomeScreen } from './screens/HomeScreen';
import { WelcomeScreen } from './screens/WelcomeScreen';
import { CheckInRecord, ComplaintRecord, LanguageCode, Screen } from './types';
import { stopSpeaking } from './utils/speech';
import {
  loadCheckIns,
  loadComplaints,
  loadSavedLanguage,
  saveCheckIns,
  saveComplaints,
  saveLanguage,
  syncPendingRecords,
} from './utils/storage';

export default function App() {
  const initialLang = loadSavedLanguage();
  const [languageCode, setLanguageCode] = useState<LanguageCode>(initialLang || 'en');
  const [screen, setScreen] = useState<Screen>(initialLang ? 'home' : 'welcome');

  const [browserOnline, setBrowserOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [demoOffline, setDemoOffline] = useState<boolean>(false);
  const isOnline = browserOnline && !demoOffline;

  const [checkIns, setCheckIns] = useState<CheckInRecord[]>(() => loadCheckIns());
  const [complaints, setComplaints] = useState<ComplaintRecord[]>(() => loadComplaints());
  const [syncing, setSyncing] = useState<boolean>(false);
  const [syncBanner, setSyncBanner] = useState<string>('');

  const selectedLang = useMemo(() => getLanguageOption(languageCode), [languageCode]);

  const pendingSyncCount = useMemo(
    () =>
      checkIns.filter((c) => c.syncStatus === 'pending').length +
      complaints.filter((c) => c.syncStatus === 'pending').length,
    [checkIns, complaints]
  );

  // Listen to browser online/offline changes
  useEffect(() => {
    const handleOnline = () => setBrowserOnline(true);
    const handleOffline = () => setBrowserOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const runSync = useCallback(async () => {
    if (!isOnline || syncing || pendingSyncCount === 0) return;
    setSyncing(true);
    try {
      const result = await syncPendingRecords(
        checkIns,
        complaints,
        selectedLang.englishName
      );
      setCheckIns(result.checkIns);
      setComplaints(result.complaints);
      if (result.syncedCount > 0) {
        setSyncBanner(`Synced ${result.syncedCount} saved item(s) automatically.`);
      }
    } catch {
      // Keep items pending if network drops mid-sync
    } finally {
      setSyncing(false);
    }
  }, [checkIns, complaints, isOnline, pendingSyncCount, selectedLang.englishName, syncing]);

  // Auto-sync whenever internet returns and pending records exist
  useEffect(() => {
    if (isOnline && pendingSyncCount > 0) {
      void runSync();
    }
  }, [isOnline, pendingSyncCount, runSync]);

  // Clear temporary sync banner after 5 seconds
  useEffect(() => {
    if (!syncBanner) return;
    const timer = window.setTimeout(() => setSyncBanner(''), 5000);
    return () => window.clearTimeout(timer);
  }, [syncBanner]);

  const handleSelectLanguage = (code: LanguageCode, goHome = true) => {
    setLanguageCode(code);
    saveLanguage(code);
    if (goHome) {
      setScreen('home');
    }
  };

  const handleNavigate = (next: Screen) => {
    stopSpeaking();
    setScreen(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddCheckIn = (record: CheckInRecord) => {
    const updated = [record, ...checkIns];
    setCheckIns(updated);
    saveCheckIns(updated);
    if (isOnline) {
      void fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIns: [record], complaints: [] }),
      }).catch(() => {});
    }
  };

  const handleAddComplaint = (record: ComplaintRecord) => {
    const updated = [record, ...complaints];
    setComplaints(updated);
    saveComplaints(updated);
    if (isOnline) {
      void fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ checkIns: [], complaints: [record] }),
      }).catch(() => {});
    }
  };

  const navItems: Array<{ id: Screen; label: string; icon: typeof Home }> = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'checkin', label: 'Travel', icon: Compass },
    { id: 'complaint', label: 'Report', icon: AlertTriangle },
    { id: 'help', label: 'Help', icon: HeartHandshake },
    { id: 'admin', label: 'Admin', icon: LayoutDashboard },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* 3-Zone Top Bar (<= 52px on mobile) */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-[52px] flex items-center justify-between gap-8">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="font-display text-lg font-bold tracking-tight text-slate-950 whitespace-nowrap shrink-0 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            Shram Sanchar
          </button>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-700"
          >
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                  screen === item.id
                    ? 'text-blue-700 border-blue-700'
                    : 'border-transparent hover:text-slate-950'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('welcome')}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Globe className="w-4 h-4 shrink-0" />
              <span>{selectedLang.nativeName}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main
        className={`flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-5 sm:py-8 ${
          screen !== 'welcome' ? 'pb-24 md:pb-10' : 'pb-10'
        } space-y-4`}
      >
        {!isOnline && (
          <div
            className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 flex items-center gap-3 text-sm font-medium text-amber-950"
            role="status"
          >
            <WifiOff className="w-5 h-5 shrink-0 text-amber-800" />
            <span>
              Offline{demoOffline ? ' (Demo mode)' : ''}: Check-ins and complaints save on your phone and auto-sync later.
            </span>
          </div>
        )}

        {syncBanner && (
          <div
            className="rounded-2xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-950"
            role="status"
          >
            {syncBanner}
          </div>
        )}

        {screen === 'welcome' && (
          <WelcomeScreen
            selectedLang={selectedLang}
            onSelectLanguage={handleSelectLanguage}
          />
        )}

        {screen === 'home' && (
          <HomeScreen
            lang={selectedLang}
            onNavigate={handleNavigate}
            isOnline={isOnline}
            demoOffline={demoOffline}
            onToggleDemoOffline={() => setDemoOffline((prev) => !prev)}
            savedCheckInCount={checkIns.length}
            savedComplaintCount={complaints.length}
            pendingSyncCount={pendingSyncCount}
            syncing={syncing}
            onSyncNow={() => void runSync()}
          />
        )}

        {screen === 'checkin' && (
          <CheckInScreen
            lang={selectedLang}
            isOnline={isOnline}
            checkIns={checkIns}
            onSaveCheckIn={handleAddCheckIn}
          />
        )}

        {screen === 'complaint' && (
          <ComplaintScreen
            lang={selectedLang}
            isOnline={isOnline}
            complaints={complaints}
            onSaveComplaint={handleAddComplaint}
          />
        )}

        {screen === 'help' && <HelpScreen lang={selectedLang} />}

        {screen === 'admin' && (
          <AdminScreen
            deviceCheckIns={checkIns}
            deviceComplaints={complaints}
          />
        )}
      </main>

      {/* Mobile Bottom Thumb Navigation (<= 56px + safe padding, hidden on Welcome & desktop) */}
      {screen !== 'welcome' && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
        >
          <div className="grid grid-cols-5 items-center h-14">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = screen === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex flex-col items-center justify-center min-h-[44px] py-1 transition-colors ${
                    active ? 'text-blue-700 font-bold' : 'text-slate-600 font-medium'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] leading-tight mt-0.5 whitespace-nowrap">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
