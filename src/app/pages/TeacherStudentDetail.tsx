import { useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Award,
  Loader2,
  AlertCircle,
  User,
  Mail,
  School,
  Play,
  CheckCircle2,
  FileText,
} from "lucide-react";
import api from "../../lib/api";

interface SubjectRef {
  name?: string;
  icon?: string;
}

interface VideoRef {
  title?: string;
  duration?: number;
  subjectId?: SubjectRef;
}

interface ProgressRecord {
  _id: string;
  videoId: VideoRef;
  subjectId: SubjectRef;
  watchTimeSeconds: number;
  completed: boolean;
  completedAt?: string;
  lastWatchedAt: string;
}

interface AssignmentRef {
  title?: string;
  totalMarks?: number;
}

interface SubmissionRecord {
  _id: string;
  assignmentId: AssignmentRef;
  score: number;
  totalMarks: number;
  percentage: number;
  isGraded: boolean;
  feedback?: string;
  submittedAt: string;
}

interface StudentDetailResponse {
  student: {
    _id: string;
    name: string;
    email: string;
    grade?: string;
    schoolName?: string;
  };
  progressRecords: ProgressRecord[];
  submissions: SubmissionRecord[];
}

const formatTime = (seconds: number): string => {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${minutes}m`;
};

const formatDate = (value?: string): string => {
  if (!value) return "-";
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
};

export default function TeacherStudentDetail() {
  const navigate = useNavigate();
  const params = useParams();
  const studentId = params.studentId;

  const { data, isLoading, isError, refetch } = useQuery<StudentDetailResponse>({
    queryKey: ["teacher-student-detail", studentId],
    queryFn: async () => {
      const { data } = await api.get(`/teacher/students/${studentId}/progress`);
      return data.data;
    },
    enabled: !!studentId,
  });

  const student = data?.student;
  const progressRecords = data?.progressRecords || [];
  const submissions = data?.submissions || [];

  const completedVideos = progressRecords.filter((record) => record.completed).length;
  const totalWatchTime = progressRecords.reduce((sum, record) => sum + (record.watchTimeSeconds || 0), 0);
  const avgSubmission = submissions.length
    ? Math.round(submissions.reduce((sum, item) => sum + (item.percentage || 0), 0) / submissions.length)
    : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-indigo-600 animate-spin" />
      </div>
    );
  }

  if (isError || !studentId) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-indigo-900 mb-2">Unable to load student profile</h2>
          <p className="text-indigo-600 mb-4">The student record could not be retrieved right now.</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => refetch()}
              className="px-4 py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700"
            >
              Retry
            </button>
            <button
              onClick={() => navigate("/teacher/students")}
              className="px-4 py-2 rounded-lg border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
            >
              Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50">
      <header className="bg-white shadow-sm border-b border-indigo-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button
            onClick={() => navigate("/teacher/students")}
            className="flex items-center gap-2 text-indigo-700 hover:text-indigo-900"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back</span>
          </button>
          <div className="flex items-center gap-2">
            <User className="w-6 h-6 text-indigo-600" />
            <h1 className="text-xl font-bold text-indigo-900">Student Profile</h1>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        <section className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div>
              <p className="text-sm text-indigo-500 mb-1">Teacher view of student progress</p>
              <h2 className="text-3xl font-bold text-indigo-900">{student?.name}</h2>
              <div className="mt-3 space-y-2 text-sm text-indigo-600">
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4" />
                  <span>{student?.email}</span>
                </div>
                {student?.grade && (
                  <div className="flex items-center gap-2">
                    <School className="w-4 h-4" />
                    <span>{student.grade}{student.schoolName ? ` • ${student.schoolName}` : ""}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full lg:w-auto">
              <StatCard label="Videos Done" value={completedVideos} icon={<Play className="w-5 h-5 text-indigo-600" />} />
              <StatCard label="Watch Time" value={formatTime(totalWatchTime)} icon={<Clock className="w-5 h-5 text-cyan-600" />} />
              <StatCard label="Submissions" value={submissions.length} icon={<FileText className="w-5 h-5 text-amber-600" />} />
              <StatCard label="Avg Score" value={`${avgSubmission}%`} icon={<Award className="w-5 h-5 text-green-600" />} />
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-indigo-900">Video Progress</h3>
              <span className="text-sm text-indigo-500">{progressRecords.length} records</span>
            </div>

            {progressRecords.length === 0 ? (
              <EmptyState title="No video progress yet" description="This student has not watched any videos yet." />
            ) : (
              <div className="space-y-3">
                {progressRecords.map((record) => (
                  <div key={record._id} className="rounded-xl border border-indigo-100 p-4 bg-indigo-50/30">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-indigo-900">{record.videoId?.title || "Untitled video"}</p>
                        <p className="text-sm text-indigo-500">
                          {record.videoId?.subjectId?.icon || "📚"} {record.videoId?.subjectId?.name || "Subject"}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${record.completed ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>
                        {record.completed ? "Completed" : "In progress"}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-3 text-sm text-indigo-700">
                      <div>
                        <span className="block text-xs text-indigo-400">Watch Time</span>
                        <span>{formatTime(record.watchTimeSeconds || 0)}</span>
                      </div>
                      <div>
                        <span className="block text-xs text-indigo-400">Last Watched</span>
                        <span>{formatDate(record.lastWatchedAt)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-indigo-900">Assignment Submissions</h3>
              <span className="text-sm text-indigo-500">{submissions.length} submissions</span>
            </div>

            {submissions.length === 0 ? (
              <EmptyState title="No submissions yet" description="Assignment submissions will appear here once this student answers them." />
            ) : (
              <div className="space-y-3">
                {submissions.map((submission) => (
                  <div key={submission._id} className="rounded-xl border border-indigo-100 p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="font-semibold text-indigo-900">{submission.assignmentId?.title || "Untitled assignment"}</p>
                        <p className="text-sm text-indigo-500">Submitted {formatDate(submission.submittedAt)}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-lg font-bold text-indigo-900">{Math.round(submission.percentage || 0)}%</p>
                        <p className="text-xs text-indigo-500">{submission.score}/{submission.totalMarks}</p>
                      </div>
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-sm">
                      {submission.isGraded ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-green-700">
                          <CheckCircle2 className="w-4 h-4" /> Graded
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-amber-700">
                          Pending grading
                        </span>
                      )}
                    </div>

                    {submission.feedback && (
                      <p className="mt-3 text-sm text-indigo-700 bg-indigo-50 rounded-lg p-3">{submission.feedback}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon }: { label: string; value: string | number; icon: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-4 min-w-[110px]">
      <div className="flex items-center gap-2 mb-2">
        {icon}
      </div>
      <p className="text-xs text-indigo-500">{label}</p>
      <p className="text-xl font-bold text-indigo-900">{value}</p>
    </div>
  );
}

function EmptyState({ title, description }: { title: string; description: string }) {
  return (
    <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/30 p-8 text-center">
      <BookOpen className="w-10 h-10 text-indigo-300 mx-auto mb-3" />
      <p className="font-semibold text-indigo-900 mb-1">{title}</p>
      <p className="text-sm text-indigo-500">{description}</p>
    </div>
  );
}
