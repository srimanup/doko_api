const express = require("express");
const helmet = require("helmet");
const cors = require("cors");
const cookieParser = require("cookie-parser");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const relationshipsRoutes = require("./routes/relationships.routes");
const locationRoutes = require("./routes/location.routes");
const presenceRoutes = require("./routes/presence.routes");
const activityRoutes = require("./routes/activity.routes");

const app = express();

app.use(helmet());
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/health", (_req, res) => res.json({ ok: true }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/relationships", relationshipsRoutes);
app.use("/api/location", locationRoutes);
app.use("/api/presence", presenceRoutes);
app.use("/api/activities", activityRoutes);

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error(err);
  const status = err.status || 500;
  const message =
    status === 500 ? "Internal server error" : err.message || "Error";
  res.status(status).json({ error: message });
});

module.exports = app;
