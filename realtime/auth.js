const jwt = require("jsonwebtoken");
const config = require("../config");

function attachSocketAuth(io) {
  io.use((socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        socket.handshake.query?.token ||
        null;
      if (!token || typeof token !== "string") {
        return next(new Error("Unauthorized"));
      }
      const decoded = jwt.verify(token, config.jwtAccessSecret);
      if (!decoded?.sub) {
        return next(new Error("Unauthorized"));
      }
      socket.userId = decoded.sub;
      return next();
    } catch {
      return next(new Error("Unauthorized"));
    }
  });
}

module.exports = attachSocketAuth;
