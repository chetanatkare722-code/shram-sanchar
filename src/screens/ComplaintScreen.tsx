import {
  AlertOctagon,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Clock,
  CloudOff,
  Mic,
  MicOff,
  PhoneCall,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ListenButton } from '../components/ListenButton';
import { LocationConsentBox } from '../components/LocationConsentBox';
import {
  ApproxLocation,
  ComplaintPriority,
  ComplaintRecord,
  LanguageOption,
} from '../types';
import { speakText, startVoiceListening } from '../utils/speech';
import { generateTicketNumber, offlineTriageComplaint } from '../utils/storage';

interface ComplaintScreenProps {
  lang: LanguageOption;
  isOnline: boolean;
  complaints: ComplaintRecord[];
  onSaveComplaint: (record: ComplaintRecord) => void;
}

const COMPLAINT_SAMPLES = [
  {
    label: 'Emergency injury (Critical)',
    text: 'Worker fell from second floor scaffolding, leg is bleeding badly and contractor is not helping.',
  },
  {
    label: 'Unpaid wages (High)',
    text: 'Contractor has not paid our last 3 weeks wages and is holding our ration cards.',
  },
  {
    label: 'Water tap broken (Normal)',
    text: 'Drinking water tap at worker camp is leaking since morning.',
  },
];

/**
 * Resizes uploaded phone photos to keep offline storage and mobile uploads fast.
 */
function compressImageFile(file: File): Promise<{ dataUrl: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 800;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: String(reader.result), mimeType: file.type || 'image/jpeg' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
        resolve({ dataUrl, mimeType: 'image/jpeg' });
      };
      img.onerror = () => reject(new Error('Could not read photo file.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Could not load photo.'));
    reader.readAsDataURL(file);
  });
}

export function PriorityLabel({ priority }: { priority: ComplaintPriority }) {
  if (priority === 'Critical') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-red-800">
        <AlertOctagon className="w-4 h-4 shrink-0" />
        <span>Critical</span>
      </span>
    );
  }
  if (priority === 'High') {
    return (
      <span className="inline-flex items-center gap-1.5 text-sm font-bold text-amber-800">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>High</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-800">
      <CheckCircle2 className="w-4 h-4 text-blue-700 shrink-0" />
      <span>Normal</span>
    </span>
  );
}

export function ComplaintScreen({
  lang,
  isOnline,
  complaints,
  onSaveComplaint,
}: ComplaintScreenProps) {
  const t = lang.strings;

  const [text, setText] = useState('');
  const [photoDataUrl, setPhotoDataUrl] = useState<string>('');
  const [photoMimeType, setPhotoMimeType] = useState<string>('');
  const [approxLocation, setApproxLocation] = useState<ApproxLocation | null>(null);

  const [listening, setListening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedRecord, setSubmittedRecord] = useState<ComplaintRecord | null>(null);

  const stopRef = useRef<(() => void) | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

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
        setText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      onError: (msg) => setErrorMsg(msg),
      onEnd: () => setListening(false),
    });
  };

  const handlePhotoPick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg('');
    try {
      const { dataUrl, mimeType } = await compressImageFile(file);
      setPhotoDataUrl(dataUrl);
      setPhotoMimeType(mimeType);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not attach photo.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanText = text.trim();
    if (!cleanText && !photoDataUrl) {
      setErrorMsg('Please speak, write what happened, or add a photo.');
      return;
    }

    setSubmitting(true);
    const ticketNumber = generateTicketNumber();

    let triage = offlineTriageComplaint(cleanText);
    let aiTriaged = false;

    if (isOnline) {
      try {
        const resp = await fetch('/api/complaint/triage', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            languageName: lang.englishName,
            photoBase64: photoDataUrl || undefined,
            photoMimeType: photoMimeType || undefined,
          }),
        });
        const data = await resp.json();
        if (!resp.ok) {
          throw new Error(data.error || 'Could not reach server.');
        }
        triage = {
          priority: data.priority || 'Normal',
          category: data.category || 'Worker Complaint',
          reason: data.reason || 'Complaint recorded.',
          nextStep: data.nextStep || 'Keep your ticket number safe.',
        };
        aiTriaged = true;
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? `${err.message} Saved using phone safety check.`
            : 'Saved using phone safety check.'
        );
      }
    }

    const record: ComplaintRecord = {
      id: `cp-${Date.now()}`,
      ticketNumber,
      text: cleanText || 'Photo complaint',
      priority: triage.priority,
      category: triage.category,
      reason: triage.reason,
      nextStep: triage.nextStep,
      photoDataUrl: photoDataUrl || undefined,
      approxLocation: approxLocation || undefined,
      language: lang.code,
      createdAt: new Date().toISOString(),
      syncStatus: isOnline ? 'synced' : 'pending',
      aiTriaged,
    };

    onSaveComplaint(record);
    setSubmittedRecord(record);
    setSubmitting(false);

    if (record.priority === 'Critical') {
      speakText(`${t.call112Title}. ${t.call112Sub}`, lang.speechLang);
    } else {
      speakText(
        `${t.ticketLabel}: ${record.ticketNumber}. ${record.nextStep}`,
        lang.speechLang
      );
    }
  };

  const resetForm = () => {
    setSubmittedRecord(null);
    setText('');
    setPhotoDataUrl('');
    setPhotoMimeType('');
    setApproxLocation(null);
    setErrorMsg('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.complaintTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">{t.complaintHint}</p>
        </div>
        <ListenButton
          textToRead={`${t.complaintTitle}. ${t.complaintHint}`}
          speechLang={lang.speechLang}
          listenLabel={t.listenBtn}
          stopLabel={t.stopListenBtn}
        />
      </div>

      {submittedRecord ? (
        <section className="space-y-5">
          {/* CRITICAL: Prominent Call 112 Alert */}
          {submittedRecord.priority === 'Critical' && (
            <div
              className="rounded-3xl border-2 border-red-700 bg-red-50 p-6 space-y-4 shadow-sm"
              role="alert"
            >
              <div className="flex items-start gap-4">
                <span className="w-14 h-14 rounded-2xl bg-red-700 text-white flex items-center justify-center shrink-0">
                  <AlertOctagon className="w-8 h-8" />
                </span>
                <div className="space-y-1">
                  <h2 className="text-2xl sm:text-3xl font-bold text-red-950">
                    {t.call112Title}
                  </h2>
                  <p className="text-base font-medium text-red-900">
                    {t.call112Sub}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <a
                  href="tel:112"
                  className="inline-flex items-center justify-center gap-2.5 min-h-[56px] px-6 py-3 rounded-2xl bg-red-700 text-white text-lg font-bold hover:bg-red-800 whitespace-nowrap shrink-0"
                >
                  <PhoneCall className="w-6 h-6" />
                  <span>Call 112 Now</span>
                </a>
                <ListenButton
                  textToRead={`${t.call112Title}. ${t.call112Sub}`}
                  speechLang={lang.speechLang}
                  listenLabel={t.listenBtn}
                  stopLabel={t.stopListenBtn}
                  variant="urgent"
                />
              </div>
            </div>
          )}

          {/* Ticket Confirmation Card */}
          <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
              <div>
                <p className="text-sm font-semibold text-slate-600">{t.ticketLabel}</p>
                <p className="text-3xl font-bold font-mono tabular-nums text-slate-950 mt-0.5">
                  {submittedRecord.ticketNumber}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs font-semibold text-slate-500">Priority</p>
                <div className="mt-1">
                  <PriorityLabel priority={submittedRecord.priority} />
                </div>
              </div>
            </div>

            <div className="space-y-2 text-base text-slate-800">
              <p>
                <span className="font-semibold">Topic:</span> {submittedRecord.category}
              </p>
              <p>
                <span className="font-semibold">Summary:</span> {submittedRecord.reason}
              </p>
              <p>
                <span className="font-semibold">Next step:</span> {submittedRecord.nextStep}
              </p>
            </div>

            {submittedRecord.syncStatus === 'pending' && (
              <div className="flex items-start gap-2.5 text-sm font-medium text-amber-950 bg-amber-100 border border-amber-300 rounded-xl p-3.5">
                <CloudOff className="w-5 h-5 shrink-0 mt-0.5" />
                <span>{t.offlineSavedNote}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-3 pt-2">
              <ListenButton
                textToRead={`${t.ticketLabel} ${submittedRecord.ticketNumber}. Priority ${submittedRecord.priority}. ${submittedRecord.nextStep}`}
                speechLang={lang.speechLang}
                listenLabel={t.listenBtn}
                stopLabel={t.stopListenBtn}
              />
              <button
                type="button"
                onClick={resetForm}
                className="min-h-[44px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
              >
                File another complaint
              </button>
            </div>
          </div>
        </section>
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="grid grid-cols-1 lg:grid-cols-12 gap-6"
        >
          {/* Voice & Text Input Column */}
          <section className="lg:col-span-7 rounded-3xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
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
                htmlFor="complaint-text"
                className="block text-sm font-semibold text-slate-900 mb-1.5"
              >
                Tell us what happened
              </label>
              <textarea
                id="complaint-text"
                rows={4}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Speak or type your problem in simple words..."
                className="w-full rounded-2xl border border-slate-300 bg-slate-50 px-4 py-3 text-base text-slate-900 placeholder:text-slate-500 focus:bg-white focus:border-blue-700 focus:outline-none"
              />
            </div>

            <div className="pt-1 space-y-2">
              <p className="text-xs font-semibold text-slate-600">
                Demo mode · Tap a sample complaint:
              </p>
              <div className="flex flex-wrap gap-2">
                {COMPLAINT_SAMPLES.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => setText(sample.text)}
                    className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800 transition-colors"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Optional Photo, Location & Submit Column */}
          <section className="lg:col-span-5 rounded-3xl border border-slate-200 bg-white p-5 space-y-5 shadow-sm flex flex-col justify-between">
            <div className="space-y-4">
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(e) => void handlePhotoPick(e)}
                  className="hidden"
                />
                {!photoDataUrl ? (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full min-h-[56px] px-4 py-3 rounded-2xl border border-dashed border-slate-400 bg-slate-50 hover:bg-slate-100 text-sm font-semibold text-slate-900 flex items-center justify-center gap-2.5"
                  >
                    <Camera className="w-5 h-5" />
                    <span>{t.addPhotoBtn}</span>
                  </button>
                ) : (
                  <div className="rounded-2xl border border-slate-200 p-3 space-y-2 bg-slate-50">
                    <img
                      src={photoDataUrl}
                      alt="Attached complaint evidence"
                      className="w-full h-40 object-cover rounded-xl"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoDataUrl('');
                        setPhotoMimeType('');
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold text-red-700 hover:text-red-800 min-h-[40px]"
                    >
                      <Trash2 className="w-4 h-4" />
                      <span>Remove photo</span>
                    </button>
                  </div>
                )}
              </div>

              <LocationConsentBox
                location={approxLocation}
                onChange={setApproxLocation}
                offLabel={t.locationOffLabel}
                turnOnLabel={t.locationTurnOnBtn}
              />

              {errorMsg && (
                <p
                  className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3"
                  role="alert"
                >
                  {errorMsg}
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[56px] px-6 py-3.5 rounded-2xl bg-red-700 text-white text-lg font-bold hover:bg-red-800 disabled:opacity-60 transition-colors active:scale-[0.99]"
            >
              {submitting ? 'Checking urgency...' : t.submitComplaintBtn}
            </button>
          </section>
        </form>
      )}

      {/* Recent Complaints on This Phone */}
      {complaints.length > 0 && (
        <section className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3">
          <h2 className="text-lg font-bold text-slate-900">Your saved complaints</h2>
          <div className="divide-y divide-slate-100">
            {complaints.slice(0, 5).map((item) => (
              <div
                key={item.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {item.ticketNumber}
                    </span>
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <PriorityLabel priority={item.priority} />
                    <span aria-hidden="true" className="text-slate-400">·</span>
                    <span className="text-sm text-slate-600">{item.category}</span>
                  </div>
                  <p className="text-sm text-slate-700 line-clamp-2">{item.text}</p>
                </div>

                <span className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0">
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
