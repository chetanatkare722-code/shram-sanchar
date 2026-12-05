import {
  AlertTriangle,
  ArrowRight,
  Compass,
  HeartHandshake,
  RefreshCw,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { ListenButton } from '../components/ListenButton';
import { LanguageOption, Screen } from '../types';

interface HomeScreenProps {
  lang: LanguageOption;
  onNavigate: (screen: Screen) => void;
  isOnline: boolean;
  demoOffline: boolean;
  onToggleDemoOffline: () => void;
  savedCheckInCount: number;
  savedComplaintCount: number;
  pendingSyncCount: number;
  syncing: boolean;
  onSyncNow: () => void;
}

export function HomeScreen({
  lang,
  onNavigate,
  isOnline,
  demoOffline,
  onToggleDemoOffline,
  savedCheckInCount,
  savedComplaintCount,
  pendingSyncCount,
  syncing,
  onSyncNow,
}: HomeScreenProps) {
  const t = lang.strings;

  return (
    <div className="space-y-6">
      {/* Greeting & Listen Card */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-7 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
              {t.homeGreeting}
            </h1>
            <p className="text-base text-slate-700">{t.homeSub}</p>
          </div>
          <ListenButton
            textToRead={`${t.homeGreeting}. ${t.btnCheckIn}. ${t.btnComplaint}. ${t.btnHelp}.`}
            speechLang={lang.speechLang}
            listenLabel={t.listenBtn}
            stopLabel={t.stopListenBtn}
          />
        </div>
      </section>

      {/* 3 Big High-Contrast Action Buttons */}
      <section
        aria-label="Main actions"
        className="grid grid-cols-1 lg:grid-cols-3 gap-4"
      >
        {/* 1. Tell where I am going (Check-in) */}
        <button
          type="button"
          onClick={() => onNavigate('checkin')}
          className="min-h-[136px] p-6 rounded-3xl bg-blue-700 text-white hover:bg-blue-800 text-left flex flex-col justify-between gap-4 shadow-sm transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-900"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <Compass className="w-7 h-7" />
            </span>
            <ArrowRight className="w-6 h-6 shrink-0 opacity-90" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold leading-snug">{t.btnCheckIn}</p>
            <p className="text-sm text-blue-100 mt-1">{t.btnCheckInSub}</p>
          </div>
        </button>

        {/* 2. File a complaint */}
        <button
          type="button"
          onClick={() => onNavigate('complaint')}
          className="min-h-[136px] p-6 rounded-3xl bg-red-700 text-white hover:bg-red-800 text-left flex flex-col justify-between gap-4 shadow-sm transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-900"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-7 h-7" />
            </span>
            <ArrowRight className="w-6 h-6 shrink-0 opacity-90" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold leading-snug">{t.btnComplaint}</p>
            <p className="text-sm text-red-100 mt-1">{t.btnComplaintSub}</p>
          </div>
        </button>

        {/* 3. Ask for help */}
        <button
          type="button"
          onClick={() => onNavigate('help')}
          className="min-h-[136px] p-6 rounded-3xl bg-emerald-800 text-white hover:bg-emerald-900 text-left flex flex-col justify-between gap-4 shadow-sm transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-950"
        >
          <div className="flex items-center justify-between gap-3">
            <span className="w-12 h-12 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-7 h-7" />
            </span>
            <ArrowRight className="w-6 h-6 shrink-0 opacity-90" />
          </div>
          <div>
            <p className="text-xl sm:text-2xl font-bold leading-snug">{t.btnHelp}</p>
            <p className="text-sm text-emerald-100 mt-1">{t.btnHelpSub}</p>
          </div>
        </button>
      </section>

      {/* Phone Storage, Offline Status & Privacy Row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold text-slate-900">
                Saved on this phone
              </p>
              <p className="text-sm text-slate-600 tabular-nums mt-0.5">
                {savedCheckInCount} travel updates · {savedComplaintCount} complaints ·{' '}
                {pendingSyncCount === 0
                  ? 'All synced'
                  : `${pendingSyncCount} waiting to sync`}
              </p>
            </div>

            {pendingSyncCount > 0 && isOnline && (
              <button
                type="button"
                disabled={syncing}
                onClick={onSyncNow}
                className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Sending...' : 'Sync now'}</span>
              </button>
            )}
          </div>

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-slate-600">
              Test offline saving & auto-sync:
            </span>
            <button
              type="button"
              onClick={onToggleDemoOffline}
              className={`inline-flex items-center gap-2 min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                demoOffline
                  ? 'bg-amber-100 border-amber-400 text-amber-950'
                  : 'bg-slate-50 border-slate-300 text-slate-800 hover:bg-slate-100'
              }`}
            >
              <WifiOff className="w-4 h-4" />
              <span>{demoOffline ? 'Demo mode: Offline ON (Tap to reconnect)' : 'Simulate offline (Demo)'}</span>
            </button>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3">
          <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-sm font-bold text-slate-900">Your privacy is protected</p>
            <p className="text-sm text-slate-600 leading-relaxed">{t.privacyNote}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
