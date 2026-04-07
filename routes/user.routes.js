const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const user = require("../controllers/user.controller");

const router = express.Router();

router.use(requireAuth);

router.patch("/me", asyncHandler(user.updateMe));
router.get("/search", asyncHandler(user.search));
router.get("/:userId", asyncHandler(user.getById));

module.exports = router;
