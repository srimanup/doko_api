const mongoose = require("mongoose");
const http = require("http");
const { Server } = require("socket.io");
const config = require("./config");
const app = require("./app");
const socketAuth = require("./realtime/auth");
const state = require("./realtime/state");
const User = require("./models/user.model");
const { canReceiveLocationFrom } = require("./lib/locationVisibility");
const { getRedis, quitRedis } = require("./services/redis.client");

async function main() {
  await mongoose.connect(config.mongodbUri);
  console.log("MongoDB connected");

  await getRedis();
  console.log("Redis connected");

  const server = http.createServer(app);

  const io = new Server(server, {
    cors: {
      origin: true,
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  socketAuth(io);

  io.on("connection", (socket) => {
    const userId = socket.userId;
    console.log("User connected:", userId);

    state.setOnline(userId, socket.id);
    socket.join(String(userId));

    socket.on("map:join", async () => {
      try {
        const me = await User.findById(userId);
        if (!me) return;

        const friendIds = me.getFriendIds().map((id) => id.toString());
        if (!friendIds.length) {
          socket.emit("friends:locations", []);
          return;
        }

        const friends = await User.find({ _id: { $in: friendIds } });
        const byId = new Map(friends.map((u) => [String(u._id), u]));

        const visibleFriends = [];
        for (const fid of friendIds) {
          const friendDoc = byId.get(fid);
          if (!friendDoc) continue;
          if (!canReceiveLocationFrom(friendDoc, me._id)) continue;
          if (!(await state.isOnline(fid))) continue;
          const loc = await state.getLocation(fid);
          if (loc) {
            visibleFriends.push({
              userId: fid,
              ...loc,
            });
          }
        }

        socket.emit("friends:locations", visibleFriends);
      } catch (err) {
        console.error("map:join error", err);
      }
    });

    socket.on("location:update", async (data) => {
      try {
        const uid = String(socket.userId);

        const location = {
          lat: data.lat,
          lng: data.lng,
          accuracy: data.accuracy,
          timestamp: Date.now(),
        };

        await state.setLocation(uid, location);
        await state.refreshPresenceTtl(uid);

        const me = await User.findById(uid);
        if (!me) return;

        const friendIds = me.getFriendIds().map((id) => id.toString());
        const friends = await User.find({ _id: { $in: friendIds } });
        const byId = new Map(friends.map((u) => [String(u._id), u]));

        for (const fid of friendIds) {
          const friendDoc = byId.get(fid);
          if (!friendDoc) continue;
          if (!canReceiveLocationFrom(me, fid)) continue;
          if (await state.isOnline(fid)) {
            io.to(fid).emit("friend:moved", {
              userId: uid,
              ...location,
            });
          }
        }
      } catch (err) {
        console.error("location:update error", err);
      }
    });

    socket.on("disconnect", async () => {
      const uid = String(userId);
      console.log("User disconnected:", uid);

      await state.setOffline(uid);

      const me = await User.findById(uid);
      if (!me) return;

      const friendIds = me.getFriendIds().map((id) => id.toString());
      for (const fid of friendIds) {
        if (await state.isOnline(fid)) {
          io.to(fid).emit("friend:offline", { userId: uid });
        }
      }
    });
  });

  server.listen(config.port, "0.0.0.0", () => {
    console.log(`Server listening on http://0.0.0.0:${config.port}`);
  });

  const shutdown = async () => {
    await quitRedis();
    await mongoose.disconnect();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
