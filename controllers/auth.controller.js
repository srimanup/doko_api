const bcrypt = require("bcryptjs");
const User = require("../models/user.model");
const Session = require("../models/session.model");
const {
  signAccessToken,
  refreshExpiresAt,
  newRefreshTokenValue,
} = require("../utils/tokens");

async function register(req, res) {
  const { username, displayName, email, password, avatarUrl } = req.body;
  if (!username || !displayName || !email || !password) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({
    identity: {
      username: String(username).trim(),
      displayName: String(displayName).trim(),
      avatarUrl: avatarUrl ? String(avatarUrl) : "",
    },
    auth: {
      email: String(email).trim().toLowerCase(),
      passwordHash,
    },
  });
  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = newRefreshTokenValue();
  await Session.create({
    user: user._id,
    refreshToken,
    device: {
      type: req.body.deviceType || "web",
      userAgent: req.get("user-agent") || "",
      ip: req.ip || "",
    },
    expiresAt: refreshExpiresAt(),
  });
  return res.status(201).json({
    user: user.toJSON(),
    accessToken,
    refreshToken,
  });
}

async function login(req, res) {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: "Email and password required" });
  }
  const user = await User.findOne({
    "auth.email": String(email).trim().toLowerCase(),
  }).select("+auth.passwordHash");
  if (!user) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  const ok = await bcrypt.compare(password, user.auth.passwordHash);
  if (!ok) {
    return res.status(401).json({ error: "Invalid credentials" });
  }
  user.presence.lastActiveAt = new Date();
  await user.save();
  const accessToken = signAccessToken(user._id.toString());
  const refreshToken = newRefreshTokenValue();
  await Session.create({
    user: user._id,
    refreshToken,
    device: {
      type: req.body.deviceType || "web",
      userAgent: req.get("user-agent") || "",
      ip: req.ip || "",
    },
    expiresAt: refreshExpiresAt(),
  });
  const u = user.toObject();
  delete u.auth?.passwordHash;
  return res.json({ user: u, accessToken, refreshToken });
}

async function refresh(req, res) {
  const refreshToken = req.body.refreshToken;
  if (!refreshToken) {
    return res.status(400).json({ error: "refreshToken required" });
  }
  const session = await Session.findOne({ refreshToken, isRevoked: false });
  if (!session || session.expiresAt < new Date()) {
    return res.status(401).json({ error: "Invalid session" });
  }
  session.lastUsedAt = new Date();
  await session.save();
  const accessToken = signAccessToken(session.user.toString());
  return res.json({ accessToken });
}

async function logout(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(400).json({ error: "refreshToken required" });
  }
  await Session.updateOne(
    { refreshToken, user: req.userId },
    { $set: { isRevoked: true } },
  );
  return res.status(204).send();
}

async function logoutAll(req, res) {
  await Session.updateMany(
    { user: req.userId, isRevoked: false },
    { $set: { isRevoked: true } },
  );
  return res.status(204).send();
}

async function me(req, res) {
  const user = await User.findById(req.userId);
  if (!user) return res.status(404).json({ error: "Not found" });
  return res.json(user.toJSON());
}

module.exports = {
  register,
  login,
  refresh,
  logout,
  logoutAll,
  me,
};
