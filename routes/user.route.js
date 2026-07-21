const express = require("express");
const validateTokenHandler = require("../middleware/validateTokenHandler");
const { getMe, updateMe } = require("../controllers/user.controller");
const {
  register,
  verifyEmail,
  login,
  refreshToken,
  logout,
  forgotPassword,
  resetPassword,
} = require("../controllers/auth.controller");
const router = express.Router();

router.post("/login", login);
router.post("/register", register);
router.post("/verify", verifyEmail);
router.post("/refresh", refreshToken);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

router.post("/logout", validateTokenHandler, logout);
router.get("/me", validateTokenHandler, getMe);
router.put("/update", validateTokenHandler, updateMe);

module.exports = router;
