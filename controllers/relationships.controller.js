const mongoose = require("mongoose");
const User = require("../models/user.model");
const { relIndex, getRel } = require("../lib/relationships");

async function loadPair(selfId, otherId) {
  const [self, other] = await Promise.all([
    User.findById(selfId),
    User.findById(otherId),
  ]);
  return { self, other };
}

async function request(req, res) {
  const targetId = req.params.userId;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  if (targetId === req.userId) {
    return res.status(400).json({ error: "Cannot request yourself" });
  }
  const { self, other } = await loadPair(req.userId, targetId);
  if (!other) return res.status(404).json({ error: "User not found" });

  const existingSelf = getRel(self, targetId);
  const existingTheir = getRel(other, self._id);
  if (existingSelf?.status === "accepted") {
    return res.status(400).json({ error: "Already friends" });
  }
  if (existingSelf?.status === "blocked" || existingTheir?.status === "blocked") {
    return res.status(403).json({ error: "Blocked" });
  }
  if (existingSelf?.status === "pending") {
    return res.status(400).json({ error: "Request already pending" });
  }

  self.relationships.push({
    user: other._id,
    status: "pending",
    initiatedBy: self._id,
    createdAt: new Date(),
  });
  other.relationships.push({
    user: self._id,
    status: "pending",
    initiatedBy: self._id,
    createdAt: new Date(),
  });
  await Promise.all([self.save(), other.save()]);
  return res.status(201).json({ ok: true });
}

async function accept(req, res) {
  const targetId = req.params.userId;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  const { self, other } = await loadPair(req.userId, targetId);
  if (!other) return res.status(404).json({ error: "User not found" });

  const mine = getRel(self, targetId);
  const theirs = getRel(other, self._id);
  if (!mine || mine.status !== "pending") {
    return res.status(400).json({ error: "No pending request" });
  }
  if (String(mine.initiatedBy) === String(self._id)) {
    return res.status(400).json({ error: "Cannot accept your own outgoing request" });
  }
  mine.status = "accepted";
  if (theirs) theirs.status = "accepted";
  await Promise.all([self.save(), other.save()]);
  return res.json({ ok: true });
}

async function reject(req, res) {
  const targetId = req.params.userId;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  const { self, other } = await loadPair(req.userId, targetId);
  if (!other) return res.status(404).json({ error: "User not found" });

  const i = relIndex(self, targetId);
  const j = relIndex(other, self._id);
  if (i !== -1 && self.relationships[i].status === "pending") {
    self.relationships.splice(i, 1);
  }
  if (j !== -1 && other.relationships[j].status === "pending") {
    other.relationships.splice(j, 1);
  }
  await Promise.all([self.save(), other.save()]);
  return res.json({ ok: true });
}

async function remove(req, res) {
  const targetId = req.params.userId;
  if (!mongoose.isValidObjectId(targetId)) {
    return res.status(400).json({ error: "Invalid user" });
  }
  const { self, other } = await loadPair(req.userId, targetId);
  if (!other) return res.status(404).json({ error: "User not found" });

  const i = relIndex(self, targetId);
  const j = relIndex(other, self._id);
  if (i !== -1) self.relationships.splice(i, 1);
  if (j !== -1) other.relationships.splice(j, 1);
  await Promise.all([self.save(), other.save()]);
  return res.json({ ok: true });
}

async function list(req, res) {
  const self = await User.findById(req.userId);
  if (!self) return res.status(404).json({ error: "Not found" });
  const acceptedIds = self.relationships
    .filter((r) => r.status === "accepted")
    .map((r) => r.user);
  const friends = await User.find({ _id: { $in: acceptedIds } }).select(
    "identity profile presence.lastActiveAt"
  );
  return res.json({ friends: friends.map((u) => u.toJSON()) });
}

async function incoming(req, res) {
  const self = await User.findById(req.userId);
  if (!self) return res.status(404).json({ error: "Not found" });
  const pending = self.relationships.filter(
    (r) =>
      r.status === "pending" && String(r.initiatedBy) !== String(self._id)
  );
  const fromIds = pending.map((r) => r.user);
  const users = await User.find({ _id: { $in: fromIds } }).select(
    "identity profile createdAt"
  );
  const map = new Map(users.map((u) => [String(u._id), u]));
  const out = pending.map((r) => ({
    user: map.get(String(r.user))?.toJSON() ?? { _id: r.user },
    createdAt: r.createdAt,
  }));
  return res.json({ requests: out });
}

async function outgoing(req, res) {
  const self = await User.findById(req.userId);
  if (!self) return res.status(404).json({ error: "Not found" });
  const pending = self.relationships.filter(
    (r) =>
      r.status === "pending" && String(r.initiatedBy) === String(self._id)
  );
  const toIds = pending.map((r) => r.user);
  const users = await User.find({ _id: { $in: toIds } }).select(
    "identity profile createdAt"
  );
  const map = new Map(users.map((u) => [String(u._id), u]));
  const out = pending.map((r) => ({
    user: map.get(String(r.user))?.toJSON() ?? { _id: r.user },
    createdAt: r.createdAt,
  }));
  return res.json({ requests: out });
}

module.exports = {
  request,
  accept,
  reject,
  remove,
  list,
  incoming,
  outgoing,
};
