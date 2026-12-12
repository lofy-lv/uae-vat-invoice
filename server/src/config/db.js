import mongoose from 'mongoose';

const redact = (uri) => uri.replace(/\/\/[^@/]+@/, '//***@');

export async function connectDB(uri, logger) {
  if (!uri) {
    logger.fatal('MONGODB_URI is not set. Add it to .env (see .env.example).');
    process.exit(1);
  }

  try {
    const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: 10000 });
    logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
    return conn;
  } catch (err) {
    logger.fatal({ err }, `MongoDB connection failed (${redact(uri)})`);
    process.exit(1);
  }
}
