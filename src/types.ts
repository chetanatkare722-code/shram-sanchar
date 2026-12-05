/**
 * Supported language codes for Shram Sanchar.
 * Covers Simple English, Hinglish, and 11 major Indian languages.
 */
export type LanguageCode =
  | 'en'
  | 'hinglish'
  | 'hi'
  | 'bn'
  | 'mr'
  | 'te'
  | 'ta'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'or'
  | 'pa'
  | 'as';

export type Screen = 'welcome' | 'home' | 'checkin' | 'complaint' | 'help' | 'admin';

export type ComplaintPriority = 'Critical' | 'High' | 'Normal';

export type SyncStatus = 'synced' | 'pending';

/**
 * Rounded approximate location (~1 km precision).
 * Exact GPS coordinates are never stored.
 */
export interface ApproxLocation {
  latRounded: number;
  lngRounded: number;
  label: string;
  capturedAt: string;
}

export interface CheckInRecord {
  id: string;
  rawText: string;
  currentPlace: string;
  destinationPlace: string;
  workType: string;
  summary: string;
  language: LanguageCode;
  approxLocation?: ApproxLocation;
  createdAt: string;
  syncStatus: SyncStatus;
  aiParsed: boolean;
}

export interface ComplaintRecord {
  id: string;
  ticketNumber: string;
  text: string;
  priority: ComplaintPriority;
  category: string;
  reason: string;
  nextStep: string;
  photoDataUrl?: string;
  approxLocation?: ApproxLocation;
  language: LanguageCode;
  createdAt: string;
  syncStatus: SyncStatus;
  aiTriaged: boolean;
  isDemoSample?: boolean;
}

export interface LanguageStrings {
  welcomeTitle: string;
  welcomeSub: string;
  speakLangBtn: string;
  homeGreeting: string;
  homeSub: string;
  btnCheckIn: string;
  btnCheckInSub: string;
  btnComplaint: string;
  btnComplaintSub: string;
  btnHelp: string;
  btnHelpSub: string;
  listenBtn: string;
  stopListenBtn: string;
  tapAndSpeak: string;
  listeningNow: string;
  checkInTitle: string;
  checkInHint: string;
  fromPlace: string;
  toPlace: string;
  workTypeLabel: string;
  understandBtn: string;
  saveCheckInBtn: string;
  complaintTitle: string;
  complaintHint: string;
  addPhotoBtn: string;
  submitComplaintBtn: string;
  call112Title: string;
  call112Sub: string;
  ticketLabel: string;
  helpTitle: string;
  helpSub: string;
  offlineSavedNote: string;
  privacyNote: string;
  locationOffLabel: string;
  locationTurnOnBtn: string;
}

export interface LanguageOption {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  speechLang: string;
  voiceKeywords: string[];
  strings: LanguageStrings;
}

export interface HelpTopic {
  id: string;
  title: string;
  shortAnswer: string;
  points: string[];
}

export interface HelplineNumber {
  number: string;
  name: string;
  whenToCall: string;
  urgent?: boolean;
}
