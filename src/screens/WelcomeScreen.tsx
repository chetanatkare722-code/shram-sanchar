import { Check, Mic, MicOff, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ListenButton } from '../components/ListenButton';
import { LANGUAGES } from '../data/languages';
import { LanguageCode, LanguageOption } from '../types';
import {
  isSpeechRecognitionSupported,
  matchSpokenLanguage,
  speakText,
  startVoiceListening,
} from '../utils/speech';

interface WelcomeScreenProps {
  selectedLang: LanguageOption;
  onSelectLanguage: (code: LanguageCode, goHome?: boolean) => void;
}

export function WelcomeScreen({ selectedLang, onSelectLanguage }: WelcomeScreenProps) {
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const speechSupported = isSpeechRecognitionSupported();
  const t = selectedLang.strings;

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const handleVoiceChoose = () => {
    if (listening) {
      stopRef.current?.();
      setListening(false);
      return;
    }

    setVoiceMessage('');
    setListening(true);

    stopRef.current = startVoiceListening({
      lang: 'en-IN',
      onResult: (transcript) => {
        const matched = matchSpokenLanguage(transcript);
        if (matched) {
          const matchedOption = LANGUAGES.find((l) => l.code === matched);
          setVoiceMessage(`Selected: ${matchedOption?.nativeName || matched}`);
          if (matchedOption) {
            speakText(matchedOption.strings.homeGreeting, matchedOption.speechLang);
          }
          onSelectLanguage(matched, true);
        } else {
          setVoiceMessage(`Heard "${transcript}". Please tap your language button below.`);
        }
      },
      onError: (msg) => {
        setVoiceMessage(msg);
      },
      onEnd: () => {
        setListening(false);
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Hero Voice Selection Banner */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-8 shadow-sm">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <p className="text-xs font-semibold tracking-wide text-blue-700">
              Shram Sanchar · Worker Travel & Support
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
              {t.welcomeTitle}
            </h1>
            <p className="text-base text-slate-700 leading-relaxed max-w-xl">
              {t.welcomeSub}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <ListenButton
                textToRead={`${t.welcomeTitle}. ${t.welcomeSub} ${t.privacyNote}`}
                speechLang={selectedLang.speechLang}
                listenLabel={t.listenBtn}
                stopLabel={t.stopListenBtn}
              />
            </div>
          </div>

          <div className="lg:col-span-5 flex flex-col gap-3">
            <button
              type="button"
              onClick={handleVoiceChoose}
              className={`w-full min-h-[72px] px-5 py-4 rounded-2xl flex items-center justify-center gap-3 text-base font-bold transition-colors active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                listening
                  ? 'bg-red-700 text-white hover:bg-red-800'
                  : 'bg-blue-700 text-white hover:bg-blue-800'
              }`}
            >
              {listening ? (
                <MicOff className="w-6 h-6 shrink-0" />
              ) : (
                <Mic className="w-6 h-6 shrink-0" />
              )}
              <span>{listening ? t.listeningNow : t.speakLangBtn}</span>
            </button>

            {!speechSupported && (
              <p className="text-xs text-slate-600 text-center">
                Demo mode note: Browser voice mic is not available here. Tap any language button below.
              </p>
            )}

            {voiceMessage && (
              <p
                className="text-sm font-medium text-slate-800 bg-slate-100 rounded-xl px-4 py-2.5 text-center"
                role="status"
              >
                {voiceMessage}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Large High-Contrast Language Grid */}
      <section aria-label="Language options">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {LANGUAGES.map((lang) => {
            const isSelected = lang.code === selectedLang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => {
                  speakText(lang.strings.homeGreeting, lang.speechLang);
                  onSelectLanguage(lang.code, true);
                }}
                className={`min-h-[72px] p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                  isSelected
                    ? 'border-blue-700 bg-blue-50 text-slate-950'
                    : 'border-slate-300 bg-white text-slate-900 hover:bg-slate-50'
                }`}
              >
                <div>
                  <p className="text-xl font-bold leading-snug">{lang.nativeName}</p>
                  <p className="text-sm text-slate-600 mt-0.5">{lang.englishName}</p>
                </div>
                {isSelected && (
                  <span className="w-9 h-9 rounded-xl bg-blue-700 text-white flex items-center justify-center shrink-0">
                    <Check className="w-5 h-5" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Privacy Promise */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 flex items-start gap-3">
        <ShieldCheck className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
        <p className="text-sm text-slate-700 leading-relaxed">{t.privacyNote}</p>
      </section>
    </div>
  );
}
