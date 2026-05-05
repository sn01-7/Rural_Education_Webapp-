import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { BookOpen, Clock, Award, ChevronRight, Loader2, AlertCircle } from "lucide-react";
import api from "../../lib/api";

interface SubjectProgressData {
  _id: string;
  subject: { name: string; icon: string; color: string };
  totalVideos: number;
  completedVideos: number;
  totalWatchTimeSeconds: number;
  progress: number;
}

interface OverallStats {
  totalWatchTimeSeconds: number;
  totalCompleted: number;
  totalWatched: number;
}

interface ProgressResponse {
  subjectProgress: SubjectProgressData[];
  overall: OverallStats;
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

export default function SubjectProgress() {
  const { t } = useTranslation();
  const { data, isLoading, isError, refetch } = useQuery<ProgressResponse>({
    queryKey: ["my-progress"],
    queryFn: async () => {
      const { data } = await api.get("/progress/my");
      return data.data;
    },
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
      </div>
    );
  }

  if (isError) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
        <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
        <p className="text-red-700 font-medium mb-3">{t('common.error')}</p>
        <button
          onClick={() => refetch()}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700 transition-colors"
        >
          {t('common.retry')}
        </button>
      </div>
    );
  }

  const subjects = data?.subjectProgress || [];
  const overall = data?.overall;
  const totalHours = formatTime(overall?.totalWatchTimeSeconds || 0);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white shadow-lg">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">{t('dashboard.motivational')}</h2>
            <p className="text-blue-100">{t('dashboard.motivationalSub')}</p>
          </div>
          <Award className="w-16 h-16 text-blue-200 hidden sm:block" />
        </div>
      </div>

      {/* Overall Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl p-5 shadow-sm border border-blue-100">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-blue-600" />
            </div>
            <div>
              <p className="text-sm text-blue-600">{t('progress.subjects')}</p>
              <p className="text-2xl font-bold text-blue-900">{subjects.length}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-blue-100">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center">
              <Clock className="w-6 h-6 text-cyan-600" />
            </div>
            <div>
              <p className="text-sm text-blue-600">{t('progress.watchTime')}</p>
              <p className="text-2xl font-bold text-blue-900">{totalHours}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-5 shadow-sm border border-blue-100">
          <div className="flex items-center space-x-3">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Award className="w-6 h-6 text-green-600" />
            </div>
            <div>
              <p className="text-sm text-blue-600">{t('progress.completed')}</p>
              <p className="text-2xl font-bold text-blue-900">{overall?.totalCompleted || 0} {t('common.videos')}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Subject Cards */}
      <div>
        <h3 className="text-xl font-bold text-blue-900 mb-4">{t('progress.yourSubjects')}</h3>

        {subjects.length === 0 ? (
          <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-blue-100">
            <BookOpen className="w-16 h-16 text-blue-300 mx-auto mb-4" />
            <h4 className="text-lg font-bold text-blue-900 mb-2">{t('progress.noProgress')}</h4>
            <p className="text-blue-600">{t('progress.startWatching')}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjects.map((item) => (
              <div
                key={item._id}
                className="bg-white rounded-xl shadow-sm border border-blue-100 overflow-hidden hover:shadow-md transition-shadow cursor-pointer group"
              >
                <div className={`bg-gradient-to-r ${item.subject.color || "from-blue-500 to-blue-600"} p-4`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className="text-3xl">{item.subject.icon}</div>
                      <div>
                        <h4 className="text-lg font-bold text-white">{item.subject.name}</h4>
                        <p className="text-sm text-blue-50">
                          {item.completedVideos} of {item.totalVideos} videos complete
                        </p>
                      </div>
                    </div>
                    <ChevronRight className="w-5 h-5 text-white group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>

                <div className="p-4">
                  <div className="mb-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-blue-700">Progress</span>
                      <span className="text-sm font-bold text-blue-900">{item.progress}%</span>
                    </div>
                    <div className="w-full bg-blue-100 rounded-full h-2.5">
                      <div
                        className={`bg-gradient-to-r ${item.subject.color || "from-blue-500 to-blue-600"} h-2.5 rounded-full transition-all duration-500`}
                        style={{ width: `${item.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-2 text-blue-600">
                      <Clock className="w-4 h-4" />
                      <span>{formatTime(item.totalWatchTimeSeconds)}</span>
                    </div>
                    <button className="text-blue-600 hover:text-blue-800 font-medium">
                      Continue Learning →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
