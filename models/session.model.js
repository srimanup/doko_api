const mongoose = require("mongoose");

const DEVICE_TYPES = ["web", "ios", "android"];

const sessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    refreshToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    device: {
      type: {
        type: String,
        enum: DEVICE_TYPES,
        default: "web",
      },
      userAgent: { type: String, default: "" },
      ip: { type: String, default: "" },
    },
    socketId: { type: String, default: null },
    isRevoked: { type: Boolean, default: false, index: true },
    expiresAt: { type: Date, required: true },
    lastUsedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

module.exports = mongoose.model("Session", sessionSchema);
module.exports.DEVICE_TYPES = DEVICE_TYPES;
