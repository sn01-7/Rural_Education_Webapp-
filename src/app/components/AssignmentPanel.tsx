import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { ClipboardList, CheckCircle, ChevronDown, ChevronUp, Loader2, AlertCircle, Trophy } from "lucide-react";
import api from "../../lib/api";

interface Question {
  _id: string;
  questionText: string;
  type: "mcq" | "text";
  options?: string[];
  marks: number;
}

interface Assignment {
  _id: string;
  title: string;
  instructions?: string;
  questions: Question[];
  totalMarks: number;
}

interface Submission {
  _id: string;
  score: number;
  totalMarks: number;
  percentage: number;
  submittedAt: string;
}

interface AssignmentPanelProps {
  videoId: string;
  autoOpen?: boolean;
}

export default function AssignmentPanel({ videoId, autoOpen = false }: AssignmentPanelProps) {
  const [isOpen, setIsOpen] = useState(autoOpen);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [result, setResult] = useState<Submission | null>(null);

  useEffect(() => { if (autoOpen) setIsOpen(true); }, [autoOpen]);

  const { data, isLoading, isError } = useQuery<{ assignment: Assignment; submission: Submission | null }>({
    queryKey: ["assignment", videoId],
    queryFn: async () => {
      const { data } = await api.get(`/assignments/video/${videoId}`);
      return data.data;
    },
    retry: false,
    enabled: isOpen,
  });

  const submitMutation = useMutation({
    mutationFn: async (assignmentId: string) => {
      const answersArray = Object.entries(answers).map(([questionId, answer]) => ({
        questionId,
        answer,
      }));
      const { data } = await api.post(`/assignments/${assignmentId}/submit`, { answers: answersArray });
      return data.data.submission as Submission;
    },
    onSuccess: (submission) => {
      setResult(submission);
      setSubmitted(true);
    },
  });

  // Already submitted before
  const existingSubmission = data?.submission;
  const assignment = data?.assignment;

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="w-full bg-white border border-blue-200 rounded-xl px-6 py-4 flex items-center justify-between hover:border-blue-400 hover:shadow-sm transition-all group"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
            <ClipboardList className="w-5 h-5 text-blue-600" />
          </div>
          <div className="text-left">
            <p className="font-bold text-blue-900">Assignment</p>
            <p className="text-sm text-blue-600">Take the quiz for this video</p>
          </div>
        </div>
        <ChevronDown className="w-5 h-5 text-blue-400 group-hover:text-blue-600 transition-colors" />
      </button>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-blue-200 overflow-hidden">
      <button
        onClick={() => setIsOpen(false)}
        className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-blue-600 to-blue-700 text-white"
      >
        <div className="flex items-center gap-3">
          <ClipboardList className="w-5 h-5" />
          <span className="font-bold text-lg">Assignment</span>
        </div>
        <ChevronUp className="w-5 h-5" />
      </button>

      <div className="p-6">
        {isLoading && (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
          </div>
        )}

        {isError && (
          <div className="text-center py-8 text-blue-500">
            <ClipboardList className="w-12 h-12 text-blue-200 mx-auto mb-3" />
            <p className="font-medium text-blue-600">No assignment for this video</p>
          </div>
        )}

        {/* Result display */}
        {(submitted && result) || existingSubmission ? (
          <div className="text-center py-6">
            <Trophy className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-blue-900 mb-2">Assignment Complete!</h3>
            <div className="inline-flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-xl px-6 py-4 mb-4">
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-900">{(result || existingSubmission)!.score}</p>
                <p className="text-sm text-blue-600">Score</p>
              </div>
              <div className="w-px h-10 bg-blue-200" />
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-900">{(result || existingSubmission)!.percentage}%</p>
                <p className="text-sm text-blue-600">Percentage</p>
              </div>
              <div className="w-px h-10 bg-blue-200" />
              <div className="text-center">
                <p className="text-3xl font-bold text-blue-900">{(result || existingSubmission)!.totalMarks}</p>
                <p className="text-sm text-blue-600">Total Marks</p>
              </div>
            </div>
            <div className="flex items-center justify-center gap-2 text-green-700">
              <CheckCircle className="w-5 h-5" />
              <span className="font-medium">Submitted successfully</span>
            </div>
          </div>
        ) : assignment && (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-bold text-blue-900 mb-1">{assignment.title}</h3>
              {assignment.instructions && (
                <p className="text-sm text-blue-600 bg-blue-50 rounded-lg px-3 py-2">{assignment.instructions}</p>
              )}
              <p className="text-xs text-blue-400 mt-2">Total marks: {assignment.totalMarks}</p>
            </div>

            <div className="space-y-5">
              {assignment.questions.map((q, i) => (
                <div key={q._id} className="border border-blue-100 rounded-xl p-4">
                  <p className="font-semibold text-blue-900 mb-3">
                    {i + 1}. {q.questionText}
                    <span className="ml-2 text-xs text-blue-400 font-normal">({q.marks} mark{q.marks !== 1 ? "s" : ""})</span>
                  </p>

                  {q.type === "mcq" && q.options ? (
                    <div className="space-y-2">
                      {q.options.map((opt) => (
                        <label
                          key={opt}
                          className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                            answers[q._id] === opt
                              ? "border-blue-500 bg-blue-50 text-blue-900"
                              : "border-gray-200 hover:border-blue-300 text-gray-700"
                          }`}
                        >
                          <input
                            type="radio"
                            name={q._id}
                            value={opt}
                            checked={answers[q._id] === opt}
                            onChange={() => setAnswers({ ...answers, [q._id]: opt })}
                            className="accent-blue-600"
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  ) : (
                    <textarea
                      placeholder="Write your answer here..."
                      value={answers[q._id] || ""}
                      onChange={(e) => setAnswers({ ...answers, [q._id]: e.target.value })}
                      className="w-full border border-blue-200 rounded-lg p-3 text-sm text-blue-900 focus:ring-2 focus:ring-blue-500 outline-none resize-none bg-blue-50/30"
                      rows={3}
                    />
                  )}
                </div>
              ))}
            </div>

            {submitMutation.isError && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-lg px-4 py-3">
                <AlertCircle className="w-4 h-4" />
                {(submitMutation.error as { response?: { data?: { message?: string } } })?.response?.data?.message || "Submission failed. Please try again."}
              </div>
            )}

            <button
              onClick={() => assignment && submitMutation.mutate(assignment._id)}
              disabled={submitMutation.isPending || Object.keys(answers).length < assignment.questions.length}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white py-3 rounded-xl font-bold transition-colors flex items-center justify-center gap-2"
            >
              {submitMutation.isPending ? (
                <><Loader2 className="w-5 h-5 animate-spin" />Submitting...</>
              ) : (
                <>Submit Assignment</>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
