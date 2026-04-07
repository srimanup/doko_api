const mongoose = require("mongoose");
const User = require("../models/user.model");
const state = require("../realtime/state");
const { acceptedFriendIds } = require("../lib/relationships");

async function friendsPresence(req, res) {
  const self = await User.findById(req.userId);
  if (!self) return res.status(404).json({ error: "Not found" });
  const ids = acceptedFriendIds(self);
  const users = await User.find({
    _id: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) },
  }).select("identity presence.lastActiveAt");
  const out = [];
  for (const u of users) {
    const online = await state.isOnline(u._id);
    out.push({
      userId: String(u._id),
      isOnline: online,
      lastActiveAt: u.presence?.lastActiveAt,
      identity: u.identity,
    });
  }
  return res.json({ friends: out });
}

async function userPresence(req, res) {
  const uid = req.params.userId;
  if (!mongoose.isValidObjectId(uid)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  const self = await User.findById(req.userId);
  const target = await User.findById(uid).select("identity presence.lastActiveAt");
  if (!target) return res.status(404).json({ error: "Not found" });
  if (String(uid) !== String(req.userId)) {
    const friends = acceptedFriendIds(self);
    if (!friends.includes(String(uid))) {
      return res.status(403).json({ error: "Forbidden" });
    }
  }
  const online = await state.isOnline(uid);
  return res.json({
    userId: uid,
    isOnline: online,
    lastActiveAt: target.presence?.lastActiveAt,
    identity: target.identity,
  });
}

module.exports = { friendsPresence, userPresence };
