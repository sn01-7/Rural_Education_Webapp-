import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { User, UserRole } from '../models/User';

interface StoredDevUser {
  id?: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  grade?: string;
  schoolName?: string;
  profilePicture?: string;
  isActive: boolean;
}

const storePath = process.env.DEV_USERS_STORE_PATH || path.resolve(process.cwd(), '.dev-users.json');

const readStore = (): StoredDevUser[] => {
  if (!fs.existsSync(storePath)) return [];
  try {
    const raw = fs.readFileSync(storePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeStore = (users: StoredDevUser[]) => {
  fs.writeFileSync(storePath, JSON.stringify(users, null, 2));
};

export const persistDevUserById = async (userId: string): Promise<void> => {
  const user = await User.findById(userId).select('+password');
  if (!user) return;

  const existing = readStore();
  const updatedUser: StoredDevUser = {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    passwordHash: user.password,
    role: user.role,
    grade: user.grade,
    schoolName: user.schoolName,
    profilePicture: user.profilePicture,
    isActive: user.isActive,
  };

  const filtered = existing.filter((entry) => entry.email !== user.email);
  filtered.push(updatedUser);
  writeStore(filtered);
};

export const hydrateDevUsersIntoDatabase = async (): Promise<number> => {
  const storedUsers = readStore();
  let changedStore = false;
  let restored = 0;

  for (const [index, stored] of storedUsers.entries()) {
    const existing = await User.findOne({ email: stored.email }).select('_id');
    if (existing) {
      // Backfill IDs in existing store entries so future restarts keep stable identities.
      if (!stored.id) {
        storedUsers[index] = { ...stored, id: existing._id.toString() };
        changedStore = true;
      }
      continue;
    }

    await User.collection.insertOne({
      ...(stored.id ? { _id: new mongoose.Types.ObjectId(stored.id) } : {}),
      name: stored.name,
      email: stored.email,
      password: stored.passwordHash,
      role: stored.role,
      grade: stored.grade,
      schoolName: stored.schoolName,
      profilePicture: stored.profilePicture,
      isActive: stored.isActive,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    if (!stored.id) {
      const created = await User.findOne({ email: stored.email }).select('_id').lean();
      if (created?._id) {
        storedUsers[index] = { ...stored, id: created._id.toString() };
        changedStore = true;
      }
    }

    restored += 1;
  }

  if (changedStore) {
    writeStore(storedUsers);
  }

  return restored;
};
