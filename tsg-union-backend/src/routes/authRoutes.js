const express = require("express");
const { authMiddleware } = require("../middlewares/authMiddleware");
const { login, changePassword } = require("../controllers/authController");

const router = express.Router();

router.post("/login", login);
router.post("/change-password", authMiddleware, changePassword);

module.exports = router;
