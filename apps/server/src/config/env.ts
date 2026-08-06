import dotenv from 'dotenv';
dotenv.config();

const requiredEnv = ['DATABASE_URL', 'JWT_SECRET', 'REDIS_URL'];

for (const envVar of requiredEnv) {
  if (!process.env[envVar]) {
    console.error(`CRITICAL ERROR: Missing required environment variable: ${envVar}`);
    process.exit(1);
  }
}

export const ENV = {
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  REDIS_URL: process.env.REDIS_URL!,
  PORT: parseInt(process.env.PORT || '5000', 10),
};
