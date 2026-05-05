import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { Trophy, Flame, Target, AlertCircle, RotateCcw, BookOpen, Clock } from 'lucide-react';
import api from '../../lib/api';

// ── These match exactly what GET /api/leaderboard/me/gamification returns ──
interface Badge {
  id: string;
  label: string;
  description: string;
  unlocked: boolean; // backend sends `unlocked`, NOT `unlockedAt`
}

interface GamificationData {
  student: { id: string; name: string };
  streak: {
    current: number;
    longest: number;   // backend sends `longest`, NOT `bestEver`
  };
  rank: {
    current: number;       // backend sends `current`, NOT `position`
    totalStudents: number;
  };
  today: {
    watchMinutes: number;
    completedLessons: number;
  };
  dailyMission: {
    title: string;           // backend sends `title`, NOT `target`
    targetMinutes: number;
    progressMinutes: number; // backend sends `progressMinutes`, NOT `progress`
    completed: boolean;
  };
  badges: Badge[];
}

const BADGE_ICONS: Record<string, string> = {
  'first-steps': '🎯',
  'consistency-3': '🔥',
  'consistency-7': '⭐',
  'focus-learner': '📚',
};

export default function GamificationPanel() {
  const { t } = useTranslation();

  const { data, isLoading, isError, refetch } = useQuery<GamificationData>({
    queryKey: ['gamification'],
    queryFn: async () => {
      const { data: res } = await api.get('/leaderboard/me/gamification');
      if (!res.success) throw new Error('Failed to load gamification data');
      return res.data as GamificationData;
    },
    retry: 1,
  });

  if (isLoading) {
    return (
      <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-2xl shadow-sm mb-6 border border-purple-100">
        <div className="flex items-center justify-center gap-3 text-purple-600 py-4">
          <div className="w-5 h-5 border-2 border-purple-400 border-t-transparent rounded-full animate-spin" />
          <span className="font-medium text-sm">Loading achievements…</span>
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="bg-red-50 p-5 rounded-2xl shadow-sm mb-6 border border-red-200">
        <div className="flex items-center gap-3">
          <AlertCircle className="text-red-500 flex-shrink-0" size={20} />
          <p className="text-red-800 font-medium flex-1 text-sm">
            {t('gamification.panelError', 'Could not load achievements right now')}
          </p>
          <button
            onClick={() => refetch()}
            className="flex items-center gap-2 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <RotateCcw size={14} />
            {t('common.retry', 'Retry')}
          </button>
        </div>
      </div>
    );
  }

  const missionProgressPct = Math.min(
    100,
    Math.round((data.dailyMission.progressMinutes / data.dailyMission.targetMinutes) * 100),
  );

  return (
    <div className="bg-gradient-to-br from-purple-50 to-blue-50 p-6 rounded-2xl shadow-sm mb-6 border border-purple-100">
      {/* ── Stats Row ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-5">
        {/* Streak */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-orange-100 col-span-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">Streak</span>
            <Flame className="text-orange-500" size={16} />
          </div>
          <div className="text-2xl font-bold text-orange-600">
            {data.streak.current}
            <span className="text-xs font-normal text-gray-400 ml-1">days</span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">Best: {data.streak.longest}d</p>
        </div>

        {/* Rank */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-yellow-100 col-span-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">Rank</span>
            <Trophy className="text-yellow-500" size={16} />
          </div>
          <div className="text-2xl font-bold text-yellow-600">#{data.rank.current}</div>
          <p className="text-xs text-gray-400 mt-0.5">of {data.rank.totalStudents} students</p>
        </div>

        {/* Today's watch time */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-blue-100 col-span-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">Today</span>
            <Clock className="text-blue-500" size={16} />
          </div>
          <div className="text-2xl font-bold text-blue-600">
            {data.today.watchMinutes}
            <span className="text-xs font-normal text-gray-400 ml-1">min</span>
          </div>
          <p className="text-xs text-gray-400 mt-0.5">{data.today.completedLessons} lessons done</p>
        </div>

        {/* Daily Mission */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-green-100 col-span-1">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-medium text-gray-500">Mission</span>
            <Target className="text-green-500" size={16} />
          </div>
          <div
            className={`text-lg font-bold ${
              data.dailyMission.completed ? 'text-green-600' : 'text-indigo-600'
            }`}
          >
            {data.dailyMission.completed
              ? '✓ Done!'
              : `${data.dailyMission.progressMinutes}/${data.dailyMission.targetMinutes}m`}
          </div>
          {/* Progress bar */}
          <div className="mt-1.5 w-full bg-gray-100 rounded-full h-1.5">
            <div
              className="bg-green-500 h-1.5 rounded-full transition-all"
              style={{ width: `${missionProgressPct}%` }}
            />
          </div>
        </div>
      </div>

      {/* ── Badges ── */}
      {data.badges.length > 0 && (
        <div>
          <h3 className="text-xs font-bold text-gray-500 mb-2 uppercase tracking-wide flex items-center gap-1.5">
            <BookOpen size={12} /> Achievements
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {data.badges.map((badge) => (
              <div
                key={badge.id}
                title={badge.description}
                className={`p-3 rounded-xl text-center border transition-all cursor-default ${
                  badge.unlocked
                    ? 'bg-yellow-50 border-yellow-200 shadow-sm'
                    : 'bg-gray-50 border-gray-200 opacity-40 grayscale'
                }`}
              >
                <div className="text-2xl mb-1">{BADGE_ICONS[badge.id] || '🏅'}</div>
                <p className="text-xs font-semibold text-gray-800 leading-tight">{badge.label}</p>
                {badge.unlocked && (
                  <p className="text-xs text-green-600 mt-0.5">✓ Earned</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
