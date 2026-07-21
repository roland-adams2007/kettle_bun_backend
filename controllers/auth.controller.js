const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { User, Session } = require("../models/user.model");
const emailQueue = require("../services/queues/email.queue");
const asyncHandler = require("express-async-handler");
const { responseHandler } = require("../middleware/responseHandler");
const { checkEmailRateLimit } = require("../utils/emailRateLimit");
const {
  blacklistToken,
  isTokenBlacklisted,
} = require("../utils/tokenBlacklist");

const signAccessToken = (id, sessionId) =>
  jwt.sign({ id, sessionId }, process.env.JWT_SECRET, { expiresIn: "1d" });
const signVerifyToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1d" });
const signResetToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "1h" });
const generateRefreshToken = () => crypto.randomBytes(64).toString("hex");
const REFRESH_TOKEN_TTL_DAYS = 7;

const createSession = async (userId, req) => {
  const refreshToken = generateRefreshToken();
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_TTL_DAYS);
  const session = await Session.create({
    userId,
    refreshToken,
    userAgent: req.headers["user-agent"] || null,
    ipAddress: req.ip || null,
    expiresAt,
  });
  return { refreshToken, sessionId: session.sessionId };
};

const setRefreshCookie = (res, token) => {
  res.cookie("refreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
  });
};

const register = asyncHandler(async (req, res) => {
  const { username, firstname, lastname, email, phone, password } = req.body;

  const [existingUsername, existingEmail, existingPhone] = await Promise.all([
    User.findByUsername(username),
    User.findByEmail(email),
    User.findByPhone(phone),
  ]);

  if (existingUsername) {
    res.status(400);
    throw new Error("Username already taken");
  }
  if (existingEmail) {
    res.status(400);
    throw new Error("Email already in use");
  }
  if (existingPhone) {
    res.status(400);
    throw new Error("Phone number already in use");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    username,
    firstname,
    lastname,
    email,
    password: hashedPassword,
    phone,
  });

  if (!user) {
    res.status(500);
    throw new Error("User creation failed");
  }

  const token = signVerifyToken(user.id);
  await emailQueue.add("sendEmail", {
    type: "VERIFY_EMAIL",
    payload: { to: email, name: `${firstname} ${lastname}`, token },
  });

  responseHandler(
    res,
    null,
    "Account created. Check your email for the verification link.",
    200,
  );
});

const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.query;
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(400);
    throw new Error("Invalid or expired token");
  }

  const used = await isTokenBlacklisted(token);
  if (used) {
    res.status(400);
    throw new Error("Verification link has already been used");
  }

  const user = await User.updateEmailVerification(decoded.id);
  if (!user) {
    res.status(400);
    throw new Error("Verification failed");
  }

  await blacklistToken(token, 86400);
  responseHandler(res, null, "Email verified successfully");
});

const login = asyncHandler(async (req, res) => {
  const { username, password } = req.body;

  const user = await User.findByUsername(username);
  if (!user) {
    res.status(400);
    throw new Error("Invalid credentials");
  }

  if (!user.emailVerifiedAt) {
    const ipAddress =
      (req.headers["x-forwarded-for"] || "").split(",")[0].trim() ||
      req.socket.remoteAddress;
    const rateLimit = await checkEmailRateLimit(
      user.email,
      ipAddress,
      2,
      60,
      "VERIFY_EMAIL",
    );
    if (!rateLimit.allowed) {
      res.status(429);
      throw new Error(
        `Too many verification emails sent. Please wait ${rateLimit.resetIn} seconds before trying again.`,
      );
    }
    const token = signVerifyToken(user.id);
    await emailQueue.add("sendEmail", {
      type: "VERIFY_EMAIL",
      payload: {
        to: user.email,
        name: `${user.firstname} ${user.lastname}`,
        token,
      },
    });
    res.status(403);
    throw new Error(
      "Email not verified. A new verification link has been sent to your email.",
    );
  }

  if (!user.isActive) {
    res.status(400);
    throw new Error("Account is deactivated");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    res.status(400);
    throw new Error("Invalid credentials");
  }

  await User.updateLastLogin(user.id);
  const { refreshToken, sessionId } = await createSession(user.id, req);
  setRefreshCookie(res, refreshToken);
  const accessToken = signAccessToken(user.id, sessionId);

  responseHandler(
    res,
    {
      accessToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        firstname: user.firstname,
        lastname: user.lastname,
        phone: user.phone,
        role: user.role,
        isActive: user.isActive,
        emailVerifiedAt: user.emailVerifiedAt,
        createdAt: user.createdAt,
      },
    },
    "Login successful",
  );
});

const refreshToken = asyncHandler(async (req, res) => {
  const token = req.cookies?.refreshToken;
  if (!token) {
    res.status(401);
    throw new Error("No refresh token");
  }

  const session = await Session.findByRefreshToken(token);
  if (!session) {
    res.status(401);
    throw new Error("Invalid refresh token");
  }

  if (new Date() > session.expiresAt) {
    await Session.deleteByRefreshToken(token);
    res.status(401);
    throw new Error("Refresh token expired");
  }

  if (!session.user.isActive) {
    res.status(401);
    throw new Error("Account is deactivated");
  }

  await Session.deleteByRefreshToken(token);
  const { refreshToken: newRefreshToken, sessionId: newSessionId } =
    await createSession(session.userId, req);
  setRefreshCookie(res, newRefreshToken);
  const accessToken = signAccessToken(session.userId, newSessionId);
  responseHandler(res, { accessToken });
});
const logout = asyncHandler(async (req, res) => {
  const refreshTokenCookie = req.cookies?.refreshToken;
  const authHeader = req.headers.authorization || req.headers.Authorization;
  const accessToken = authHeader?.startsWith("Bearer ")
    ? authHeader.split(" ")[1]
    : null;

  if (refreshTokenCookie) {
    await Session.deleteByRefreshToken(refreshTokenCookie);
  } else if (accessToken) {
    let decoded;
    try {
      decoded = jwt.verify(accessToken, process.env.JWT_SECRET);
    } catch {
      decoded = null;
    }
    if (decoded?.sessionId) {
      await Session.deleteBySessionId(decoded.sessionId);
    }
  }

  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
  });

  responseHandler(res, null, "Logged out successfully");
});
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findByEmail(email);
  if (!user) {
    return responseHandler(
      res,
      null,
      "If that email exists, a reset link has been sent.",
    );
  }

  const resetToken = signResetToken(user.id);
  await emailQueue.add("sendEmail", {
    type: "FORGOT_PASSWORD",
    payload: {
      email: user.email,
      userName: `${user.firstname} ${user.lastname}`,
      resetToken,
    },
  });

  responseHandler(
    res,
    null,
    "If that email exists, a reset link has been sent.",
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    res.status(400);
    throw new Error("Invalid or expired token");
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    res.status(400);
    throw new Error("Invalid token");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  await User.updatePassword(user.id, hashedPassword);
  await Session.deleteAllByUserId(user.id);
  responseHandler(
    res,
    null,
    "Password reset successfully. Please log in again.",
  );
});

module.exports = {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
};
