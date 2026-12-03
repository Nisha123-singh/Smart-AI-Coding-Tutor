import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Bug,
  CheckCircle2,
  Circle,
  Code2,
  Compass,
  Play,
  Trophy,
} from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { CODING_PROBLEMS } from '../data/codingProblems';
import { DEBUG_CHALLENGES } from '../data/debugChallenges';
import { QUIZ_QUESTIONS } from '../data/quizzes';
import { LANGUAGE_META, TUTORIAL_LESSONS } from '../data/tutorials';
import type { LanguageId, ProgressState, SectionId } from '../types';

interface LearningRoadmapPanelProps {
  progress: ProgressState;
  extraSolvedCount?: number;
  onNavigate: (section: SectionId) => void;
  onOpenLesson: (language: LanguageId, lessonId: string) => void;
}

const LANGUAGES: LanguageId[] = ['python', 'java', 'cpp', 'sql'];

export function LearningRoadmapPanel({
  progress,
  extraSolvedCount = 0,
  onNavigate,
  onOpenLesson,
}: LearningRoadmapPanelProps) {
  const { uiLang } = usePreferences();
  const isHi = uiLang === 'hi';

  const [focusLang, setFocusLang] = useState<LanguageId>(progress.lastVisitedLanguage || 'java');

  const roadmap = useMemo(() => {
    const meta = LANGUAGE_META[focusLang];
    const langLessons = TUTORIAL_LESSONS.filter((l) => l.language === focusLang);
    const doneLessons = langLessons.filter((l) => progress.completedLessons.includes(l.id));
    const nextLesson =
      langLessons.find((l) => !progress.completedLessons.includes(l.id)) ?? langLessons[0];
    const stage1Pct =
      langLessons.length > 0 ? Math.round((doneLessons.length / langLessons.length) * 100) : 0;

    const langQuizzes = QUIZ_QUESTIONS.filter((q) => q.language === focusLang);
    const answeredQuizzes = langQuizzes.filter((q) => progress.quizAnswers[q.id] !== undefined);
    const correctQuizzes = langQuizzes.filter(
      (q) => progress.quizAnswers[q.id] === q.correctIndex
    );
    const stage2Pct =
      langQuizzes.length > 0
        ? Math.round((correctQuizzes.length / langQuizzes.length) * 100)
        : 0;

    const totalSolvedProblems = Math.max(progress.solvedProblems.length, extraSolvedCount);
    const langDebugs = DEBUG_CHALLENGES.filter((d) => d.language === focusLang);
    const solvedLangDebugs = langDebugs.filter((d) =>
      progress.solvedDebugChallenges.includes(d.id)
    );

    // Stage 3 combines coding challenges (for Python/Java/C++) or Code Lab runs (especially SQL) + debugging challenges
    const codingTarget = focusLang === 'sql' ? 3 : 3;
    const codingDone =
      focusLang === 'sql' ? Math.min(progress.codeRuns, codingTarget) : Math.min(totalSolvedProblems, codingTarget);
    const debugTarget = Math.max(1, langDebugs.length);
    const debugDone = Math.min(solvedLangDebugs.length, debugTarget);
    const stage3Pct = Math.round(((codingDone + debugDone) / (codingTarget + debugTarget)) * 100);

    const overallRoadmapPct = Math.round((stage1Pct + stage2Pct + stage3Pct) / 3);

    return {
      meta,
      langLessons,
      doneLessons,
      nextLesson,
      stage1Pct,
      langQuizzes,
      answeredQuizzes,
      correctQuizzes,
      stage2Pct,
      codingDone,
      codingTarget,
      solvedLangDebugs,
      debugTarget,
      stage3Pct,
      overallRoadmapPct,
    };
  }, [focusLang, progress, extraSolvedCount]);

  const stages = [
    {
      id: 'stage-1',
      step: '01',
      title: isHi ? `${roadmap.meta.name} की नींव (पाठ)` : `${roadmap.meta.name} Foundations`,
      subtitle:
        roadmap.doneLessons.length === roadmap.langLessons.length
          ? isHi
            ? `सभी ${roadmap.langLessons.length} पाठ पूरे हो चुके हैं`
            : `All ${roadmap.langLessons.length} guided lessons completed`
          : isHi
            ? `अगला पाठ: ${roadmap.nextLesson.number} · ${roadmap.nextLesson.title}`
            : `Next up: Lesson ${roadmap.nextLesson.number} · ${roadmap.nextLesson.title}`,
      progressLabel: `${roadmap.doneLessons.length}/${roadmap.langLessons.length} ${isHi ? 'पाठ' : 'lessons'}`,
      pct: roadmap.stage1Pct,
      xpReward: '+50 XP / lesson',
      completed: roadmap.stage1Pct === 100,
      inProgress: roadmap.stage1Pct > 0 && roadmap.stage1Pct < 100,
      actions: [
        {
          label:
            roadmap.stage1Pct === 100
              ? isHi
                ? 'पाठ दोहराएं'
                : 'Review Lessons'
              : isHi
                ? 'पाठ खोलें'
                : 'Continue Lesson',
          primary: true,
          icon: BookOpen,
          onClick: () => onOpenLesson(focusLang, roadmap.nextLesson.id),
        },
      ],
    },
    {
      id: 'stage-2',
      step: '02',
      title: isHi ? 'थ्योरी और क्विज़ अभ्यास' : 'Core Concepts & Quiz Check',
      subtitle: isHi
        ? `${roadmap.answeredQuizzes.length}/${roadmap.langQuizzes.length} प्रश्न हल · ${roadmap.correctQuizzes.length} सही`
        : `${roadmap.answeredQuizzes.length}/${roadmap.langQuizzes.length} answered · ${roadmap.correctQuizzes.length} correct`,
      progressLabel: `${roadmap.correctQuizzes.length}/${roadmap.langQuizzes.length} ${isHi ? 'सही' : 'mastered'}`,
      pct: roadmap.stage2Pct,
      xpReward: '+20 XP / answer',
      completed: roadmap.stage2Pct === 100,
      inProgress: roadmap.answeredQuizzes.length > 0 && roadmap.stage2Pct < 100,
      actions: [
        {
          label: isHi ? 'थ्योरी पढ़ें' : 'Read Theory',
          primary: false,
          icon: BookOpen,
          onClick: () => onNavigate('theory'),
        },
        {
          label: isHi ? 'क्विज़ अभ्यास' : 'Practice Quiz',
          primary: true,
          icon: CheckCircle2,
          onClick: () => onNavigate('practice'),
        },
      ],
    },
    {
      id: 'stage-3',
      step: '03',
      title: isHi ? 'कोडिंग और डीबगिंग अभ्यास' : 'Hands-On Coding & Debugging',
      subtitle:
        focusLang === 'sql'
          ? isHi
            ? `कोड लैब में क्वेरी चलाएं (${roadmap.codingDone}/${roadmap.codingTarget}) और डीबगर चुनौती हल करें`
            : `Run SQL queries in Code Lab (${roadmap.codingDone}/${roadmap.codingTarget}) & fix debug bugs`
          : isHi
            ? `कोडिंग चुनौतियाँ (${roadmap.codingDone}/${roadmap.codingTarget}) और ${roadmap.meta.name} डीबगर (${roadmap.solvedLangDebugs.length}/${roadmap.debugTarget})`
            : `Solve ${CODING_PROBLEMS.length > 0 ? `${roadmap.codingDone}/${roadmap.codingTarget} coding problems` : 'problems'} & ${roadmap.solvedLangDebugs.length}/${roadmap.debugTarget} debug bug(s)`,
      progressLabel: `${roadmap.stage3Pct}% ${isHi ? 'पूर्ण' : 'complete'}`,
      pct: roadmap.stage3Pct,
      xpReward: '+100 XP / solve',
      completed: roadmap.stage3Pct === 100,
      inProgress: roadmap.stage3Pct > 0 && roadmap.stage3Pct < 100,
      actions: [
        ...(focusLang !== 'sql'
          ? [
              {
                label: isHi ? 'कोडिंग प्रैक्टिस' : 'Solve Problems',
                primary: true,
                icon: Code2,
                onClick: () => onNavigate('coding-practice'),
              },
            ]
          : [
              {
                label: isHi ? 'कोड लैब खोलें' : 'Open Code Lab',
                primary: true,
                icon: Play,
                onClick: () => onNavigate('lab'),
              },
            ]),
        {
          label: isHi ? 'कोड डीबगर' : 'Debug Code',
          primary: false,
          icon: Bug,
          onClick: () => onNavigate('debugger'),
        },
      ],
    },
    {
      id: 'stage-4',
      step: '04',
      title: isHi ? `${roadmap.meta.name} मास्टरी मील का पत्थर` : `${roadmap.meta.name} Track Mastery`,
      subtitle:
        roadmap.overallRoadmapPct === 100
          ? isHi
            ? `बधाई! आपने ${roadmap.meta.name} रोडमैप सफलतापूर्वक पूरा कर लिया है।`
            : `Awesome! You completed the ${roadmap.meta.name} learning roadmap.`
          : isHi
            ? `${roadmap.meta.name} रोडमैप पूर्ण करने के लिए ऊपर के चरण पूरे करें।`
            : `Finish all stages above to achieve 100% ${roadmap.meta.name} roadmap mastery.`,
      progressLabel: `${roadmap.overallRoadmapPct}% ${isHi ? 'रोडमैप' : 'roadmap'}`,
      pct: roadmap.overallRoadmapPct,
      xpReward: '+75 XP badge',
      completed: roadmap.overallRoadmapPct === 100,
      inProgress: roadmap.overallRoadmapPct > 0 && roadmap.overallRoadmapPct < 100,
      actions: [
        {
          label: isHi ? 'कोड लैब में अभ्यास' : 'Experiment in Code Lab',
          primary: roadmap.overallRoadmapPct === 100,
          icon: Play,
          onClick: () => onNavigate('lab'),
        },
      ],
    },
  ];

  const activeRecommendedId =
    stages.find((s) => !s.completed)?.id ?? stages[stages.length - 1].id;

  return (
    <section
      aria-label={isHi ? 'व्यक्तिगत लर्निंग रोडमैप' : 'Personalized Learning Roadmap'}
      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs font-semibold text-sky-700">
            <Compass className="w-4 h-4 shrink-0" />
            <span>
              {isHi ? 'आपकी प्रगति के अनुसार अनुशंसित' : 'Tailored to your real progress'}
            </span>
          </div>
          <h2 className="text-lg sm:text-xl font-bold text-slate-900">
            {isHi ? 'व्यक्तिगत लर्निंग रोडमैप' : 'Personalized Learning Roadmap'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600">
            {isHi
              ? 'अपनी चुनी हुई भाषा के लिए चरण-दर-चरण रास्ता और अगला सुझाया गया कदम देखें।'
              : 'Follow your step-by-step path from core syntax to quizzes, debugging, and coding mastery.'}
          </p>
        </div>

        {/* Language Track Selector */}
        <div
          role="tablist"
          aria-label={isHi ? 'रोडमैप भाषा चुनें' : 'Select roadmap language'}
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl self-start"
        >
          {LANGUAGES.map((lang) => {
            const isSelected = focusLang === lang;
            const isLastVisited = progress.lastVisitedLanguage === lang;
            return (
              <button
                key={lang}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFocusLang(lang)}
                className={`interactive-btn px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 cursor-pointer ${
                  isSelected
                    ? 'bg-white text-slate-900 shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {LANGUAGE_META[lang].name}
                {isLastVisited ? (isHi ? ' ★' : ' •') : ''}
              </button>
            );
          })}
        </div>
      </div>

      {/* Roadmap Stages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {stages.map((stage) => {
          const isRecommended = stage.id === activeRecommendedId && !stage.completed;
          return (
            <div
              key={stage.id}
              className={`interactive-card rounded-2xl border p-5 flex flex-col justify-between gap-4 ${
                stage.completed
                  ? 'bg-emerald-50/70 border-emerald-200'
                  : isRecommended
                    ? 'bg-sky-50/60 border-sky-300'
                    : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {stage.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    ) : stage.id === 'stage-4' ? (
                      <Trophy className="w-5 h-5 text-amber-500 shrink-0" />
                    ) : (
                      <Circle
                        className={`w-5 h-5 shrink-0 ${
                          isRecommended ? 'text-sky-600' : 'text-slate-400'
                        }`}
                      />
                    )}
                    <div className="min-w-0">
                      <div className="text-[11px] font-mono font-semibold text-slate-500">
                        {isHi ? `चरण ${stage.step}` : `Step ${stage.step}`} · {stage.xpReward}
                      </div>
                      <h3 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                        {stage.title}
                      </h3>
                    </div>
                  </div>

                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      stage.completed
                        ? 'text-emerald-700'
                        : isRecommended
                          ? 'text-sky-700'
                          : 'text-slate-500'
                    }`}
                  >
                    {stage.completed
                      ? isHi
                        ? 'पूर्ण'
                        : 'Done'
                      : isRecommended
                        ? isHi
                          ? 'अगला कदम'
                          : 'Next Up'
                        : isHi
                          ? 'प्रतीक्षित'
                          : 'Queued'}
                  </span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                  {stage.subtitle}
                </p>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-slate-600">
                    <span>{stage.progressLabel}</span>
                    <span className="font-semibold tabular-nums">{stage.pct}%</span>
                  </div>
                  <div className="h-2 w-full bg-slate-200/80 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${
                        stage.completed ? 'bg-emerald-500' : 'futuristic-progress-fill'
                      }`}
                      style={{ width: `${stage.pct}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                {stage.actions.map((action) => {
                  const Icon = action.icon;
                  return (
                    <button
                      key={action.label}
                      type="button"
                      onClick={action.onClick}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl cursor-pointer whitespace-nowrap ${
                        action.primary
                          ? 'futuristic-btn-primary'
                          : 'interactive-btn bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5 shrink-0" />
                      <span>{action.label}</span>
                      {action.primary && <ArrowRight className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
