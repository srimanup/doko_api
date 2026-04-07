const jwt = require("jsonwebtoken");
const { v4: uuidv4 } = require("uuid");
const config = require("../config");

function signAccessToken(userId) {
  return jwt.sign({ sub: userId }, config.jwtAccessSecret, {
    expiresIn: config.jwtAccessExpiresIn,
  });
}

function refreshExpiresAt() {
  const d = new Date();
  d.setDate(d.getDate() + config.jwtRefreshExpiresInDays);
  return d;
}

function newRefreshTokenValue() {
  return uuidv4() + "." + uuidv4();
}

module.exports = {
  signAccessToken,
  refreshExpiresAt,
  newRefreshTokenValue,
};
