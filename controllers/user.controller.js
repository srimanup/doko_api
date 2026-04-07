const User = require("../models/user.model");

const publicFields =
  "identity profile locationSharing presence lastKnownLocation createdAt updatedAt relationships";

async function getById(req, res) {
  let userId = req.params.userId;
  let fields = publicFields;

  // Handle the special case where userId is "me"
  if (userId === "me") {
    userId = req.userId;
    // Include auth fields for the current user
    fields += " auth.email";
  }

  const user = await User.findById(userId).select(fields);
  if (!user) return res.status(404).json({ error: "Not found" });
  return res.json(user.toJSON());
}

async function updateMe(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "Not found" });

  // Handle flattened identity fields from frontend
  if (req.body.displayName !== undefined) {
    const displayName = String(req.body.displayName).trim();
    if (displayName.length === 0 || displayName.length > 64) {
      return res.status(400).json({ error: "Invalid display name" });
    }
    user.identity.displayName = displayName;
  }
  if (req.body.username !== undefined) {
    const username = String(req.body.username).trim().toLowerCase();
    if (username.length === 0 || username.length > 32) {
      return res.status(400).json({ error: "Invalid username" });
    }
    // Check uniqueness
    const existing = await User.findOne({
      "identity.username": username,
      _id: { $ne: user._id },
    });
    if (existing) {
      return res.status(400).json({ error: "Username already taken" });
    }
    user.identity.username = username;
  }

  // Handle nested identity object (for backward compatibility)
  if (req.body.identity && typeof req.body.identity === "object") {
    user.identity = {
      ...user.identity.toObject(),
      ...req.body.identity,
    };
  }

  if (req.body.profile && typeof req.body.profile === "object") {
    user.profile = { ...user.profile.toObject(), ...req.body.profile };
  }
  if (
    req.body.locationSharing &&
    typeof req.body.locationSharing === "object"
  ) {
    user.locationSharing = {
      ...user.locationSharing.toObject(),
      ...req.body.locationSharing,
    };
  }
  await user.save();
  return res.json(user.toJSON());
}

async function search(req, res) {
  const q = (req.query.q || "").trim();
  if (q.length < 2) {
    return res.json({ users: [] });
  }
  const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
  const users = await User.find({
    $or: [{ "identity.username": rx }, { "identity.displayName": rx }],
  })
    .limit(25)
    .select("identity profile presence.lastActiveAt");
  return res.json({ users: users.map((u) => u.toJSON()) });
}

module.exports = { getById, updateMe, search };
