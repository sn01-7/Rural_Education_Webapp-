import { openDB, IDBPDatabase } from 'idb';

const DB_NAME = 'edulearn-offline';
const DB_VERSION = 1;

interface OfflineDB {
  videos: {
    key: string;
    value: {
      id: string;
      title: string;
      description: string;
      subject: string;
      subjectId: string;
      duration: number;
      thumbnailUrl: string;
      videoUrl: string;
      downloadedAt: number;
      size?: number;
    };
  };
  progress: {
    key: string;
    value: {
      videoId: string;
      watchTimeSeconds: number;
      completed: boolean;
      pendingSync: boolean;
      lastUpdated: number;
    };
  };
}

let dbPromise: Promise<IDBPDatabase<OfflineDB>> | null = null;

function getDB(): Promise<IDBPDatabase<OfflineDB>> {
  if (!dbPromise) {
    dbPromise = openDB<OfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('videos')) {
          db.createObjectStore('videos', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('progress')) {
          db.createObjectStore('progress', { keyPath: 'videoId' });
        }
      },
    });
  }
  return dbPromise;
}

// ─── Videos ──────────────────────────────────────────────────
export const saveVideoOffline = async (video: OfflineDB['videos']['value']): Promise<void> => {
  const db = await getDB();
  await db.put('videos', { ...video, downloadedAt: Date.now() });
};

export const getOfflineVideos = async (): Promise<OfflineDB['videos']['value'][]> => {
  const db = await getDB();
  return db.getAll('videos');
};

export const removeOfflineVideo = async (id: string): Promise<void> => {
  const db = await getDB();
  await db.delete('videos', id);
};

export const isVideoDownloaded = async (id: string): Promise<boolean> => {
  const db = await getDB();
  const video = await db.get('videos', id);
  return !!video;
};

// ─── Progress sync queue ──────────────────────────────────────
export const saveProgressOffline = async (
  videoId: string,
  watchTimeSeconds: number,
  completed: boolean
): Promise<void> => {
  const db = await getDB();
  await db.put('progress', {
    videoId,
    watchTimeSeconds,
    completed,
    pendingSync: true,
    lastUpdated: Date.now(),
  });
};

export const getPendingProgressSync = async (): Promise<OfflineDB['progress']['value'][]> => {
  const db = await getDB();
  const all = await db.getAll('progress');
  return all.filter((p) => p.pendingSync);
};

export const markProgressSynced = async (videoId: string): Promise<void> => {
  const db = await getDB();
  const record = await db.get('progress', videoId);
  if (record) {
    await db.put('progress', { ...record, pendingSync: false });
  }
};
