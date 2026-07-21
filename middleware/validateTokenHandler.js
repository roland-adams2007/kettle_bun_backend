const asyncHandler = require("express-async-handler");
const jwt = require("jsonwebtoken");
const { User, Session } = require("../models/user.model");

const validateTokenHandler = asyncHandler(async (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401);
    throw new Error("Authorization header is missing.");
  }

  const accessToken = authHeader.split(" ")[1];
  if (!accessToken) {
    res.status(401);
    throw new Error("Token is missing.");
  }

  let decoded;
  let tokenExpired = false;

  try {
    decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
  } catch (err) {
    if (err?.name === "TokenExpiredError") tokenExpired = true;
    else {
      res.status(401);
      throw new Error("Invalid token.");
    }
  }

  if (tokenExpired) {
    const refreshTokenRaw = req.cookies?.refreshToken;
    if (!refreshTokenRaw) {
      res.status(401);
      throw new Error("Session expired. Please log in again.");
    }

    const session = await Session.findByRefreshToken(refreshTokenRaw);
    if (!session) {
      res.status(401);
      throw new Error("Invalid refresh token.");
    }

    if (new Date() > new Date(session.expiresAt)) {
      await Session.deleteByRefreshToken(refreshTokenRaw);
      res.status(401);
      throw new Error("Refresh token expired. Please log in again.");
    }

    const user = await User.findById(session.userId);
    if (!user) {
      res.status(401);
      throw new Error("User not found.");
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error("Account is inactive.");
    }

    const newAccessToken = jwt.sign(
      { id: user.id, sessionId: session.id },
      process.env.JWT_SECRET,
      { expiresIn: "1d" },
    );

    res.setHeader("x-access-token", newAccessToken);

    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      firstname: user.firstname,
      lastname: user.lastname,
      role: user.role,
    };

    return next();
  }

  if (!decoded?.id || !decoded?.sessionId) {
    res.status(401);
    throw new Error("Invalid token payload.");
  }

  const session = await Session.findById(decoded.sessionId);
  if (!session) {
    res.status(401);
    throw new Error("Session not found. Please log in again.");
  }
  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(401);
    throw new Error("User not found.");
  }

  if (!user.isActive) {
    res.status(403);
    throw new Error("Account is inactive.");
  }

  req.user = {
    id: user.id,
    username: user.username,
    email: user.email,
    firstname: user.firstname,
    lastname: user.lastname,
    role: user.role,
  };

  next();
});

module.exports = validateTokenHandler;
