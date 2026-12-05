import { CheckInRecord, ComplaintRecord, HelplineNumber, HelpTopic } from '../types';

/**
 * Offline-ready worker rights answers written in very simple, clear English.
 */
export const OFFLINE_HELP_TOPICS: HelpTopic[] = [
  {
    id: 'wages',
    title: 'Your Wages & Pay',
    shortAnswer: 'You must get full, fair wages on time. Nobody can cut your pay unfairly.',
    points: [
      'You have the right to at least the state minimum wage.',
      'Ask for your daily attendance note or wage slip on paper or phone.',
      'If a contractor refuses to pay, call 14434 (Shramik Helpline) or file a complaint here.',
    ],
  },
  {
    id: 'safety',
    title: 'Safety at Work',
    shortAnswer: 'Your employer must give free safety gear like helmet, gloves, and boots.',
    points: [
      'Never work on broken ladders or risky heights without safety belts.',
      'If you get hurt at work, the employer must pay for your hospital care.',
      'If there is serious danger or injury right now, stop work and call 112.',
    ],
  },
  {
    id: 'documents',
    title: 'Freedom & Your IDs',
    shortAnswer: 'No contractor can keep your ID card, phone, or force you to stay.',
    points: [
      'Keep your own documents and phone with you always.',
      'You are free to leave a job and return home anytime.',
      'If someone locks you in or threatens you, call 112 immediately.',
    ],
  },
  {
    id: 'ration',
    title: 'Food, Water & Shelter',
    shortAnswer: 'Clean drinking water and a safe toilet must be free at every worksite.',
    points: [
      'Under One Nation One Ration Card, you can collect subsidized grain in a new state.',
      'Report missing water, food, or unsafe shelter using the Complaint button.',
    ],
  },
];

export const GOVERNMENT_HELPLINES: HelplineNumber[] = [
  {
    number: '112',
    name: 'Emergency (Police / Ambulance / Fire)',
    whenToCall: 'Call right away for injury, threat, violence, or danger.',
    urgent: true,
  },
  {
    number: '14434',
    name: 'Shramik Helpline',
    whenToCall: 'For unpaid wages, contractor trouble, or migrant worker help.',
  },
  {
    number: '15100',
    name: 'Free Legal Aid (NALSA)',
    whenToCall: 'Free lawyer and legal advice for workers.',
  },
  {
    number: '1098',
    name: 'Childline',
    whenToCall: 'If any child is in danger or forced to work.',
  },
  {
    number: '181',
    name: 'Women Helpline',
    whenToCall: 'For any woman facing harassment, threat, or abuse.',
  },
];

/**
 * Sample mock data for the Admin Demo View.
 * Clearly labeled "Demo mode" in the UI and combined with real device records.
 */
export const DEMO_ADMIN_CHECKINS: CheckInRecord[] = [
  {
    id: 'demo-ci-1',
    rawText: 'Going from Gaya to Surat for textile factory work',
    currentPlace: 'Gaya, Bihar',
    destinationPlace: 'Surat, Gujarat',
    workType: 'Factory',
    summary: 'Traveling from Gaya to Surat for factory work.',
    language: 'hi',
    approxLocation: {
      latRounded: 21.17,
      lngRounded: 72.83,
      label: '21.17, 72.83 (~1 km)',
      capturedAt: '2026-12-03T07:10:00.000Z',
    },
    createdAt: '2026-12-03T07:10:00.000Z',
    syncStatus: 'synced',
    aiParsed: true,
  },
  {
    id: 'demo-ci-2',
    rawText: 'Moving to Bengaluru for metro construction work',
    currentPlace: 'Balangir, Odisha',
    destinationPlace: 'Bengaluru, Karnataka',
    workType: 'Construction',
    summary: 'Traveling from Balangir to Bengaluru for construction work.',
    language: 'or',
    createdAt: '2026-12-03T06:40:00.000Z',
    syncStatus: 'synced',
    aiParsed: true,
  },
  {
    id: 'demo-ci-3',
    rawText: 'Reached Nashik farm for grape harvest',
    currentPlace: 'Dhule, Maharashtra',
    destinationPlace: 'Nashik, Maharashtra',
    workType: 'Farming',
    summary: 'Working at Nashik farm.',
    language: 'mr',
    approxLocation: {
      latRounded: 19.99,
      lngRounded: 73.79,
      label: '19.99, 73.79 (~1 km)',
      capturedAt: '2026-12-02T14:20:00.000Z',
    },
    createdAt: '2026-12-02T14:20:00.000Z',
    syncStatus: 'synced',
    aiParsed: true,
  },
];

export const DEMO_ADMIN_COMPLAINTS: ComplaintRecord[] = [
  {
    id: 'demo-cp-1',
    ticketNumber: 'SS-9104',
    text: 'Worker fell from scaffolding at construction site, leg bleeding badly, contractor not calling ambulance.',
    priority: 'Critical',
    category: 'Injury / Emergency',
    reason: 'Serious workplace fall with active bleeding and no medical help.',
    nextStep: 'Call 112 now for emergency help.',
    approxLocation: {
      latRounded: 28.46,
      lngRounded: 77.03,
      label: '28.46, 77.03 (~1 km)',
      capturedAt: '2026-12-03T08:05:00.000Z',
    },
    language: 'hi',
    createdAt: '2026-12-03T08:05:00.000Z',
    syncStatus: 'synced',
    aiTriaged: true,
    isDemoSample: true,
  },
  {
    id: 'demo-cp-2',
    ticketNumber: 'SS-8832',
    text: 'Contractor has not paid 3 weeks of wages for 8 brick kiln workers and is holding our ration cards.',
    priority: 'High',
    category: 'Unpaid Wages',
    reason: 'Three weeks of unpaid wages and withheld documents.',
    nextStep: 'Call 14434 Shramik Helpline and keep this ticket number.',
    approxLocation: {
      latRounded: 23.02,
      lngRounded: 72.57,
      label: '23.02, 72.57 (~1 km)',
      capturedAt: '2026-12-03T05:30:00.000Z',
    },
    language: 'hinglish',
    createdAt: '2026-12-03T05:30:00.000Z',
    syncStatus: 'synced',
    aiTriaged: true,
    isDemoSample: true,
  },
  {
    id: 'demo-cp-3',
    ticketNumber: 'SS-8410',
    text: 'Drinking water tap near worker camp has been broken since yesterday.',
    priority: 'Normal',
    category: 'Camp Water Issue',
    reason: 'Drinking water repair needed at worker housing.',
    nextStep: 'Share ticket number with site supervisor or local helpline.',
    language: 'bn',
    createdAt: '2026-12-02T17:15:00.000Z',
    syncStatus: 'synced',
    aiTriaged: true,
    isDemoSample: true,
  },
];

export const WORK_TYPES = [
  'Construction',
  'Factory',
  'Farming',
  'Household',
  'Transport',
  'Brick Kiln',
  'Shop / Hotel',
  'Other',
];
