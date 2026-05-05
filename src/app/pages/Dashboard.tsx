import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { BookOpen, Download, LogOut, User } from "lucide-react";
import { useTranslation } from "react-i18next";
import SubjectProgress from "../components/SubjectProgress";
import DownloadedVideos from "../components/DownloadedVideos";
import GamificationPanel from "../components/GamificationPanel";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useAuthStore } from "../../store/authStore";
import { useLanguageStore } from "../../store/languageStore";
import { getPendingProgressSync, markProgressSynced } from "../../lib/offlineStorage";
import api from "../../lib/api";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { setLanguage } = useLanguageStore();
  const { t, i18n } = useTranslation();
  const [activeTab, setActiveTab] = useState<"progress" | "videos">("progress");

  // Load user's preferred language on mount
  useEffect(() => {
    if (user?.preferredLanguage && user.preferredLanguage !== i18n.language) {
      i18n.changeLanguage(user.preferredLanguage);
      setLanguage(user.preferredLanguage);
    }
  }, [user?.id, user?.preferredLanguage, i18n, setLanguage]); // eslint-disable-line react-hooks/exhaustive-deps

  // Sync pending offline progress when back online
  useEffect(() => {
    const syncOfflineProgress = async () => {
      if (!navigator.onLine) return;
      try {
        const pending = await getPendingProgressSync();
        for (const record of pending) {
          await api.post("/progress/update", {
            videoId: record.videoId,
            watchTimeSeconds: record.watchTimeSeconds,
            completed: record.completed,
          });
          await markProgressSynced(record.videoId);
        }
        if (pending.length > 0) {
          console.log(`✅ Synced ${pending.length} offline progress records.`);
        }
      } catch {
        // Silent fail — will retry on next visit
      }
    };

    syncOfflineProgress();
    window.addEventListener("online", syncOfflineProgress);
    return () => window.removeEventListener("online", syncOfflineProgress);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-blue-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-blue-900">{t('app.name')}</h1>
                <p className="text-xs text-blue-600">{t('dashboard.welcome')}, {user?.name}</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <LanguageSwitcher />
              <button
                onClick={() => navigate("/profile")}
                className="flex items-center space-x-2 text-blue-700 hover:text-blue-900 transition-colors"
              >
                <User className="w-5 h-5" />
                <span className="text-sm font-medium hidden sm:inline">{t('nav.profile')}</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center space-x-2 text-blue-700 hover:text-blue-900 transition-colors"
              >
                <LogOut className="w-5 h-5" />
                <span className="text-sm font-medium hidden sm:inline">{t('nav.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <GamificationPanel />

        {/* Tab Navigation */}
        <div className="mb-6">
          <div className="bg-white rounded-xl shadow-sm p-1 inline-flex space-x-1">
            <button
              onClick={() => setActiveTab("progress")}
              className={`px-6 py-2.5 rounded-lg font-medium transition-all ${
                activeTab === "progress" ? "bg-blue-600 text-white shadow-md" : "text-blue-700 hover:bg-blue-50"
              }`}
            >
              <div className="flex items-center space-x-2">
                <BookOpen className="w-4 h-4" />
                <span>{t('dashboard.myProgress')}</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab("videos")}
              className={`px-6 py-2.5 rounded-lg font-medium transition-all ${
                activeTab === "videos" ? "bg-blue-600 text-white shadow-md" : "text-blue-700 hover:bg-blue-50"
              }`}
            >
              <div className="flex items-center space-x-2">
                <Download className="w-4 h-4" />
                <span>{t('dashboard.videos')}</span>
              </div>
            </button>
          </div>
        </div>

        {activeTab === "progress" ? <SubjectProgress /> : <DownloadedVideos />}
      </main>
    </div>
  );
}