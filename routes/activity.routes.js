const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const act = require("../controllers/activity.controller");

const router = express.Router();

router.use(requireAuth);

router.get("/invitations", asyncHandler(act.listInvitations));
router.get("/upcoming", asyncHandler(act.listUpcoming));
router.get("/mine", asyncHandler(act.listMine));

router.post("/", asyncHandler(act.create));

router.get("/:activityId/participants", asyncHandler(act.listParticipants));
router.get("/:activityId", asyncHandler(act.getById));
router.patch("/:activityId", asyncHandler(act.update));
router.delete("/:activityId", asyncHandler(act.remove));

router.post("/:activityId/invite", asyncHandler(act.invite));
router.post("/:activityId/accept", asyncHandler(act.acceptInvite));
router.post("/:activityId/decline", asyncHandler(act.declineInvite));

module.exports = router;
