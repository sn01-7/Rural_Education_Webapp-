import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface StudentProfile {
  id: string;
  name: string;
  avatarColor: string;
  token: string;
  refreshToken: string;
  pinHash?: string;
  role: 'student';
}

interface ProfileState {
  profiles: StudentProfile[];
  addProfile: (profile: StudentProfile) => void;
  updateProfile: (id: string, updates: Partial<StudentProfile>) => void;
  removeProfile: (id: string) => void;
  setPinHash: (id: string, pinHash: string) => void;
}

const PASTEL_COLORS = [
  '#FFB3BA', '#FFDFBA', '#FFFFBA', '#BAFFC9',
  '#BAE1FF', '#E8BAFF', '#FFD9BA', '#C9BAFF',
];

export function getRandomPastelColor(): string {
  return PASTEL_COLORS[Math.floor(Math.random() * PASTEL_COLORS.length)];
}

export const useProfileStore = create<ProfileState>()(
  persist(
    (set) => ({
      profiles: [],

      addProfile: (profile) =>
        set((state) => {
          const exists = state.profiles.some((p) => p.id === profile.id);
          if (exists) {
            return {
              profiles: state.profiles.map((p) =>
                p.id === profile.id ? { ...p, token: profile.token, refreshToken: profile.refreshToken } : p
              ),
            };
          }
          return { profiles: [...state.profiles, profile] };
        }),

      updateProfile: (id, updates) =>
        set((state) => ({
          profiles: state.profiles.map((p) => (p.id === id ? { ...p, ...updates } : p)),
        })),

      removeProfile: (id) =>
        set((state) => ({
          profiles: state.profiles.filter((p) => p.id !== id),
        })),

      setPinHash: (id, pinHash) =>
        set((state) => ({
          profiles: state.profiles.map((p) => (p.id === id ? { ...p, pinHash } : p)),
        })),
    }),
    {
      name: 'edulearn_profiles',
    }
  )
);
