const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const pres = require("../controllers/presence.controller");

const router = express.Router();

router.use(requireAuth);

router.get("/friends", asyncHandler(pres.friendsPresence));
router.get("/:userId", asyncHandler(pres.userPresence));

module.exports = router;
