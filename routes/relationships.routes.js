const express = require("express");
const asyncHandler = require("../middleware/asyncHandler");
const requireAuth = require("../middleware/requireAuth");
const rel = require("../controllers/relationships.controller");

const router = express.Router();

router.use(requireAuth);

router.post("/request/:userId", asyncHandler(rel.request));
router.post("/accept/:userId", asyncHandler(rel.accept));
router.post("/reject/:userId", asyncHandler(rel.reject));
router.delete("/remove/:userId", asyncHandler(rel.remove));

router.get("/list", asyncHandler(rel.list));
router.get("/requests/incoming", asyncHandler(rel.incoming));
router.get("/requests/outgoing", asyncHandler(rel.outgoing));

module.exports = router;
