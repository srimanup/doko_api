const { getRedis } = require("../services/redis.client");
const config = require("../config");

const P = "doko:";

async function setOnline(userId, socketId) {
  const redis = await getRedis();
  const uid = String(userId);
  await redis.set(`${P}online:${uid}`, socketId, {
    EX: config.presenceTtlSeconds,
  });
}

async function refreshPresenceTtl(userId) {
  const redis = await getRedis();
  const uid = String(userId);
  await redis.expire(`${P}online:${uid}`, config.presenceTtlSeconds);
}

async function setOffline(userId) {
  const redis = await getRedis();
  await redis.del(`${P}online:${String(userId)}`);
}

async function isOnline(userId) {
  const redis = await getRedis();
  const v = await redis.get(`${P}online:${String(userId)}`);
  return Boolean(v);
}

async function setLocation(userId, payload) {
  const redis = await getRedis();
  const uid = String(userId);
  const body = JSON.stringify({
    lat: payload.lat,
    lng: payload.lng,
    accuracy: payload.accuracy,
    timestamp: payload.timestamp ?? Date.now(),
  });
  await redis.set(`${P}loc:${uid}`, body, { EX: config.locationTtlSeconds });
}

async function getLocation(userId) {
  const redis = await getRedis();
  const raw = await redis.get(`${P}loc:${String(userId)}`);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function getLocationsForUserIds(userIds) {
  if (!userIds.length) return [];
  const redis = await getRedis();
  const keys = userIds.map((id) => `${P}loc:${String(id)}`);
  const values = await redis.mGet(keys);
  return userIds.map((id, i) => {
    const raw = values[i];
    if (!raw) return { userId: String(id), location: null };
    try {
      return { userId: String(id), location: JSON.parse(raw) };
    } catch {
      return { userId: String(id), location: null };
    }
  });
}

module.exports = {
  setOnline,
  setOffline,
  isOnline,
  setLocation,
  getLocation,
  getLocationsForUserIds,
  refreshPresenceTtl,
};
