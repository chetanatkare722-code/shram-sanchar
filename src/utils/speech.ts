import { LANGUAGES } from '../data/languages';
import { LanguageCode } from '../types';

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
    length: number;
  };
}

interface SpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionClass(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionClass() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

/**
 * Starts browser voice recognition for the given BCP-47 language code.
 * Returns a stop function so the user can cancel anytime.
 */
export function startVoiceListening(options: {
  lang: string;
  onResult: (transcript: string) => void;
  onError: (message: string) => void;
  onEnd: () => void;
}): () => void {
  const RecognitionClass = getSpeechRecognitionClass();
  if (!RecognitionClass) {
    options.onError('Voice typing is not supported in this browser. You can type or tap a sample.');
    options.onEnd();
    return () => {};
  }

  const recognition = new RecognitionClass();
  recognition.lang = options.lang;
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let finished = false;

  recognition.onresult = (event: SpeechRecognitionResultEvent) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
    if (transcript) {
      options.onResult(transcript);
    } else {
      options.onError('No speech heard. Please try again or type.');
    }
  };

  recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
    if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
      options.onError('Microphone permission is blocked. Please allow mic or type instead.');
    } else if (event.error === 'no-speech') {
      options.onError('No voice heard. Please tap the mic and speak clearly.');
    } else if (event.error === 'network') {
      options.onError('Browser voice needs internet. You can still type offline.');
    } else {
      options.onError('Could not hear clearly. Please try again or type.');
    }
  };

  recognition.onend = () => {
    if (!finished) {
      finished = true;
      options.onEnd();
    }
  };

  try {
    recognition.start();
  } catch {
    options.onError('Could not start microphone. Please type or tap a sample.');
    options.onEnd();
  }

  return () => {
    if (!finished) {
      finished = true;
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors if already ended
      }
      options.onEnd();
    }
  };
}

/**
 * Speaks simple text aloud using browser SpeechSynthesis.
 */
export function speakText(
  text: string,
  speechLang: string,
  onDone?: () => void
): void {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    onDone?.();
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang;
    utterance.rate = 0.92; // Slightly slower for clear listening

    const voices = window.speechSynthesis.getVoices();
    const exactMatch = voices.find((v) =>
      v.lang.toLowerCase().startsWith(speechLang.toLowerCase())
    );
    const langPrefix = speechLang.split('-')[0].toLowerCase();
    const prefixMatch = voices.find((v) =>
      v.lang.toLowerCase().startsWith(langPrefix)
    );
    const indianEnglish = voices.find((v) => v.lang.toLowerCase() === 'en-in');

    if (exactMatch) {
      utterance.voice = exactMatch;
    } else if (prefixMatch) {
      utterance.voice = prefixMatch;
    } else if (indianEnglish) {
      utterance.voice = indianEnglish;
    }

    utterance.onend = () => onDone?.();
    utterance.onerror = () => onDone?.();
    window.speechSynthesis.speak(utterance);
  } catch {
    onDone?.();
  }
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

/**
 * Matches a spoken language name (e.g., "Hindi", "தமிழ்", "Bangla") to a LanguageCode.
 */
export function matchSpokenLanguage(spokenText: string): LanguageCode | null {
  const normalized = spokenText.trim().toLowerCase();
  if (!normalized) return null;

  for (const lang of LANGUAGES) {
    if (
      normalized.includes(lang.englishName.toLowerCase()) ||
      normalized.includes(lang.nativeName.toLowerCase()) ||
      lang.voiceKeywords.some((kw) => normalized.includes(kw.toLowerCase()))
    ) {
      return lang.code;
    }
  }
  return null;
}
