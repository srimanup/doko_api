const mongoose = require("mongoose");

const RELATIONSHIP_STATUSES = ["pending", "accepted", "blocked"];
const LOCATION_MODES = ["everyone", "friends", "selected", "ghost"];
const PRECISION_MODES = ["exact", "approximate"];

const relationshipSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: RELATIONSHIP_STATUSES,
      required: true,
    },
    initiatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    identity: {
      username: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        lowercase: true,
        maxlength: 32,
        index: true,
      },
      displayName: {
        type: String,
        required: true,
        trim: true,
        maxlength: 64,
      },
      avatarUrl: {
        type: String,
        trim: true,
        default: "",
      },
    },
    auth: {
      email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true,
        trim: true,
        index: true,
      },
      passwordHash: {
        type: String,
        required: true,
        select: false,
      },
    },
    profile: {
      bio: {
        type: String,
        maxlength: 120,
        default: "",
      },
      status: {
        type: String,
        trim: true,
        maxlength: 140,
        default: "",
      },
    },
    relationships: {
      type: [relationshipSchema],
      default: [],
    },
    locationSharing: {
      mode: {
        type: String,
        enum: LOCATION_MODES,
        default: "friends",
      },
      selectedUsers: {
        type: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
        default: [],
      },
      precision: {
        type: String,
        enum: PRECISION_MODES,
        default: "approximate",
      },
    },
    lastKnownLocation: {
      lat: { type: Number },
      lng: { type: Number },
      accuracy: { type: Number },
      updatedAt: { type: Date },
    },
    presence: {
      isOnline: { type: Boolean, default: false },
      lastActiveAt: { type: Date },
    },
  },
  { timestamps: true },
);

userSchema.pre("validate", function relationshipUniqueness(next) {
  if (!this.relationships?.length) return next();
  const ids = this.relationships.map((r) => r.user.toString());
  if (new Set(ids).size !== ids.length) {
    return next(new Error("Duplicate relationship entries for the same user"));
  }
  next();
});

userSchema.methods.getFriendIds = function getFriendIds() {
  return this.relationships
    .filter((r) => r.status === "accepted")
    .map((r) => r.user);
};

userSchema.methods.toPublicJSON = function toPublicJSON() {
  const o = this.toObject({ virtuals: true });
  delete o.auth;
  return o;
};

userSchema.set("toJSON", {
  virtuals: true,
  transform(_doc, ret) {
    delete ret.auth?.passwordHash;
    if (ret.auth && Object.keys(ret.auth).length === 0) delete ret.auth;

    // Flatten identity fields to top level for frontend compatibility
    if (ret.identity) {
      ret.displayName = ret.identity.displayName;
      ret.username = ret.identity.username;
      // Keep identity object for backward compatibility but flatten main fields
    }

    // Flatten auth email to top level
    if (ret.auth?.email) {
      ret.email = ret.auth.email;
    }

    return ret;
  },
});

module.exports = mongoose.model("User", userSchema);
module.exports.RELATIONSHIP_STATUSES = RELATIONSHIP_STATUSES;
module.exports.LOCATION_MODES = LOCATION_MODES;
module.exports.PRECISION_MODES = PRECISION_MODES;
