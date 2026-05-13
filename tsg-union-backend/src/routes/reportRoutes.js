const express = require("express");
const {
  getSystemReport,
  getEmployeeReport,
  exportReport,
  getLoanConfig,
} = require("../controllers/reportController");

const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");

const router = express.Router();

router.get("/system", allowRoles("admin"), getSystemReport);
router.get("/employees", allowRoles("admin"), getEmployeeReport);
router.get("/export", allowRoles("admin", "fund_manager"), exportReport);
router.get("/config", allowRoles("admin", "fund_manager"), getLoanConfig);

module.exports = router;
