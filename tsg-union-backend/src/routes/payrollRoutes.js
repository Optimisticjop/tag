const express = require("express");
const router = express.Router();

const { authMiddleware } = require("../middlewares/authMiddleware");
const { getMyPayroll } = require("../controllers/payrollController"); 

router.get("/", authMiddleware, getMyPayroll);

module.exports = router;
