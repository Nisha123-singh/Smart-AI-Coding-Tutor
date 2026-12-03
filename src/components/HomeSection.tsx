import { useState } from 'react';
import { ArrowRight, Code2 } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { SectionId } from '../types';

interface HomeSectionProps {
  onNavigate: (section: SectionId) => void;
}

const HERO_IMAGE_SRC = '/src/assets/images/hero_futuristic_coding_1796127890482.jpg';

export function HomeSection({ onNavigate }: HomeSectionProps) {
  const { t } = usePreferences();
  const [imageError, setImageError] = useState(false);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20 min-h-[calc(100vh-13rem)] flex items-center">
      <section className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6 reveal-up">
          {/* Website Logo & Platform Eyebrow */}
          <div className="flex items-center gap-3">
            <span className="icon-glow inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-blue-600 text-white shadow-md shrink-0">
              <Code2 className="w-5 h-5" />
            </span>
            <div>
              <div className="text-sm font-bold tracking-tight text-slate-900">{t.brand}</div>
              <div className="text-xs font-semibold tracking-wide text-sky-700">
                {t.home.eyebrow}
              </div>
            </div>
          </div>

          {/* Welcome Heading */}
          <h1
            className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
            style={{ textWrap: 'balance' }}
          >
            {t.home.title}
          </h1>

          {/* Short Introduction */}
          <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
            {t.home.subtitle}
          </p>

          {/* Primary Start Learning CTA */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="futuristic-btn-primary start-learning-glow group inline-flex items-center gap-2.5 px-7 py-3.5 text-sm sm:text-base font-semibold rounded-xl cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 focus-visible:ring-offset-2"
            >
              <span>{t.home.startLearning}</span>
              <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>

        {/* Hero Visual */}
        <div className="lg:col-span-6 flex reveal-up reveal-delay-1">
          <div className="float-card w-full rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-lg flex items-center justify-center min-h-[290px] sm:min-h-[340px] interactive-card relative">
            {!imageError ? (
              <img
                src={HERO_IMAGE_SRC}
                alt="Futuristic AI coding studio displaying Python, Java, C++, and SQL workspaces"
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full min-h-[290px] sm:min-h-[340px] bg-gradient-to-br from-[#0c1229] via-[#1b1443] to-[#0f2557] p-8 flex flex-col items-center justify-center text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-blue-500 flex items-center justify-center text-white shadow-lg">
                  <Code2 className="w-7 h-7" />
                </div>
                <p className="text-base font-semibold text-white">{t.home.fallbackTitle}</p>
                <p className="text-sm text-slate-300 max-w-xs">{t.home.fallbackDesc}</p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
