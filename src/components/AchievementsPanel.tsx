import { useMemo } from 'react';
import { Award, CheckCircle2, History, Lock, Trophy } from 'lucide-react';
import { usePreferences } from '../context/PreferencesContext';
import type { ProgressState } from '../types';
import { computeAchievements } from '../utils/achievements';

interface AchievementsPanelProps {
  progress: ProgressState;
  extraSolvedCount?: number;
}

function formatUnlockDate(iso?: string): string {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

export function AchievementsPanel({ progress, extraSolvedCount = 0 }: AchievementsPanelProps) {
  const { t, uiLang } = usePreferences();

  const badges = useMemo(
    () => computeAchievements(progress, extraSolvedCount, uiLang),
    [progress, extraSolvedCount, uiLang]
  );

  const unlockedBadges = useMemo(() => badges.filter((b) => b.unlocked), [badges]);
  const unlockedHistory = useMemo(
    () =>
      [...unlockedBadges].sort((a, b) =>
        (b.unlockedAt ?? '').localeCompare(a.unlockedAt ?? '')
      ),
    [unlockedBadges]
  );

  return (
    <section aria-label={t.student.achievementsTitle} className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2 text-lg font-bold text-slate-900">
              <Trophy className="w-5 h-5 text-sky-600" />
              <h2>{t.student.achievementsTitle}</h2>
            </div>
            <p className="text-xs text-slate-600">{t.dashboard.achievementsSubtitle}</p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900 self-start sm:self-auto">
            <Award className="w-4 h-4 text-sky-600" />
            <span>
              {t.student.badgesEarnedCounter}:{' '}
              <span className="tabular-nums">
                {unlockedBadges.length}/{badges.length}
              </span>
            </span>
          </div>
        </div>

        {/* Badge Cards Grid — unlock strictly via real progress, never by click */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {badges.map((badge) => {
            const pct = Math.min(100, Math.round((badge.current / Math.max(1, badge.target)) * 100));
            return (
              <div
                key={badge.id}
                className={`interactive-card p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                  badge.unlocked
                    ? 'badge-unlocked-anim bg-emerald-50 border-emerald-200 shadow-sm'
                    : 'bg-slate-50 border-slate-200 opacity-85'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`p-2 rounded-xl border ${
                        badge.unlocked
                          ? 'bg-white border-emerald-200 text-emerald-700'
                          : 'bg-white border-slate-200 text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <Lock className="w-4 h-4" />
                      )}
                    </div>
                    <span
                      className={`text-[11px] font-bold ${
                        badge.unlocked ? 'text-emerald-700' : 'text-slate-500'
                      }`}
                    >
                      {badge.unlocked ? t.dashboard.unlockedLabel : t.dashboard.lockedLabel}
                    </span>
                  </div>

                  <div className="space-y-0.5">
                    <h3 className="text-sm font-bold text-slate-900">{badge.title}</h3>
                    <p className="text-xs text-slate-600 leading-relaxed">{badge.description}</p>
                  </div>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 tabular-nums">
                    <span>{pct}%</span>
                    <span>
                      {badge.current}/{badge.target}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ease-out ${
                        badge.unlocked ? 'bg-emerald-500' : 'futuristic-progress-fill'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Achievement History */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <History className="w-4 h-4 text-sky-600" />
            <h3>{t.student.achievementHistoryTitle}</h3>
          </div>

          {unlockedHistory.length === 0 ? (
            <p className="text-xs text-slate-600">{t.student.noAchievementHistory}</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {unlockedHistory.map((item) => (
                <div
                  key={item.id}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 truncate">{item.title}</div>
                    <div className="text-[11px] text-slate-500 truncate">{item.description}</div>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700 shrink-0 tabular-nums">
                    {item.unlockedAt ? formatUnlockDate(item.unlockedAt) : t.dashboard.unlockedLabel}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
