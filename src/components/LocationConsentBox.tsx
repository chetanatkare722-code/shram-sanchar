import { MapPin, ShieldCheck, X } from 'lucide-react';
import { useState } from 'react';
import { ApproxLocation } from '../types';
import { getApproximateLocation } from '../utils/location';

interface LocationConsentBoxProps {
  location: ApproxLocation | null;
  onChange: (loc: ApproxLocation | null) => void;
  offLabel: string;
  turnOnLabel: string;
}

/**
 * Privacy-first location toggle.
 * OFF by default. Explicitly asks the user before reading browser GPS,
 * and rounds coordinates to ~1 km precision.
 */
export function LocationConsentBox({
  location,
  onChange,
  offLabel,
  turnOnLabel,
}: LocationConsentBoxProps) {
  const [askingConfirm, setAskingConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleTurnOn = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const approx = await getApproximateLocation();
      onChange(approx);
      setAskingConfirm(false);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not turn on location.');
      onChange(null);
    } finally {
      setLoading(false);
    }
  };

  if (location) {
    return (
      <div className="rounded-2xl border border-emerald-300 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-emerald-950">
              Approximate area ON (~1 km)
            </p>
            <p className="text-xs text-emerald-900 font-mono tabular-nums mt-0.5">
              {location.label}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onChange(null)}
          className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-emerald-300 text-sm font-semibold text-emerald-950 hover:bg-emerald-100 whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4" />
          <span>Turn OFF</span>
        </button>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">{offLabel}</p>
            <p className="text-xs text-slate-600">
              Only ~1 km area is saved if you turn it on.
            </p>
          </div>
        </div>

        {!askingConfirm && (
          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setAskingConfirm(true);
            }}
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-900 hover:bg-slate-100 whitespace-nowrap shrink-0"
          >
            <MapPin className="w-4 h-4" />
            <span>{turnOnLabel}</span>
          </button>
        )}
      </div>

      {askingConfirm && (
        <div className="rounded-xl border border-blue-200 bg-white p-3.5 space-y-3">
          <p className="text-sm font-medium text-slate-900">
            Share only your approximate area (~1 km)? Your exact spot is never stored.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={handleTurnOn}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-700 text-white text-sm font-semibold hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {loading ? 'Finding area...' : 'Yes, turn on (~1 km)'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => setAskingConfirm(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 whitespace-nowrap shrink-0"
            >
              Keep OFF
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <p className="text-sm font-medium text-red-700" role="alert">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
