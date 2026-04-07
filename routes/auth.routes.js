const express = require("express");
const rateLimit = require("express-rate-limit");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const auth = require("../controllers/auth.controller");

const router = express.Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
});

router.post("/register", authLimiter, asyncHandler(auth.register));
router.post("/login", authLimiter, asyncHandler(auth.login));
router.post("/refresh", authLimiter, asyncHandler(auth.refresh));
router.post("/logout", requireAuth, asyncHandler(auth.logout));
router.post("/logout-all", requireAuth, asyncHandler(auth.logoutAll));
router.get("/me", requireAuth, asyncHandler(auth.me));

module.exports = router;
