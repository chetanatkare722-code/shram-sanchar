import { CheckInRecord, ComplaintPriority, ComplaintRecord, LanguageCode } from '../types';

const KEYS = {
  language: 'shram_sanchar_language_v1',
  checkIns: 'shram_sanchar_checkins_v1',
  complaints: 'shram_sanchar_complaints_v1',
  demoOffline: 'shram_sanchar_demo_offline_v1',
};

export function loadSavedLanguage(): LanguageCode | null {
  try {
    const val = localStorage.getItem(KEYS.language);
    return val ? (val as LanguageCode) : null;
  } catch {
    return null;
  }
}

export function saveLanguage(code: LanguageCode): void {
  try {
    localStorage.setItem(KEYS.language, code);
  } catch {
    // Ignore storage quota errors
  }
}

export function loadCheckIns(): CheckInRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.checkIns);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCheckIns(items: CheckInRecord[]): void {
  try {
    localStorage.setItem(KEYS.checkIns, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export function loadComplaints(): ComplaintRecord[] {
  try {
    const raw = localStorage.getItem(KEYS.complaints);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveComplaints(items: ComplaintRecord[]): void {
  try {
    localStorage.setItem(KEYS.complaints, JSON.stringify(items));
  } catch {
    // Ignore
  }
}

export function generateTicketNumber(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `SS-${num}`;
}

/**
 * Fast offline fallback parser when there is no internet connection.
 * Extracts simple destination and work keywords locally so the worker is never blocked.
 */
export function offlineParseCheckIn(text: string): {
  currentPlace: string;
  destinationPlace: string;
  workType: string;
  summary: string;
} {
  const clean = text.trim();
  const lower = clean.toLowerCase();

  let workType = 'Other';
  if (/(construct|mason|brick|building|cement|mistri|rajmistri|निर्माण|बांधकाम|নির্মাণ)/.test(lower)) {
    workType = 'Construction';
  } else if (/(factory|mill|textile|machine|plant|कारखाना|फैक्ट्री)/.test(lower)) {
    workType = 'Factory';
  } else if (/(farm|harvest|crop|field|kheti|खेती|शेती)/.test(lower)) {
    workType = 'Farming';
  } else if (/(house|clean|cook|maid|domestic|घरेलू)/.test(lower)) {
    workType = 'Household';
  } else if (/(driver|truck|load|transport|delivery)/.test(lower)) {
    workType = 'Transport';
  } else if (/(kiln|bhatta|ईंट|भट्टा)/.test(lower)) {
    workType = 'Brick Kiln';
  }

  let destinationPlace = '';
  const toMatch = clean.match(/(?:to|towards|for|जा रहा|जा रही|जाऊँगा|যাচ্ছি|जात आहे)\s+([A-Za-z\u0900-\u0D7F]{2,24})/i);
  if (toMatch?.[1]) {
    destinationPlace = toMatch[1];
  }

  let currentPlace = '';
  const fromMatch = clean.match(/(?:from|at|से|पसून|থেকে)\s+([A-Za-z\u0900-\u0D7F]{2,24})/i);
  if (fromMatch?.[1]) {
    currentPlace = fromMatch[1];
  }

  return {
    currentPlace,
    destinationPlace,
    workType,
    summary: destinationPlace
      ? `Saved offline: going to ${destinationPlace} for ${workType.toLowerCase()} work.`
      : `Saved offline: ${workType.toLowerCase()} work travel update.`,
  };
}

/**
 * Fast offline emergency triage when there is no internet connection.
 * Ensures Critical danger still shows "Call 112 now" even offline.
 */
export function offlineTriageComplaint(text: string): {
  priority: ComplaintPriority;
  category: string;
  reason: string;
  nextStep: string;
} {
  const lower = text.toLowerCase();

  const criticalWords = [
    '112',
    'bleed',
    'blood',
    'fell',
    'fall',
    'accident',
    'hurt',
    'injury',
    'injured',
    'fire',
    'beat',
    'hit',
    'violence',
    'kill',
    'threat',
    'trapped',
    'locked',
    'unconscious',
    'ambulance',
    'police',
    'child',
    'चोट',
    'खून',
    'गिर',
    'मार',
    'आग',
    'बंद',
    'खतरा',
    'রক্ত',
    'আঘাত',
    'বিপদ',
  ];

  const highWords = [
    'wage',
    'salary',
    'money',
    'pay',
    'paid',
    'unpaid',
    'food',
    'water',
    'shelter',
    'unsafe',
    'scaffolding',
    'passport',
    'aadhaar',
    'id card',
    'document',
    'evict',
    'पैसा',
    'पगार',
    'मजदूरी',
    'खाना',
    'पानी',
    'बेতন',
    'मजुरी',
  ];

  if (criticalWords.some((w) => lower.includes(w))) {
    return {
      priority: 'Critical',
      category: 'Urgent Safety / Injury',
      reason: 'Urgent safety or injury words detected (offline check).',
      nextStep: 'Call 112 now for emergency help.',
    };
  }

  if (highWords.some((w) => lower.includes(w))) {
    return {
      priority: 'High',
      category: 'Wages / Work Conditions',
      reason: 'Important pay, food, or work safety issue noted offline.',
      nextStep: 'Keep your ticket number. Call 14434 if urgent.',
    };
  }

  return {
    priority: 'Normal',
    category: 'Worker Complaint',
    reason: 'Saved offline on your phone.',
    nextStep: 'Will send automatically when internet comes back.',
  };
}

/**
 * Syncs all pending check-ins and complaints to the server when internet returns.
 * Also runs Gemini triage on offline-saved complaints once online.
 */
export async function syncPendingRecords(
  checkIns: CheckInRecord[],
  complaints: ComplaintRecord[],
  languageName: string
): Promise<{
  checkIns: CheckInRecord[];
  complaints: ComplaintRecord[];
  syncedCount: number;
}> {
  const pendingCheckIns = checkIns.filter((c) => c.syncStatus === 'pending');
  const pendingComplaints = complaints.filter((c) => c.syncStatus === 'pending');

  if (pendingCheckIns.length === 0 && pendingComplaints.length === 0) {
    return { checkIns, complaints, syncedCount: 0 };
  }

  // Enrich any non-AI-triaged pending complaints using Gemini once online
  const updatedComplaints = await Promise.all(
    complaints.map(async (item) => {
      if (item.syncStatus !== 'pending') return item;
      if (!item.aiTriaged && item.text.trim()) {
        try {
          const resp = await fetch('/api/complaint/triage', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              text: item.text,
              languageName,
            }),
          });
          if (resp.ok) {
            const data = await resp.json();
            return {
              ...item,
              priority: data.priority || item.priority,
              category: data.category || item.category,
              reason: data.reason || item.reason,
              nextStep: data.nextStep || item.nextStep,
              aiTriaged: true,
              syncStatus: 'synced' as const,
            };
          }
        } catch {
          // Keep local classification if server call fails
        }
      }
      return { ...item, syncStatus: 'synced' as const };
    })
  );

  const updatedCheckIns = checkIns.map((item) =>
    item.syncStatus === 'pending' ? { ...item, syncStatus: 'synced' as const } : item
  );

  const syncResp = await fetch('/api/sync', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      checkIns: pendingCheckIns,
      complaints: pendingComplaints,
    }),
  });

  if (!syncResp.ok) {
    throw new Error('Sync failed. Will retry automatically.');
  }

  saveCheckIns(updatedCheckIns);
  saveComplaints(updatedComplaints);

  return {
    checkIns: updatedCheckIns,
    complaints: updatedComplaints,
    syncedCount: pendingCheckIns.length + pendingComplaints.length,
  };
}
