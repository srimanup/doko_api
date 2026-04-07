const mongoose = require("mongoose");

const VISIBILITY = ["public", "friends", "private"];
const PARTICIPANT_ROLES = ["creator", "participant"];
const PARTICIPANT_STATUS = ["invited", "accepted", "declined"];

const participantSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    role: {
      type: String,
      enum: PARTICIPANT_ROLES,
      required: true,
    },
    status: {
      type: String,
      enum: PARTICIPANT_STATUS,
      required: true,
    },
    respondedAt: { type: Date },
  },
  { _id: false }
);

const activitySchema = new mongoose.Schema(
  {
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    description: { type: String, trim: true, default: "", maxlength: 4000 },
    location: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
      name: { type: String, trim: true, default: "" },
    },
    time: { type: Date, required: true, index: true },
    visibility: {
      type: String,
      enum: VISIBILITY,
      default: "friends",
    },
    participants: {
      type: [participantSchema],
      default: [],
    },
    stats: {
      acceptedCount: { type: Number, default: 0 },
      invitedCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

activitySchema.index({ "participants.user": 1 });

function recomputeStats(doc) {
  const list = doc.participants || [];
  doc.stats = doc.stats || {};
  doc.stats.acceptedCount = list.filter((p) => p.status === "accepted").length;
  doc.stats.invitedCount = list.filter((p) => p.status === "invited").length;
}

function ensureCreatorParticipant(doc) {
  const creatorId = doc.creator.toString();
  let creatorEntry = doc.participants.find(
    (p) => p.user.toString() === creatorId
  );
  if (!creatorEntry) {
    creatorEntry = {
      user: doc.creator,
      role: "creator",
      status: "accepted",
      respondedAt: new Date(),
    };
    doc.participants.unshift(creatorEntry);
  } else {
    creatorEntry.role = "creator";
    creatorEntry.status = "accepted";
    if (!creatorEntry.respondedAt) creatorEntry.respondedAt = new Date();
  }
}

activitySchema.pre("validate", function activityRules(next) {
  try {
    ensureCreatorParticipant(this);
    recomputeStats(this);
  } catch (e) {
    return next(e);
  }
  const creatorId = this.creator.toString();
  const creatorPart = this.participants.find(
    (p) => p.user.toString() === creatorId
  );
  if (
    !creatorPart ||
    creatorPart.role !== "creator" ||
    creatorPart.status !== "accepted"
  ) {
    return next(
      new Error("Creator must be a participant with role creator and status accepted")
    );
  }
  next();
});

module.exports = mongoose.model("Activity", activitySchema);
module.exports.VISIBILITY = VISIBILITY;
module.exports.PARTICIPANT_ROLES = PARTICIPANT_ROLES;
module.exports.PARTICIPANT_STATUS = PARTICIPANT_STATUS;
