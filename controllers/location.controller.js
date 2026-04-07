const mongoose = require("mongoose");
const User = require("../models/user.model");
const state = require("../realtime/state");
const { acceptedFriendIds } = require("../lib/relationships");
const { canReceiveLocationFrom } = require("../lib/locationVisibility");

async function heartbeat(req, res) {
  const { lat, lng, accuracy } = req.body;
  if (typeof lat !== "number" || typeof lng !== "number") {
    return res.status(400).json({ error: "lat and lng required" });
  }
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "Not found" });
  user.lastKnownLocation = {
    lat,
    lng,
    accuracy: typeof accuracy === "number" ? accuracy : undefined,
    updatedAt: new Date(),
  };
  user.presence.lastActiveAt = new Date();
  await user.save();
  await state.setLocation(req.userId, {
    lat,
    lng,
    accuracy,
    timestamp: Date.now(),
  });
  return res.json({ ok: true });
}

async function friendsLocations(req, res) {
  const self = await User.findById(req.userId);
  if (!self) return res.status(404).json({ error: "Not found" });
  const friendIds = acceptedFriendIds(self);
  const targets = await User.find({
    _id: { $in: friendIds.map((id) => new mongoose.Types.ObjectId(id)) },
  });
  const targetById = new Map(targets.map((u) => [String(u._id), u]));

  const allowedIds = friendIds.filter((fid) => {
    const t = targetById.get(fid);
    if (!t) return false;
    return canReceiveLocationFrom(t, self._id);
  });

  const rows = await state.getLocationsForUserIds(allowedIds);
  const payload = rows
    .filter((r) => r.location)
    .map((r) => ({
      userId: r.userId,
      ...r.location,
    }));
  return res.json({ locations: payload });
}

async function getUserLocation(req, res) {
  const uid = req.params.userId;
  if (!mongoose.isValidObjectId(uid)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  if (uid === req.userId) {
    const loc = await state.getLocation(uid);
    return res.json({ userId: uid, location: loc });
  }
  const [self, target] = await Promise.all([
    User.findById(req.userId),
    User.findById(uid),
  ]);
  if (!target) return res.status(404).json({ error: "Not found" });
  const friends = acceptedFriendIds(self);
  if (!friends.includes(String(uid))) {
    return res.status(403).json({ error: "Forbidden" });
  }
  if (!canReceiveLocationFrom(target, self._id)) {
    return res.status(403).json({ error: "Location hidden" });
  }
  const loc = await state.getLocation(uid);
  return res.json({ userId: uid, location: loc });
}

module.exports = { heartbeat, friendsLocations, getUserLocation };
