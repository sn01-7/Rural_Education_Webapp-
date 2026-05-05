import { useEffect, useState } from "react";
import { Play, Clock, Download, Trash2, HardDrive, Loader2, AlertCircle, Wifi, WifiOff } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api from "../../lib/api";
import { saveVideoOffline, getOfflineVideos, removeOfflineVideo, isVideoDownloaded } from "../../lib/offlineStorage";
import VideoPlayer from "./VideoPlayer";

interface VideoItem {
  _id: string;
  title: string;
  description: string;
  subjectId: { name: string; icon: string; color: string };
  videoUrl: string;
  thumbnailUrl: string;
  duration: number;
  fileSize: number;
  views: number;
  createdAt: string;
}

const formatDuration = (seconds: number): string => {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const formatSize = (bytes: number): string => {
  if (!bytes) return "—";
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / 1024).toFixed(0)} KB`;
};

export default function DownloadedVideos() {
  const queryClient = useQueryClient();
  const [playingVideo, setPlayingVideo] = useState<VideoItem | null>(null);
  const [onlineTab, setOnlineTab] = useState<"online" | "offline">("online");
  const [downloadingIds, setDownloadingIds] = useState<Set<string>>(new Set());

  const { data, isLoading, isError, refetch } = useQuery<{ videos: VideoItem[] }>({
    queryKey: ["videos"],
    queryFn: async () => {
      const { data } = await api.get("/videos?limit=50");
      return data.data;
    },
  });

  const { data: offlineVideos = [] } = useQuery({
    queryKey: ["offline-videos"],
    queryFn: getOfflineVideos,
  });

  const handleDownload = async (video: VideoItem) => {
    if (downloadingIds.has(video._id)) return;
    setDownloadingIds((prev) => new Set(prev).add(video._id));
    try {
      await saveVideoOffline({
        id: video._id,
        title: video.title,
        description: video.description,
        subject: video.subjectId?.name || "",
        subjectId: (video.subjectId as unknown as string) || "",
        duration: video.duration,
        thumbnailUrl: video.thumbnailUrl,
        videoUrl: video.videoUrl,
        downloadedAt: Date.now(),
        size: video.fileSize,
      });
      queryClient.invalidateQueries({ queryKey: ["offline-videos"] });
    } finally {
      setDownloadingIds((prev) => {
        const s = new Set(prev);
        s.delete(video._id);
        return s;
      });
    }
  };

  const handleRemoveOffline = async (id: string) => {
    await removeOfflineVideo(id);
    queryClient.invalidateQueries({ queryKey: ["offline-videos"] });
  };

  const videos = data?.videos || [];

  if (playingVideo) {
    return (
      <VideoPlayer
        video={playingVideo}
        onClose={() => setPlayingVideo(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Tab Toggle */}
      <div className="bg-white rounded-xl shadow-sm p-1 inline-flex space-x-1">
        <button
          onClick={() => setOnlineTab("online")}
          className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${
            onlineTab === "online" ? "bg-blue-600 text-white shadow-md" : "text-blue-700 hover:bg-blue-50"
          }`}
        >
          <Wifi className="w-4 h-4" /> All Videos
        </button>
        <button
          onClick={() => setOnlineTab("offline")}
          className={`px-5 py-2.5 rounded-lg font-medium text-sm transition-all flex items-center gap-2 ${
            onlineTab === "offline" ? "bg-blue-600 text-white shadow-md" : "text-blue-700 hover:bg-blue-50"
          }`}
        >
          <WifiOff className="w-4 h-4" /> Downloaded ({offlineVideos.length})
        </button>
      </div>

      {onlineTab === "online" ? (
        /* ── Online Videos ── */
        <div className="space-y-4">
          {isLoading && (
            <div className="flex justify-center py-16">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}
          {isError && (
            <div className="bg-red-50 border border-red-200 rounded-xl p-8 text-center">
              <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-3" />
              <p className="text-red-700 font-medium mb-3">Failed to load videos</p>
              <button onClick={() => refetch()} className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm hover:bg-red-700">Retry</button>
            </div>
          )}
          {!isLoading && !isError && videos.length === 0 && (
            <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-blue-100">
              <Play className="w-16 h-16 text-blue-300 mx-auto mb-4" />
              <h4 className="text-lg font-bold text-blue-900 mb-2">No Videos Available</h4>
              <p className="text-blue-600">Teachers haven't uploaded any videos yet. Check back soon!</p>
            </div>
          )}
          {videos.map((video) => (
            <VideoCard
              key={video._id}
              video={video}
              onPlay={() => setPlayingVideo(video)}
              onDownload={() => handleDownload(video)}
              isDownloading={downloadingIds.has(video._id)}
            />
          ))}
        </div>
      ) : (
        /* ── Offline Videos ── */
        <div className="space-y-4">
          {offlineVideos.length === 0 ? (
            <div className="bg-white rounded-xl p-12 text-center shadow-sm border border-blue-100">
              <Download className="w-16 h-16 text-blue-300 mx-auto mb-4" />
              <h4 className="text-lg font-bold text-blue-900 mb-2">No Downloaded Videos</h4>
              <p className="text-blue-600">Download videos from the "All Videos" tab to watch offline.</p>
            </div>
          ) : (
            <>
              <div className="bg-white rounded-xl p-4 shadow-sm border border-blue-100 flex items-center gap-3">
                <HardDrive className="w-6 h-6 text-blue-600" />
                <div>
                  <p className="font-semibold text-blue-900">{offlineVideos.length} videos downloaded</p>
                  <p className="text-sm text-blue-600">Available without internet</p>
                </div>
              </div>
              {offlineVideos.map((video) => (
                <div key={video.id} className="bg-white rounded-xl shadow-sm border border-blue-100 overflow-hidden hover:shadow-md transition-shadow group">
                  <div className="flex items-center p-4 gap-4">
                    <div className="relative flex-shrink-0">
                      <div className="w-24 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-2xl overflow-hidden">
                        {video.thumbnailUrl ? (
                          <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover" />
                        ) : "🎬"}
                      </div>
                      <div className="absolute bottom-1 right-1 bg-green-500 text-white text-xs px-1.5 py-0.5 rounded-full font-medium">
                        Offline
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-blue-900 truncate">{video.title}</h4>
                      <p className="text-sm text-blue-600 mb-1">{video.subject}</p>
                      <div className="flex items-center gap-3 text-xs text-blue-500">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{formatDuration(video.duration)}</span>
                        {video.size && <span>{formatSize(video.size)}</span>}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setPlayingVideo({ _id: video.id, title: video.title, description: video.description, subjectId: { name: video.subject, icon: "📺", color: "from-blue-500 to-blue-600" }, videoUrl: video.videoUrl, thumbnailUrl: video.thumbnailUrl, duration: video.duration, fileSize: video.size || 0, views: 0, createdAt: "" })}
                        className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
                      >
                        <Play className="w-5 h-5" />
                      </button>
                      <button
                        onClick={() => handleRemoveOffline(video.id)}
                        className="p-2.5 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </>
          )}
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
        <h4 className="font-bold text-blue-900 mb-2">💡 Download Tips</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Download videos on Wi-Fi to save mobile data</li>
          <li>• Downloaded videos work without internet</li>
          <li>• Your progress syncs when you reconnect</li>
        </ul>
      </div>
    </div>
  );
}

function VideoCard({
  video,
  onPlay,
  onDownload,
  isDownloading,
}: {
  video: VideoItem;
  onPlay: () => void;
  onDownload: () => void;
  isDownloading: boolean;
}) {
  const [downloaded, setDownloaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    isVideoDownloaded(video._id).then((value) => {
      if (mounted) setDownloaded(value);
    });

    return () => {
      mounted = false;
    };
  }, [video._id]);

  return (
    <div className="bg-white rounded-xl shadow-sm border border-blue-100 overflow-hidden hover:shadow-md transition-shadow group">
      <div className="flex items-center p-4 gap-4">
        <div className="relative flex-shrink-0 cursor-pointer" onClick={onPlay}>
          <div className="w-24 h-20 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center overflow-hidden">
            {video.thumbnailUrl ? (
              <img src={video.thumbnailUrl} alt={video.title} className="w-full h-full object-cover" />
            ) : (
              <span className="text-2xl">{video.subjectId?.icon || "🎬"}</span>
            )}
          </div>
          <div className="absolute inset-0 bg-black bg-opacity-40 rounded-lg flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Play className="w-8 h-8 text-white" fill="white" />
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <h4 className="font-bold text-blue-900 truncate">{video.title}</h4>
          <p className="text-sm text-blue-600 mb-1">{video.subjectId?.name}</p>
          <div className="flex items-center gap-3 text-xs text-blue-500">
            {video.duration > 0 && <span className="flex items-center gap-1"><Clock className="w-3 h-3"/>{formatDuration(video.duration)}</span>}
            {video.fileSize > 0 && <span>{formatSize(video.fileSize)}</span>}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={onPlay} className="p-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors">
            <Play className="w-5 h-5" />
          </button>
          <button
            onClick={onDownload}
            disabled={isDownloading || downloaded}
            title={downloaded ? "Already downloaded" : "Download for offline"}
            className="p-2.5 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition-colors disabled:opacity-40"
          >
            {isDownloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5" />}
          </button>
        </div>
      </div>
    </div>
  );
}
