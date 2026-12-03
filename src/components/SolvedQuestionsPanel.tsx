import { useMemo } from 'react';
import { ArrowRight, Bug, CheckCircle2, Code2, Sparkles } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import { CODING_PROBLEMS } from '../data/codingProblems';
import { DEBUG_CHALLENGES } from '../data/debugChallenges';
import { LANGUAGE_META } from '../data/tutorials';
import type { ProgressState, SectionId } from '../types';

interface SolvedQuestionsPanelProps {
  progress: ProgressState;
  extraSolvedIds?: string[];
  onNavigate: (section: SectionId) => void;
}

export function SolvedQuestionsPanel({
  progress,
  extraSolvedIds = [],
  onNavigate,
}: SolvedQuestionsPanelProps) {
  const { uiLang } = usePreferences();
  const isHi = uiLang === 'hi';

  const solvedProblemItems = useMemo(() => {
    const idSet = new Set([...(progress.solvedProblems ?? []), ...extraSolvedIds]);
    return CODING_PROBLEMS.filter((p) => idSet.has(p.id));
  }, [progress.solvedProblems, extraSolvedIds]);

  const solvedDebugItems = useMemo(() => {
    const idSet = new Set(progress.solvedDebugChallenges ?? []);
    return DEBUG_CHALLENGES.filter((d) => idSet.has(d.id));
  }, [progress.solvedDebugChallenges]);

  const nextUnsolvedProblem = useMemo(() => {
    const idSet = new Set(solvedProblemItems.map((p) => p.id));
    return CODING_PROBLEMS.find((p) => !idSet.has(p.id)) ?? CODING_PROBLEMS[0];
  }, [solvedProblemItems]);

  return (
    <section
      aria-label={isHi ? 'हल किए गए कोडिंग प्रश्न' : 'Solved Coding & Debug Questions'}
      className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Code2 className="w-4 h-4 text-sky-600 shrink-0" />
            <h2>{isHi ? 'हल किए गए प्रश्न और चुनौतियाँ' : 'Solved Questions & Challenges'}</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-600">
            {isHi
              ? `कोडिंग प्रैक्टिस (${solvedProblemItems.length}/${CODING_PROBLEMS.length}) · डीबगिंग चुनौतियाँ (${solvedDebugItems.length}/${DEBUG_CHALLENGES.length})`
              : `Coding Practice (${solvedProblemItems.length}/${CODING_PROBLEMS.length}) · Debugging Challenges (${solvedDebugItems.length}/${DEBUG_CHALLENGES.length})`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onNavigate('coding-practice')}
            className="futuristic-btn-primary inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            <span>{isHi ? 'कोडिंग प्रैक्टिस खोलें' : 'Solve More Questions'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('debugger')}
            className="interactive-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Bug className="w-3.5 h-3.5 text-sky-600" />
            <span>{isHi ? 'कोड डीबगर' : 'Code Debugger'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Solved Coding Practice Questions */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>{isHi ? 'कोडिंग प्रैक्टिस प्रश्न' : 'Coding Practice Questions'}</span>
            <span className="tabular-nums text-emerald-700">
              {solvedProblemItems.length}/{CODING_PROBLEMS.length}
            </span>
          </div>

          {solvedProblemItems.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">
                {isHi
                  ? 'अभी तक कोई कोडिंग प्रश्न हल नहीं हुआ है। नीचे दिए गए सुझाव से शुरुआत करें:'
                  : 'No coding questions solved yet. Recommended first challenge:'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('coding-practice')}
                className="interactive-btn inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-sky-300 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5 text-sky-600" />
                <span>
                  {nextUnsolvedProblem.number}. {nextUnsolvedProblem.title}
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {solvedProblemItems.map((problem) => (
                <button
                  key={problem.id}
                  type="button"
                  onClick={() => onNavigate('coding-practice')}
                  className="interactive-card w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-sky-300 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {problem.number}. {problem.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {problem.topic} · {problem.difficulty} · +100 XP
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Solved Debugging Challenges */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
            <span>{isHi ? 'हल की गई डीबगिंग चुनौतियाँ' : 'Solved Debugging Challenges'}</span>
            <span className="tabular-nums text-emerald-700">
              {solvedDebugItems.length}/{DEBUG_CHALLENGES.length}
            </span>
          </div>

          {solvedDebugItems.length === 0 ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <p className="text-xs sm:text-sm text-slate-600">
                {isHi
                  ? 'अभी तक कोई डीबगिंग चुनौती पूरी नहीं हुई है। कोड डीबगर में बग ठीक करें और +60 XP कमाएं।'
                  : 'No debugging challenges solved yet. Fix buggy code in Code Debugger to earn +60 XP per challenge.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('debugger')}
                className="interactive-btn inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:border-sky-300 text-xs font-semibold text-slate-800 cursor-pointer"
              >
                <Bug className="w-3.5 h-3.5 text-sky-600" />
                <span>{isHi ? 'डीबगिंग शुरू करें' : 'Try a Debug Challenge'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {solvedDebugItems.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => onNavigate('debugger')}
                  className="interactive-card w-full text-left p-3 rounded-xl border border-slate-200 bg-slate-50 hover:border-sky-300 flex items-center justify-between gap-3 cursor-pointer"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-sm font-semibold text-slate-900 truncate">{ch.title}</div>
                    <div className="text-xs text-slate-500">
                      {LANGUAGE_META[ch.language].name} · +60 XP
                    </div>
                  </div>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
