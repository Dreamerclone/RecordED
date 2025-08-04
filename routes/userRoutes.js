const express = require("express");
const {
  addUser,
  getUser,
  updateUser,
} = require("../controllers/userController");
const { authenticateToken } = require("../middleware/auth");

const router = express.Router();

router.post("/users", addUser);
router.get("/users/:id", authenticateToken, getUser);
router.put("/users/:id", authenticateToken, updateUser);

module.exports = {
  routes: router,
};
