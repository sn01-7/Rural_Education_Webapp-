import { useState, useRef } from "react";
import { useNavigate } from "react-router";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ArrowLeft, UploadCloud, Plus, Trash2, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import api from "../../lib/api";

interface Subject { _id: string; name: string; icon: string; }
interface Question { questionText: string; type: "mcq" | "text"; options: string[]; correctAnswer: string; marks: number; }

const emptyQuestion = (): Question => ({
  questionText: "", type: "mcq", options: ["", "", "", ""], correctAnswer: "", marks: 1,
});

export default function UploadVideo() {
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({
    title: "", description: "", subjectId: "", tags: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [assignmentTitle, setAssignmentTitle] = useState("");
  const [assignmentInstructions, setAssignmentInstructions] = useState("");
  const [questions, setQuestions] = useState<Question[]>([emptyQuestion()]);
  const [addAssignment, setAddAssignment] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  const { data: subjectsData } = useQuery<{ subjects: Subject[] }>({
    queryKey: ["subjects"],
    queryFn: async () => { const { data } = await api.get("/subjects"); return data.data; },
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Please select a video file");
      if (!form.title || !form.subjectId) throw new Error("Title and subject are required");

      const fd = new FormData();
      fd.append("video", file);
      fd.append("title", form.title);
      fd.append("description", form.description);
      fd.append("subjectId", form.subjectId);
      fd.append("tags", JSON.stringify(form.tags.split(",").map((t) => t.trim()).filter(Boolean)));

      const { data: videoData } = await api.post("/videos/upload", fd, {
        onUploadProgress: (e) => {
          setUploadProgress(Math.round(((e.loaded || 0) / (e.total || 1)) * 100));
        },
      });

      const videoId = videoData.data.video._id;

      // Create assignment if requested
      if (addAssignment && assignmentTitle && questions.length > 0) {
        const totalMarks = questions.reduce((s, q) => s + q.marks, 0);
        await api.post("/assignments", {
          videoId,
          title: assignmentTitle,
          instructions: assignmentInstructions,
          questions: questions.map((q) => ({
            ...q,
            options: q.type === "mcq" ? q.options.filter(Boolean) : undefined,
          })),
          totalMarks,
        });
      }
    },
    onSuccess: () => { setSuccess(true); setTimeout(() => navigate("/teacher/dashboard"), 2500); },
    onError: (err: unknown) => {
      const e = err as { response?: { data?: { message?: string } }; message?: string };
      setError(e.response?.data?.message || e.message || "Upload failed");
    },
  });

  const updateQuestion = (i: number, updates: Partial<Question>) => {
    setQuestions((qs) => qs.map((q, idx) => (idx === i ? { ...q, ...updates } : q)));
  };
  const removeQuestion = (i: number) => setQuestions((qs) => qs.filter((_, idx) => idx !== i));
  const addQuestion = () => setQuestions((qs) => [...qs, emptyQuestion()]);

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50 flex items-center justify-center">
        <div className="bg-white rounded-2xl p-10 text-center shadow-xl max-w-md">
          <CheckCircle className="w-20 h-20 text-green-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-indigo-900 mb-2">Upload Successful!</h2>
          <p className="text-indigo-600">Redirecting to your dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 to-blue-50">
      <header className="bg-white shadow-sm border-b border-indigo-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center gap-4">
          <button onClick={() => navigate("/teacher/dashboard")} className="flex items-center gap-2 text-indigo-700 hover:text-indigo-900">
            <ArrowLeft className="w-5 h-5" />
            <span className="font-medium">Back</span>
          </button>
          <h1 className="text-xl font-bold text-indigo-900">Upload New Video</h1>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-8 space-y-6">
        {error && (
          <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-700 rounded-xl px-4 py-3 text-sm">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />{error}
          </div>
        )}

        {/* Video Upload */}
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6">
          <h2 className="text-lg font-bold text-indigo-900 mb-4">Video Details</h2>
          <div className="space-y-4">
            {/* Dropzone */}
            <div
              onClick={() => fileRef.current?.click()}
              className="border-2 border-dashed border-indigo-300 hover:border-indigo-500 bg-indigo-50/50 rounded-xl p-8 text-center cursor-pointer transition-colors"
            >
              <input ref={fileRef} type="file" accept="video/*" className="hidden"
                onChange={(e) => { setFile(e.target.files?.[0] || null); setUploadProgress(0); }} />
              <UploadCloud className="w-12 h-12 text-indigo-400 mx-auto mb-3" />
              {file ? (
                <div>
                  <p className="font-semibold text-indigo-900">{file.name}</p>
                  <p className="text-sm text-indigo-500">{(file.size / (1024 * 1024)).toFixed(1)} MB</p>
                </div>
              ) : (
                <div>
                  <p className="font-semibold text-indigo-700">Click to select or drag & drop</p>
                  <p className="text-sm text-indigo-400 mt-1">Best compatibility: MP4 (H.264 + AAC), up to 1 GB</p>
                </div>
              )}
            </div>

            <input type="text" placeholder="Video title *" value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-indigo-900" />

            <textarea placeholder="Description *" value={form.description} rows={3}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-indigo-900 resize-none" />

            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
              className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-indigo-900 bg-white">
              <option value="">Select Subject *</option>
              {subjectsData?.subjects.map((s) => (
                <option key={s._id} value={s._id}>{s.icon} {s.name}</option>
              ))}
            </select>

            <input type="text" placeholder="Tags (comma separated, optional)" value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-indigo-900" />
          </div>
        </div>

        {/* Assignment Toggle */}
        <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-indigo-900">Attach Assignment</h2>
            <button onClick={() => setAddAssignment((v) => !v)}
              className={`w-12 h-6 rounded-full relative transition-colors ${addAssignment ? "bg-indigo-600" : "bg-gray-300"}`}>
              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-transform ${addAssignment ? "right-1" : "left-1"}`} />
            </button>
          </div>

          {addAssignment && (
            <div className="space-y-4">
              <input type="text" placeholder="Assignment title" value={assignmentTitle}
                onChange={(e) => setAssignmentTitle(e.target.value)}
                className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none" />
              <textarea placeholder="Instructions (optional)" value={assignmentInstructions} rows={2}
                onChange={(e) => setAssignmentInstructions(e.target.value)}
                className="w-full px-4 py-3 border border-indigo-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none resize-none" />

              <div className="space-y-4">
                {questions.map((q, i) => (
                  <div key={i} className="border border-indigo-100 rounded-xl p-4 bg-indigo-50/30">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm font-bold text-indigo-700">Question {i + 1}</span>
                      {questions.length > 1 && (
                        <button onClick={() => removeQuestion(i)} className="text-red-400 hover:text-red-600">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                    <input type="text" placeholder="Question text" value={q.questionText}
                      onChange={(e) => updateQuestion(i, { questionText: e.target.value })}
                      className="w-full px-3 py-2.5 border border-indigo-200 rounded-lg mb-3 focus:ring-2 focus:ring-indigo-500 outline-none text-sm" />

                    <div className="flex gap-3 mb-3">
                      <select value={q.type} onChange={(e) => updateQuestion(i, { type: e.target.value as "mcq" | "text" })}
                        className="flex-1 px-3 py-2.5 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-white">
                        <option value="mcq">Multiple Choice (MCQ)</option>
                        <option value="text">Text Answer</option>
                      </select>
                      <input type="number" min={1} value={q.marks}
                        onChange={(e) => updateQuestion(i, { marks: Number(e.target.value) })}
                        className="w-24 px-3 py-2.5 border border-indigo-200 rounded-lg focus:ring-2 focus:ring-indigo-500 outline-none text-sm" placeholder="Marks" />
                    </div>

                    {q.type === "mcq" && (
                      <div className="space-y-2 mb-3">
                        {q.options.map((opt, oi) => (
                          <input key={oi} type="text" placeholder={`Option ${oi + 1}`} value={opt}
                            onChange={(e) => { const o = [...q.options]; o[oi] = e.target.value; updateQuestion(i, { options: o }); }}
                            className="w-full px-3 py-2 border border-indigo-200 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none" />
                        ))}
                      </div>
                    )}

                    <input type="text" placeholder={q.type === "mcq" ? "Correct answer (must match an option)" : "Correct answer / keywords"}
                      value={q.correctAnswer} onChange={(e) => updateQuestion(i, { correctAnswer: e.target.value })}
                      className="w-full px-3 py-2.5 border border-green-300 bg-green-50 rounded-lg text-sm focus:ring-2 focus:ring-green-500 outline-none" />
                  </div>
                ))}
              </div>

              <button onClick={addQuestion}
                className="flex items-center gap-2 text-indigo-600 hover:text-indigo-800 text-sm font-medium">
                <Plus className="w-4 h-4" /> Add Question
              </button>
            </div>
          )}
        </div>

        {/* Upload Progress */}
        {uploadMutation.isPending && uploadProgress > 0 && (
          <div className="bg-white rounded-xl p-4 shadow-sm border border-indigo-100">
            <div className="flex justify-between text-sm text-indigo-700 mb-2">
              <span>Uploading...</span><span>{uploadProgress}%</span>
            </div>
            <div className="w-full bg-indigo-100 rounded-full h-2.5">
              <div className="bg-indigo-600 h-2.5 rounded-full transition-all" style={{ width: `${uploadProgress}%` }} />
            </div>
          </div>
        )}

        <button
          onClick={() => uploadMutation.mutate()}
          disabled={uploadMutation.isPending}
          className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white py-4 rounded-xl font-bold text-lg transition-colors flex items-center justify-center gap-3 shadow-lg"
        >
          {uploadMutation.isPending ? <><Loader2 className="w-6 h-6 animate-spin" />Uploading...</> : <><UploadCloud className="w-6 h-6" />Upload Video</>}
        </button>
      </main>
    </div>
  );
}
