import {
  CheckCircle2,
  Clock,
  CloudOff,
  Mic,
  MicOff,
  Sparkles,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ListenButton } from '../components/ListenButton';
import { LocationConsentBox } from '../components/LocationConsentBox';
import { WORK_TYPES } from '../data/helpContent';
import { ApproxLocation, CheckInRecord, LanguageOption } from '../types';
import { speakText, startVoiceListening } from '../utils/speech';
import { offlineParseCheckIn } from '../utils/storage';

interface CheckInScreenProps {
  lang: LanguageOption;
  isOnline: boolean;
  checkIns: CheckInRecord[];
  onSaveCheckIn: (record: CheckInRecord) => void;
}

const VOICE_SAMPLES = [
  'I am going from Patna to Surat for construction work.',
  'Main Gaya se Ludhiana factory kaam ke liye ja raha hoon.',
  'Going to Bengaluru from Odisha for painting work.',
];

export function CheckInScreen({
  lang,
  isOnline,
  checkIns,
  onSaveCheckIn,
}: CheckInScreenProps) {
  const t = lang.strings;

  const [rawText, setRawText] = useState('');
  const [currentPlace, setCurrentPlace] = useState('');
  const [destinationPlace, setDestinationPlace] = useState('');
  const [workType, setWorkType] = useState('Construction');
  const [approxLocation, setApproxLocation] = useState<ApproxLocation | null>(null);

  const [listening, setListening] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [savedRecord, setSavedRecord] = useState<CheckInRecord | null>(null);

  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const parseText = async (inputText: string) => {
    const clean = inputText.trim();
    if (!clean) {
      setErrorMsg('Please speak or type where you are going first.');
      return;
    }

    setErrorMsg('');
    setParsing(true);

    if (!isOnline) {
      const local = offlineParseCheckIn(clean);
      if (local.currentPlace) setCurrentPlace(local.currentPlace);
      if (local.destinationPlace) setDestinationPlace(local.destinationPlace);
      if (local.workType) setWorkType(local.workType);
      setParsing(false);
      return;
    }

    try {
      const resp = await fetch('/api/checkin/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: clean,
          languageName: lang.englishName,
        }),
      });

      const data = await resp.json();
      if (!resp.ok) {
        throw new Error(data.error || 'Could not understand text.');
      }

      if (data.currentPlace) setCurrentPlace(data.currentPlace);
      if (data.destinationPlace) setDestinationPlace(data.destinationPlace);
      if (data.workType) setWorkType(data.workType);
    } catch (err: unknown) {
      // Fall back to local extraction while clearly notifying the user if server failed
      const local = offlineParseCheckIn(clean);
      if (local.currentPlace) setCurrentPlace(local.currentPlace);
      if (local.destinationPlace) setDestinationPlace(local.destinationPlace);
      if (local.workType) setWorkType(local.workType);
      setErrorMsg(
        err instanceof Error
          ? `${err.message} Used quick phone check instead.`
          : 'Used quick phone check.'
      );
    } finally {
      setParsing(false);
    }
  };

  const handleMic = () => {
    if (listening) {
      stopRef.current?.();
      setListening(false);
      return;
    }

    setErrorMsg('');
    setListening(true);
    stopRef.current = startVoiceListening({
      lang: lang.speechLang,
      onResult: (transcript) => {
        setRawText(transcript);
        void parseText(transcript);
      },
      onError: (msg) => setErrorMsg(msg),
      onEnd: () => setListening(false),
    });
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const dest = destinationPlace.trim();
    const curr = currentPlace.trim();
    if (!dest && !rawText.trim()) {
      setErrorMsg('Please speak or enter where you are going.');
      return;
    }

    const summary = curr && dest
      ? `Going from ${curr} to ${dest} for ${workType.toLowerCase()} work.`
      : dest
        ? `Going to ${dest} for ${workType.toLowerCase()} work.`
        : rawText.trim();

    const record: CheckInRecord = {
      id: `ci-${Date.now()}`,
      rawText: rawText.trim() || summary,
      currentPlace: curr || 'Not shared',
      destinationPlace: dest || 'Not shared',
      workType,
      summary,
      language: lang.code,
      approxLocation: approxLocation || undefined,
      createdAt: new Date().toISOString(),
      syncStatus: isOnline ? 'synced' : 'pending',
      aiParsed: isOnline,
    };

    onSaveCheckIn(record);
    setSavedRecord(record);
    speakText(summary, lang.speechLang);
  };

  const handleNewCheckIn = () => {
    setSavedRecord(null);
    setRawText('');
    setCurrentPlace('');
    setDestinationPlace('');
    setWorkType('Construction');
    setApproxLocation(null);
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.checkInTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">{t.checkInHint}</p>
        </div>
        <ListenButton
          textToRead={`${t.checkInTitle}. ${t.checkInHint}`}
          speechLang={lang.speechLang}
          listenLabel={t.listenBtn}
          stopLabel={t.stopListenBtn}
        />
      </div>

      {savedRecord ? (
        <section className="rounded-3xl border border-emerald-300 bg-emerald-50 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-700 shrink-0" />
            <div className="space-y-1">
              <h2 className="text-xl font-bold text-emerald-950">
                Travel update saved
              </h2>
              <p className="text-base text-emerald-900">{savedRecord.summary}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white border border-emerald-200 p-4 text-sm text-slate-800 space-y-1.5">
            <p>
              <span className="font-semibold">From:</span> {savedRecord.currentPlace}
            </p>
            <p>
              <span className="font-semibold">Going to:</span> {savedRecord.destinationPlace}
            </p>
            <p>
              <span className="font-semibold">Work:</span> {savedRecord.workType}
            </p>
            {savedRecord.approxLocation && (
              <p className="font-mono text-xs text-slate-600">
                Approx area: {savedRecord.approxLocation.label}
              </p>
            )}
          </div>

          {savedRecord.syncStatus === 'pending' && (
            <div className="flex items-start gap-2.5 text-sm font-medium text-amber-950 bg-amber-100 border border-amber-300 rounded-xl p-3.5">
              <CloudOff className="w-5 h-5 shrink-0 mt-0.5" />
              <span>{t.offlineSavedNote}</span>
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <ListenButton
              textToRead={savedRecord.summary}
              speechLang={lang.speechLang}
              listenLabel={t.listenBtn}
              stopLabel={t.stopListenBtn}
            />
            <button
              type="button"
              onClick={handleNewCheckIn}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
            >
              Add another update
            </button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Voice + Gemini Parser Column */}
          <section className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
            <button
              type="button"
              onClick={handleMic}
              className={`w-full min-h-[76px] px-5 py-4 rounded-2xl flex items-center justify-center gap-3 text-lg font-bold transition-colors active:scale-[0.98] ${
                listening
                  ? 'bg-red-700 text-white hover:bg-red-800'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {listening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
              <span>{listening ? t.listeningNow : t.tapAndSpeak}</span>
            </button>

            <div>
              <label
                htmlFor="checkin-voice-text"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Your message (spoken or typed)
              </label>
              <textarea
                id="checkin-voice-text"
                rows={3}
                value={rawText}
                onChange={(e) => setRawText(e.target.value)}
                placeholder='Example: "I am going to Surat for construction work."'
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-blue-700 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={parsing || !rawText.trim()}
              onClick={() => void parseText(rawText)}
              className="w-full min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold flex items-center justify-center gap-2 hover:bg-slate-800 disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>{parsing ? 'Reading message...' : t.understandBtn}</span>
            </button>

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Demo mode · Tap a sample voice sentence:
              </p>
              <div className="flex flex-col gap-2">
                {VOICE_SAMPLES.map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setRawText(sample);
                      void parseText(sample);
                    }}
                    className="text-left text-xs text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl px-3 py-2.5 font-medium transition-colors"
                  >
                    &ldquo;{sample}&rdquo;
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Simple Editable Fields + Location Consent */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 space-y-5 shadow-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="from-place"
                  className="block text-sm font-semibold text-slate-900 mb-1.5"
                >
                  {t.fromPlace}
                </label>
                <input
                  id="from-place"
                  type="text"
                  value={currentPlace}
                  onChange={(e) => setCurrentPlace(e.target.value)}
                  placeholder="e.g. Gaya, Bihar"
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="to-place"
                  className="block text-sm font-semibold text-slate-900 mb-1.5"
                >
                  {t.toPlace}
                </label>
                <input
                  id="to-place"
                  type="text"
                  value={destinationPlace}
                  onChange={(e) => setDestinationPlace(e.target.value)}
                  placeholder="e.g. Surat, Gujarat"
                  className="w-full min-h-[48px] rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-base text-slate-900 focus:border-blue-700 focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-semibold text-slate-900">{t.workTypeLabel}</p>
              <div className="flex flex-wrap gap-2">
                {WORK_TYPES.map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setWorkType(type)}
                    className={`min-h-[44px] px-4 py-2 rounded-xl border text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                      workType === type
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-slate-100'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <LocationConsentBox
              location={approxLocation}
              onChange={setApproxLocation}
              offLabel={t.locationOffLabel}
              turnOnLabel={t.locationTurnOnBtn}
            />

            {errorMsg && (
              <p className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3" role="alert">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="w-full min-h-[56px] px-6 py-3.5 rounded-2xl bg-emerald-800 text-white text-lg font-bold hover:bg-emerald-900 transition-colors active:scale-[0.99]"
            >
              {t.saveCheckInBtn}
            </button>
          </form>
        </div>
      )}

      {/* Recent Saved Check-ins on This Phone */}
      {checkIns.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">
            Your saved travel updates
          </h2>
          <div className="divide-y divide-slate-100">
            {checkIns.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {item.currentPlace} &rarr; {item.destinationPlace}
                  </p>
                  <p className="text-sm text-slate-600">
                    {item.workType} · {new Date(item.createdAt).toLocaleDateString()}
                    {item.approxLocation ? ` · ${item.approxLocation.label}` : ''}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 shrink-0">
                  {item.syncStatus === 'pending' ? (
                    <>
                      <Clock className="w-4 h-4 text-amber-700" />
                      <span className="text-amber-800">Waiting to sync</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                      <span className="text-emerald-800">Synced</span>
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
