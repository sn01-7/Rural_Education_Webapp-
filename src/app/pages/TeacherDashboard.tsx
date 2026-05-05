import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  BookOpen, UploadCloud, Users, Play, TrendingUp, Eye, LogOut, Loader2, PlusCircle
} from "lucide-react";
import api from "../../lib/api";
import { useAuthStore } from "../../store/authStore";

interface DashboardStats {
  totalVideos: number;
  totalStudents: number;
  totalViews: number;
  completionRate: number;
}

interface RecentVideo {
  _id: string;
  title: string;
  subjectId: { name: string; icon: string };
  views: number;
  createdAt: string;
}

interface DashboardData {
  stats: DashboardStats;
  recentVideos: RecentVideo[];
}

export default function TeacherDashboard() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["teacher-dashboard"],
    queryFn: async () => {
      const { data } = await api.get("/teacher/dashboard");
      return data.data;
    },
  });

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  const stats = data?.stats;
  const recentVideos = data?.recentVideos || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center">
                <BookOpen className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-indigo-900">EduLearn</h1>
                <p className="text-xs text-indigo-500">Teacher Portal — {user?.name}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate("/teacher/upload")}
                className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium text-sm transition-colors"
              >
                <UploadCloud className="w-4 h-4" />
                Upload Video
              </button>
              <button
                onClick={() => navigate("/teacher/students")}
                className="flex items-center gap-2 px-4 py-2 border border-indigo-200 text-indigo-700 hover:bg-indigo-50 rounded-lg font-medium text-sm transition-colors"
              >
                <Users className="w-4 h-4" />
                Students
              </button>
              <button onClick={handleLogout} className="p-2 text-indigo-500 hover:text-indigo-700 transition-colors">
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {isLoading ? (
          <div className="flex justify-center py-24">
            <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Welcome */}
            <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white shadow-lg">
              <h2 className="text-2xl font-bold mb-2">Welcome back, {user?.name}! 👩‍🏫</h2>
              <p className="text-indigo-100">Here's an overview of your teaching activity.</p>
            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { icon: Play, label: "Videos Uploaded", value: stats?.totalVideos ?? 0, color: "bg-blue-100 text-blue-600" },
                { icon: Users, label: "Total Students", value: stats?.totalStudents ?? 0, color: "bg-green-100 text-green-600" },
                { icon: Eye, label: "Total Views", value: stats?.totalViews ?? 0, color: "bg-purple-100 text-purple-600" },
                { icon: TrendingUp, label: "Completion Rate", value: `${stats?.completionRate ?? 0}%`, color: "bg-orange-100 text-orange-600" },
              ].map(({ icon: Icon, label, value, color }) => (
                <div key={label} className="bg-white rounded-xl p-5 shadow-sm border border-indigo-100">
                  <div className={`w-12 h-12 rounded-lg flex items-center justify-center mb-3 ${color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <p className="text-2xl font-bold text-indigo-900">{value}</p>
                  <p className="text-sm text-indigo-600">{label}</p>
                </div>
              ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                onClick={() => navigate("/teacher/upload")}
                className="bg-white rounded-xl p-6 shadow-sm border border-indigo-100 hover:border-indigo-400 hover:shadow-md transition-all text-left group"
              >
                <div className="w-12 h-12 bg-indigo-100 rounded-xl flex items-center justify-center mb-4 group-hover:bg-indigo-600 transition-colors">
                  <UploadCloud className="w-6 h-6 text-indigo-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="font-bold text-indigo-900 text-lg mb-1">Upload a Video</h3>
                <p className="text-indigo-600 text-sm">Upload a new lesson video with an assignment for students.</p>
              </button>

              <button
                onClick={() => navigate("/teacher/students")}
                className="bg-white rounded-xl p-6 shadow-sm border border-indigo-100 hover:border-indigo-400 hover:shadow-md transition-all text-left group"
              >
                <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center mb-4 group-hover:bg-green-600 transition-colors">
                  <Users className="w-6 h-6 text-green-600 group-hover:text-white transition-colors" />
                </div>
                <h3 className="font-bold text-indigo-900 text-lg mb-1">View Student Progress</h3>
                <p className="text-indigo-600 text-sm">Monitor how students are progressing through your content.</p>
              </button>
            </div>

            {/* Recent Videos */}
            <div className="bg-white rounded-xl shadow-sm border border-indigo-100 overflow-hidden">
              <div className="px-6 py-4 border-b border-indigo-100 flex items-center justify-between">
                <h3 className="font-bold text-indigo-900 text-lg">Recent Videos</h3>
                <button onClick={() => navigate("/teacher/upload")} className="flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 font-medium">
                  <PlusCircle className="w-4 h-4" /> Add New
                </button>
              </div>
              {recentVideos.length === 0 ? (
                <div className="text-center py-12">
                  <UploadCloud className="w-12 h-12 text-indigo-200 mx-auto mb-3" />
                  <p className="text-indigo-400">No videos uploaded yet.</p>
                  <button onClick={() => navigate("/teacher/upload")} className="mt-3 px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm hover:bg-indigo-700 transition-colors">Upload Your First Video</button>
                </div>
              ) : (
                <div className="divide-y divide-indigo-50">
                  {recentVideos.map((video) => (
                    <div key={video._id} className="px-6 py-4 flex items-center justify-between hover:bg-indigo-50/50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-100 rounded-lg flex items-center justify-center text-xl">
                          {video.subjectId?.icon || "🎬"}
                        </div>
                        <div>
                          <p className="font-semibold text-indigo-900">{video.title}</p>
                          <p className="text-sm text-indigo-500">{video.subjectId?.name}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-indigo-400">
                        <Eye className="w-4 h-4" />
                        <span>{video.views} views</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
