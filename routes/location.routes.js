const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const loc = require("../controllers/location.controller");

const router = express.Router();

router.use(requireAuth);

router.post("/heartbeat", asyncHandler(loc.heartbeat));
router.get("/friends", asyncHandler(loc.friendsLocations));
router.get("/:userId", asyncHandler(loc.getUserLocation));

module.exports = router;
