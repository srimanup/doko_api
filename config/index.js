require("dotenv").config();

const toInt = (v, fallback) => {
  const n = parseInt(v, 10);
  return Number.isFinite(n) ? n : fallback;
};

module.exports = {
  port: toInt(process.env.PORT, 3000),
  mongodbUri: process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/doko",
  jwtAccessSecret: process.env.JWT_ACCESS_SECRET || "change-me-access",
  jwtRefreshSecret: process.env.JWT_REFRESH_SECRET || "change-me-refresh",
  jwtAccessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || "15m",
  jwtRefreshExpiresInDays: toInt(process.env.JWT_REFRESH_EXPIRES_DAYS, 30),
  cookieNameRefresh: process.env.COOKIE_REFRESH_NAME || "refreshToken",
  redis: {
    url: process.env.REDIS_URL || null,
    username: process.env.REDIS_USERNAME || undefined,
    password: process.env.REDIS_PASSWORD || undefined,
    socket: process.env.REDIS_HOST
      ? {
          host: process.env.REDIS_HOST,
          port: toInt(process.env.REDIS_PORT, 6379),
        }
      : undefined,
  },
  locationTtlSeconds: toInt(process.env.LOCATION_TTL_SECONDS, 3600),
  presenceTtlSeconds: toInt(process.env.PRESENCE_TTL_SECONDS, 120),
};
