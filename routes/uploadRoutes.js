const express = require("express");
const {
  uploadProfilePicture,
  deleteProfilePicture,
  upload,
} = require("../controllers/uploadController");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

router.post(
  "/upload/profile-picture/:idNumber",
  upload.single("profilePicture"),
  uploadProfilePicture
);
router.delete("/upload/profile-picture/:idNumber", authenticateToken, deleteProfilePicture);

module.exports = {
  routes: router,
};
