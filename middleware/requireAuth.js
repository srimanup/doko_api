const jwt = require("jsonwebtoken");
const config = require("../config");

module.exports = function requireAuth(req, res, next) {
  const header = req.headers.authorization;
  const token =
    header?.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) {
    return res.status(401).json({ error: "Unauthorized" });
  }
  try {
    const decoded = jwt.verify(token, config.jwtAccessSecret);
    if (!decoded?.sub) {
      return res.status(401).json({ error: "Unauthorized" });
    }
    req.userId = decoded.sub;
    return next();
  } catch {
    return res.status(401).json({ error: "Unauthorized" });
  }
}
