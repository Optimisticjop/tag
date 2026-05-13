const express = require("express");
const {
  deposit,
  withdraw,
  getTransactions,
  getSummary,
  getAllTransactions,
  getAllSavings,
  getSavingsBreakdown,
  uploadDepositExcel,
  uploadWithdrawExcel,
} = require("../controllers/savingsController");
const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });

const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/deposit", allowRoles("admin"), deposit);
router.post("/withdraw", allowRoles("admin"), withdraw);

router.get("/transactions/all", allowRoles("admin"), getAllTransactions);
router.get("/all", allowRoles("admin"), getAllSavings);
router.get("/breakdown", allowRoles("admin"), getSavingsBreakdown);

router.get("/:employeeId/transactions", getTransactions);
router.get("/:employeeId/summary", getSummary);
router.post(
  "/upload-deposit",
  allowRoles("admin"),
  upload.single("file"),
  uploadDepositExcel,
);

router.post(
  "/upload-withdraw",
  allowRoles("admin"),
  upload.single("file"),
  uploadWithdrawExcel,
);


module.exports = router;
