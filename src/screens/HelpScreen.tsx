import { PhoneCall, ShieldCheck } from 'lucide-react';
import { ListenButton } from '../components/ListenButton';
import { GOVERNMENT_HELPLINES, OFFLINE_HELP_TOPICS } from '../data/helpContent';
import { LanguageOption } from '../types';

interface HelpScreenProps {
  lang: LanguageOption;
}

export function HelpScreen({ lang }: HelpScreenProps) {
  const t = lang.strings;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">
            {t.helpTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-1">{t.helpSub}</p>
        </div>
        <ListenButton
          textToRead={`${t.helpTitle}. ${t.helpSub}. Emergency number 112. Shramik Helpline 14434.`}
          speechLang={lang.speechLang}
          listenLabel={t.listenBtn}
          stopLabel={t.stopListenBtn}
        />
      </div>

      {/* Government Helplines (1-Tap Call) */}
      <section className="space-y-3" aria-label="Government helpline numbers">
        <h2 className="text-lg font-bold text-slate-900">
          Free Helpline Numbers
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {GOVERNMENT_HELPLINES.map((line) => (
            <div
              key={line.number}
              className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 ${
                line.urgent
                  ? 'border-red-300 bg-red-50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="space-y-1">
                <p
                  className={`text-2xl font-bold font-mono tabular-nums ${
                    line.urgent ? 'text-red-900' : 'text-slate-950'
                  }`}
                >
                  {line.number}
                </p>
                <p className="text-base font-bold text-slate-900">{line.name}</p>
                <p className="text-sm text-slate-700 leading-snug">{line.whenToCall}</p>
              </div>

              <a
                href={`tel:${line.number}`}
                className={`inline-flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap ${
                  line.urgent
                    ? 'bg-red-700 text-white hover:bg-red-800'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                <PhoneCall className="w-4 h-4 shrink-0" />
                <span>Call {line.number}</span>
              </a>
            </div>
          ))}
        </div>
      </section>

      {/* Saved Offline Rights & Answers */}
      <section className="space-y-3" aria-label="Worker rights">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <h2 className="text-lg font-bold text-slate-900">
            Simple Answers About Your Rights (Saved Offline)
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {OFFLINE_HELP_TOPICS.map((topic) => (
            <article
              key={topic.id}
              className="rounded-3xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <h3 className="text-lg font-bold text-slate-900">{topic.title}</h3>
                <ListenButton
                  textToRead={`${topic.title}. ${topic.shortAnswer} ${topic.points.join(' ')}`}
                  speechLang={lang.speechLang}
                  listenLabel={t.listenBtn}
                  stopLabel={t.stopListenBtn}
                />
              </div>
              <p className="text-base font-medium text-slate-800">
                {topic.shortAnswer}
              </p>
              <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
                {topic.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
