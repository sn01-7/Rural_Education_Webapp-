import { useRef, useEffect, useState, useCallback } from "react";
import { ArrowLeft, CheckCircle, Loader2, Captions, CaptionsOff } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import api from "../../lib/api";
import { saveProgressOffline } from "../../lib/offlineStorage";
import AssignmentPanel from "./AssignmentPanel";
import { AiTutorPanel } from "./AiTutorPanel";

// ─── Types ────────────────────────────────────────────────────────────────────
interface VideoPlayerProps {
  video: {
    _id: string;
    title: string;
    description: string;
    videoUrl: string;
    thumbnailUrl?: string;
    subjectId: { name: string; icon: string; color: string };
  };
  onClose: () => void;
}

const SUBTITLE_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिंदी (Hindi)" },
  { code: "kn", label: "ಕನ್ನಡ (Kannada)" },
  { code: "te", label: "తెలుగు (Telugu)" },
  { code: "ta", label: "தமிழ் (Tamil)" },
  { code: "bn", label: "বাংলা (Bengali)" },
  { code: "mr", label: "मराठी (Marathi)" },
  { code: "gu", label: "ગુજરાતી (Gujarati)" },
  { code: "pa", label: "ਪੰਜਾਬੀ (Punjabi)" },
  { code: "ur", label: "اردو (Urdu)" },
];

// ─── Component ────────────────────────────────────────────────────────────────
export default function VideoPlayer({ video, onClose }: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const trackRef = useRef<HTMLTrackElement>(null);
  const progressInterval = useRef<ReturnType<typeof setInterval> | null>(null);

  const [completed, setCompleted] = useState(false);
  const [showAssignment, setShowAssignment] = useState(false);

  // Subtitle state
  const [subtitleLang, setSubtitleLang] = useState("hi");
  const [vttBlobUrl, setVttBlobUrl] = useState<string | null>(null);
  const [subtitlesActive, setSubtitlesActive] = useState(false);
  const [subtitleError, setSubtitleError] = useState<string | null>(null);

  const resolvedVideoSrc =
    video.videoUrl.startsWith("blob:") || video.videoUrl.startsWith("data:")
      ? video.videoUrl
      : `/api/videos/stream/${video._id}`;

  // ── Progress tracking ───────────────────────────────────────────────────────
  const updateProgressMutation = useMutation({
    mutationFn: async ({
      watchTimeSeconds,
      completed,
    }: {
      watchTimeSeconds: number;
      completed: boolean;
    }) => {
      if (navigator.onLine) {
        await api.post("/progress/update", {
          videoId: video._id,
          watchTimeSeconds,
          completed,
        });
      } else {
        await saveProgressOffline(video._id, watchTimeSeconds, completed);
      }
    },
  });

  useEffect(() => {
    progressInterval.current = setInterval(() => {
      const currentTime = videoRef.current?.currentTime || 0;
      if (currentTime > 0) {
        updateProgressMutation.mutate({
          watchTimeSeconds: Math.round(currentTime),
          completed: false,
        });
      }
    }, 15000);
    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Subtitle generation ─────────────────────────────────────────────────────
  const subtitleMutation = useMutation<
    { vttContent: string; languageName: string },
    Error,
    { videoId: string; language: string }
  >({
    mutationFn: async (payload) => {
      const { data } = await api.post<{
        success: boolean;
        data: { vttContent: string; languageName: string };
      }>("/ai/subtitles", payload);
      return data.data;
    },
    onSuccess: (data) => {
      // Revoke previous blob URL
      if (vttBlobUrl) URL.revokeObjectURL(vttBlobUrl);

      const blob = new Blob([data.vttContent], { type: "text/vtt" });
      const url = URL.createObjectURL(blob);
      setVttBlobUrl(url);
      setSubtitlesActive(true);
      setSubtitleError(null);
    },
    onError: (error: unknown) => {
      const axiosError = error as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      setSubtitleError(
        axiosError?.response?.data?.message ||
          axiosError?.message ||
          "Failed to generate subtitles."
      );
    },
  });

  // Activate / deactivate track in the video element whenever blobUrl or active state changes
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    // Give the DOM a tick to update after src change
    const timeout = setTimeout(() => {
      for (let i = 0; i < vid.textTracks.length; i++) {
        vid.textTracks[i].mode = subtitlesActive && vttBlobUrl ? "showing" : "hidden";
      }
    }, 100);
    return () => clearTimeout(timeout);
  }, [vttBlobUrl, subtitlesActive]);

  // Cleanup blob URL on unmount
  useEffect(() => {
    return () => {
      if (vttBlobUrl) URL.revokeObjectURL(vttBlobUrl);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const handleGenerateSubtitles = useCallback(() => {
    setSubtitleError(null);
    subtitleMutation.mutate({ videoId: video._id, language: subtitleLang });
  }, [video._id, subtitleLang]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleSubtitles = () => {
    setSubtitlesActive((prev) => !prev);
  };

  const handleVideoEnded = () => {
    setCompleted(true);
    const duration = videoRef.current?.duration || 0;
    updateProgressMutation.mutate({
      watchTimeSeconds: Math.round(duration),
      completed: true,
    });
    setShowAssignment(true);
  };

  const handleLoadedMetadata = () => {
    const el = videoRef.current;
    if (!el) return;
    console.info("[VideoPlayer] metadata loaded", {
      src: resolvedVideoSrc,
      duration: el.duration,
    });
  };

  const handlePlaybackError = () => {
    const mediaError = videoRef.current?.error;
    console.error("[VideoPlayer] playback error", {
      code: mediaError?.code,
      message: mediaError?.message,
      src: resolvedVideoSrc,
    });
  };

  const selectedLangLabel =
    SUBTITLE_LANGUAGES.find((l) => l.code === subtitleLang)?.label ?? subtitleLang;

  // ── Render ──────────────────────────────────────────────────────────────────
  return (
    <div className="space-y-6">
      {/* ── Back + Completed badge ── */}
      <div className="flex items-center gap-4">
        <button
          onClick={onClose}
          className="flex items-center gap-2 text-blue-700 hover:text-blue-900 transition-colors font-medium"
        >
          <ArrowLeft className="w-5 h-5" />
          Back to Videos
        </button>
        {completed && (
          <div className="flex items-center gap-2 text-green-700 bg-green-50 border border-green-200 px-3 py-1.5 rounded-full text-sm font-medium">
            <CheckCircle className="w-4 h-4" />
            Completed!
          </div>
        )}
        {updateProgressMutation.isPending && (
          <Loader2 className="w-4 h-4 text-blue-400 animate-spin" />
        )}
      </div>

      {/* ── Video Player ── */}
      <div className="bg-black rounded-2xl overflow-hidden shadow-2xl">
        <video
          ref={videoRef}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoadedMetadata}
          onError={handlePlaybackError}
          onEnded={handleVideoEnded}
          poster={video.thumbnailUrl}
          className="w-full max-h-[60vh] object-contain"
          crossOrigin="anonymous"
        >
          <source src={resolvedVideoSrc} type="video/mp4" />
          {vttBlobUrl && (
            <track
              ref={trackRef}
              kind="subtitles"
              src={vttBlobUrl}
              srcLang={subtitleLang}
              label={selectedLangLabel}
              default
            />
          )}
          Your browser does not support HTML5 video playback.
        </video>
      </div>

      {/* ── Video Info ── */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-blue-100">
        <h2 className="text-xl font-bold text-blue-900 mb-1">{video.title}</h2>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">{video.subjectId.icon}</span>
          <span className="text-blue-600 font-medium">{video.subjectId.name}</span>
        </div>
        <p className="text-blue-700 text-sm leading-relaxed">{video.description}</p>
      </div>

      {/* ── Subtitle Generation Panel ── */}
      <div className="bg-white rounded-2xl shadow-sm border border-indigo-100 overflow-hidden">
        {/* Header row */}
        <div className="px-5 py-4 bg-gradient-to-r from-indigo-50 to-purple-50 border-b border-indigo-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-indigo-100 rounded-lg flex items-center justify-center">
              <Captions className="w-5 h-5 text-indigo-600" />
            </div>
            <div>
              <h3 className="font-bold text-indigo-900 text-sm">Auto Subtitles</h3>
              <p className="text-xs text-indigo-500">
                AI-generated subtitles in any language
              </p>
            </div>
          </div>

          {/* Toggle subtitles on/off (only if we have them) */}
          {vttBlobUrl && (
            <button
              onClick={toggleSubtitles}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
                subtitlesActive
                  ? "bg-indigo-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {subtitlesActive ? (
                <>
                  <Captions className="w-4 h-4" /> On
                </>
              ) : (
                <>
                  <CaptionsOff className="w-4 h-4" /> Off
                </>
              )}
            </button>
          )}
        </div>

        <div className="p-5 space-y-4">
          {/* Language selector + Generate button */}
          <div className="flex gap-3 flex-wrap">
            {/* Native <select> — never clipped by parent overflow */}
            <select
              value={subtitleLang}
              onChange={(e) => {
                setSubtitleLang(e.target.value);
                setVttBlobUrl(null);
                setSubtitlesActive(false);
              }}
              className="flex-1 min-w-[160px] px-4 py-2.5 border border-indigo-200 rounded-xl text-sm text-indigo-900 bg-indigo-50 hover:bg-indigo-100 focus:outline-none focus:ring-2 focus:ring-indigo-400 font-medium cursor-pointer"
            >
              {SUBTITLE_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.label}
                </option>
              ))}
            </select>

            <button
              onClick={handleGenerateSubtitles}
              disabled={subtitleMutation.isPending}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded-xl text-sm font-bold transition-all shadow-sm"
            >
              {subtitleMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Generating...
                </>
              ) : (
                <>
                  <Captions className="w-4 h-4" />
                  {vttBlobUrl ? "Regenerate" : "Generate Subtitles"}
                </>
              )}
            </button>
          </div>

          {/* Status messages */}
          {subtitleMutation.isPending && (
            <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-100 rounded-xl px-4 py-3 text-sm text-indigo-700">
              <Loader2 className="w-4 h-4 animate-spin flex-shrink-0 text-indigo-500" />
              <div>
                <p className="font-medium">Generating subtitles…</p>
                <p className="text-xs text-indigo-400 mt-0.5">
                  This may take 15–60 seconds depending on video length.
                </p>
              </div>
            </div>
          )}

          {subtitleError && !subtitleMutation.isPending && (
            <div className="flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-sm text-red-700">
              <span className="text-red-500 mt-0.5 flex-shrink-0">⚠️</span>
              <p>{subtitleError}</p>
            </div>
          )}

          {vttBlobUrl && !subtitleMutation.isPending && !subtitleError && (
            <div className="flex items-center gap-3 bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-700">
              <CheckCircle className="w-4 h-4 flex-shrink-0 text-green-500" />
              <p>
                <span className="font-semibold">{selectedLangLabel}</span>{" "}
                subtitles ready! Use the <strong>On/Off</strong> button above the
                video to toggle them.
              </p>
            </div>
          )}

          {/* Info note */}
          {!vttBlobUrl && !subtitleMutation.isPending && (
            <p className="text-xs text-gray-400 leading-relaxed">
              Subtitles are generated using Groq's Whisper AI. Supported languages:
              English, Hindi, Kannada, Telugu, Bengali, Marathi.
            </p>
          )}
        </div>
      </div>

      {/* ── AI Tutor ── */}
      <AiTutorPanel videoId={video._id} />

      {/* ── Assignment Panel ── */}
      <AssignmentPanel videoId={video._id} autoOpen={showAssignment} />
    </div>
  );
}
