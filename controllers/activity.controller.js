const mongoose = require("mongoose");
const Activity = require("../models/activity.model");
const User = require("../models/user.model");
const { acceptedFriendIds } = require("../lib/relationships");

async function loadCreatorFriends(creatorId) {
  const creator = await User.findById(creatorId);
  if (!creator) return new Set();
  return new Set(acceptedFriendIds(creator));
}

async function canViewActivity(viewerId, activity) {
  const vid = String(viewerId);
  const isParticipant = activity.participants.some(
    (p) => String(p.user) === vid
  );
  if (isParticipant) return true;
  if (activity.visibility === "public") return true;
  if (activity.visibility === "private") return false;
  if (activity.visibility === "friends") {
    const friends = await loadCreatorFriends(activity.creator);
    return friends.has(vid);
  }
  return false;
}

async function create(req, res) {
  const { title, description, location, time, visibility } = req.body;
  if (!title || !location?.lat || !location?.lng || !time) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const activity = await Activity.create({
    creator: req.userId,
    title,
    description: description ?? "",
    location: {
      lat: location.lat,
      lng: location.lng,
      name: location.name ?? "",
    },
    time: new Date(time),
    visibility: visibility ?? "friends",
    participants: [],
  });
  return res.status(201).json({ activity });
}

async function getById(req, res) {
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  const ok = await canViewActivity(req.userId, activity);
  if (!ok) return res.status(403).json({ error: "Forbidden" });
  return res.json({ activity });
}

async function update(req, res) {
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  if (String(activity.creator) !== String(req.userId)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const { title, description, location, time, visibility } = req.body;
  if (title !== undefined) activity.title = title;
  if (description !== undefined) activity.description = description;
  if (location) {
    const prev =
      activity.location?.toObject?.() ?? activity.location ?? {};
    activity.location = { ...prev, ...location };
  }
  if (time !== undefined) activity.time = new Date(time);
  if (visibility !== undefined) activity.visibility = visibility;
  await activity.save();
  return res.json({ activity });
}

async function remove(req, res) {
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  if (String(activity.creator) !== String(req.userId)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  await activity.deleteOne();
  return res.status(204).send();
}

async function invite(req, res) {
  const { userIds } = req.body;
  if (!Array.isArray(userIds) || !userIds.length) {
    return res.status(400).json({ error: "userIds array required" });
  }
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  if (String(activity.creator) !== String(req.userId)) {
    return res.status(403).json({ error: "Forbidden" });
  }
  const self = await User.findById(req.userId);
  const friendSet = new Set(acceptedFriendIds(self));
  for (const rawId of userIds) {
    if (!mongoose.isValidObjectId(rawId)) continue;
    const idStr = String(rawId);
    if (idStr === String(activity.creator)) continue;
    if (!friendSet.has(idStr)) continue;
    const exists = activity.participants.some((p) => String(p.user) === idStr);
    if (exists) continue;
    activity.participants.push({
      user: rawId,
      role: "participant",
      status: "invited",
    });
  }
  await activity.save();
  return res.json({ activity });
}

async function acceptInvite(req, res) {
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  const p = activity.participants.find(
    (x) => String(x.user) === String(req.userId)
  );
  if (!p || p.status !== "invited") {
    return res.status(400).json({ error: "No invitation" });
  }
  p.status = "accepted";
  p.respondedAt = new Date();
  await activity.save();
  return res.json({ activity });
}

async function declineInvite(req, res) {
  const activity = await Activity.findById(req.params.activityId);
  if (!activity) return res.status(404).json({ error: "Not found" });
  const p = activity.participants.find(
    (x) => String(x.user) === String(req.userId)
  );
  if (!p || p.status !== "invited") {
    return res.status(400).json({ error: "No invitation" });
  }
  p.status = "declined";
  p.respondedAt = new Date();
  await activity.save();
  return res.json({ activity });
}

async function listInvitations(req, res) {
  const list = await Activity.find({
    participants: {
      $elemMatch: { user: req.userId, status: "invited" },
    },
  })
    .sort({ time: 1 })
    .limit(100);
  return res.json({ activities: list });
}

async function listUpcoming(req, res) {
  const now = new Date();
  const list = await Activity.find({
    time: { $gt: now },
    participants: {
      $elemMatch: { user: req.userId, status: "accepted" },
    },
  })
    .sort({ time: 1 })
    .limit(100);
  return res.json({ activities: list });
}

async function listMine(req, res) {
  const list = await Activity.find({ creator: req.userId })
    .sort({ time: 1 })
    .limit(100);
  return res.json({ activities: list });
}

async function listParticipants(req, res) {
  const activity = await Activity.findById(req.params.activityId).populate(
    "participants.user",
    "identity profile"
  );
  if (!activity) return res.status(404).json({ error: "Not found" });
  const ok = await canViewActivity(req.userId, activity);
  if (!ok) return res.status(403).json({ error: "Forbidden" });
  return res.json({ participants: activity.participants });
}

module.exports = {
  create,
  getById,
  update,
  remove,
  invite,
  acceptInvite,
  declineInvite,
  listInvitations,
  listUpcoming,
  listMine,
  listParticipants,
};
