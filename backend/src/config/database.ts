import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { config } from './env';
import { hydrateDevUsersIntoDatabase } from '../services/devUserStore';

let memoryServer: MongoMemoryServer | null = null;

const hydrateDevUsers = async () => {
  if (config.nodeEnv !== 'development') return;
  try {
    const restored = await hydrateDevUsersIntoDatabase();
    if (restored > 0) {
      console.log(`🧩 Restored ${restored} persisted dev user(s) into database.`);
    }
  } catch (error) {
    console.warn('⚠️  Failed to restore dev users:', error);
  }
};

export const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(config.mongoUri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    await hydrateDevUsers();
  } catch (error) {
    if (config.nodeEnv === 'development') {
      try {
        console.warn('⚠️  Primary MongoDB unavailable. Starting in-memory MongoDB for development.');
        memoryServer = await MongoMemoryServer.create();
        const memoryUri = memoryServer.getUri('rural-education-dev');
        const conn = await mongoose.connect(memoryUri);
        console.log(`✅ In-memory MongoDB Connected: ${conn.connection.host}`);
        await hydrateDevUsers();
        return;
      } catch (memoryError) {
        console.error('❌ In-memory MongoDB startup failed:', memoryError);
      }
    }

    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected. Attempting to reconnect...');
});

mongoose.connection.on('reconnected', () => {
  console.log('✅ MongoDB reconnected.');
});

const gracefulShutdown = async () => {
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
};

process.on('SIGINT', gracefulShutdown);
process.on('SIGTERM', gracefulShutdown);
