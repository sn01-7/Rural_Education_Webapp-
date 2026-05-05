import { useNavigate } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Users, Clock, Award, ChevronRight, Loader2 } from "lucide-react";
import api from "../../lib/api";

interface StudentData {
  _id: string;
  name: string;
  email: string;
  grade?: string;
  schoolName?: string;
  progress: { totalCompleted: number; totalWatched: number; totalWatchTimeSeconds: number };
  assignments: { avgScore: number; totalSubmissions: number };
}

const formatTime = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export default function StudentAnalytics() {
  const navigate = useNavigate();

  const { data, isLoading } = useQuery<{ students: StudentData[] }>({
    queryKey: ["teacher-students"],
    queryFn: async () => { const { data } = await api.get("/teacher/students"); return data.data; },
  });

  const students = data?.students || [];

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50">
      <header className="bg-white shadow-sm border-b border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button onClick={() => navigate("/teacher/dashboard")} className="flex items-center gap-2 text-indigo-700 hover:text-indigo-900">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-2">
            <Users className="w-6 h-6 text-indigo-600" />
            <h1 className="text-xl font-bold text-indigo-900">Student Analytics</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {isLoading ? (
          <div className="flex justify-center py-24"><Loader2 className="w-10 h-10 text-indigo-600 animate-spin" /></div>
        ) : students.length === 0 ? (
          <div className="bg-white rounded-xl p-16 text-center shadow-sm border border-indigo-100">
            <Users className="w-16 h-16 text-indigo-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-indigo-900 mb-2">No Students Yet</h3>
            <p className="text-indigo-500">Students will appear here once they register.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-indigo-600 font-medium">{students.length} students registered</p>

            {students.map((student) => {
              const completionPct = student.progress.totalWatched > 0
                ? Math.round((student.progress.totalCompleted / student.progress.totalWatched) * 100) : 0;

              return (
                <div key={student._id}
                  onClick={() => navigate(`/teacher/students/${student._id}`)}
                  className="bg-white rounded-xl shadow-sm border border-indigo-100 p-5 hover:shadow-md hover:border-indigo-300 transition-all cursor-pointer group">
                  <div className="flex items-center gap-4">
                    {/* Avatar */}
                    <div className="w-12 h-12 bg-gradient-to-br from-indigo-400 to-blue-500 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                      {student.name.charAt(0).toUpperCase()}
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <h3 className="font-bold text-indigo-900">{student.name}</h3>
                        <ChevronRight className="w-5 h-5 text-indigo-300 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-all" />
                      </div>
                      <p className="text-sm text-indigo-500 truncate">{student.email}</p>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          navigate(`/teacher/students/${student._id}`);
                        }}
                        className="mt-1 inline-flex items-center rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors"
                      >
                        Student ID: {student._id.slice(-8)}
                      </button>
                      {student.grade && <p className="text-xs text-indigo-400">{student.grade}{student.schoolName ? ` • ${student.schoolName}` : ""}</p>}

                      {/* Progress Bar */}
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-indigo-500 mb-1">
                          <span>Completion</span>
                          <span>{completionPct}%</span>
                        </div>
                        <div className="w-full bg-indigo-100 rounded-full h-1.5">
                          <div className="bg-gradient-to-r from-indigo-500 to-blue-500 h-1.5 rounded-full transition-all duration-500"
                            style={{ width: `${completionPct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Stats Row */}
                  <div className="mt-4 grid grid-cols-3 gap-4 border-t border-indigo-50 pt-4">
                    <div className="text-center">
                      <p className="text-lg font-bold text-indigo-900">{student.progress.totalCompleted}</p>
                      <p className="text-xs text-indigo-400">Videos Done</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-indigo-400" />
                        <p className="text-lg font-bold text-indigo-900">{formatTime(student.progress.totalWatchTimeSeconds)}</p>
                      </div>
                      <p className="text-xs text-indigo-400">Watch Time</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Award className="w-3.5 h-3.5 text-indigo-400" />
                        <p className="text-lg font-bold text-indigo-900">{Math.round(student.assignments.avgScore || 0)}%</p>
                      </div>
                      <p className="text-xs text-indigo-400">Avg Score</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
