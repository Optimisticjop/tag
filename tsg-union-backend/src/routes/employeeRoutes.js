const express = require("express");
const {
  createEmployee,
  getEmployees,
  updateEmployee,
  deleteEmployee,
} = require("../controllers/employeeController");

const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/", allowRoles("admin"), createEmployee);
router.get("/", allowRoles("admin"), getEmployees);
router.put("/:id", allowRoles("admin"), updateEmployee);
router.delete("/:id", allowRoles("admin"), deleteEmployee);

module.exports = router;
