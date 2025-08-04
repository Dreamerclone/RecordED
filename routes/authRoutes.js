const express = require("express");
const {
  login,
  forgotPassword,
  verifyResetCode,
  resetPassword,
} = require("../controllers/authController");

const router = express.Router();

router.post("/auth/login", login);
router.post("/auth/forgot-password", forgotPassword);
router.post("/auth/verify-reset-code", verifyResetCode);
router.post("/auth/reset-password", resetPassword);

module.exports = {
  routes: router,
};
