const { createClient } = require("redis");
const config = require("../config");

let client;
let connectPromise;

function buildOptions() {
  if (config.redis.url) {
    return { url: config.redis.url };
  }
  const socket = config.redis.socket;
  if (!socket) {
    return { url: "redis://127.0.0.1:6379" };
  }
  return {
    username: config.redis.username || undefined,
    password: config.redis.password || undefined,
    socket,
  };
}

async function getRedis() {
  if (client?.isOpen) return client;
  if (!connectPromise) {
    client = createClient(buildOptions());
    client.on("error", (err) => {
      console.error("Redis error:", err.message);
    });
    connectPromise = client.connect().then(() => client);
  }
  return connectPromise;
}

async function quitRedis() {
  if (client?.isOpen) {
    await client.quit();
  }
  client = undefined;
  connectPromise = undefined;
}

module.exports = { getRedis, quitRedis };
