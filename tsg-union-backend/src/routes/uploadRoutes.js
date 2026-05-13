const express = require("express");
const router = express.Router();
const multer = require("multer");

const {
  uploadStaffData,
  uploadFinanceExcel,
} = require("../controllers/uploadController");

const upload = multer({ storage: multer.memoryStorage() });

const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");

router.post(
  "/",
  authMiddleware,
  allowRoles("admin"),
  upload.single("file"),
  uploadStaffData,
);

router.post(
  "/bulk-finance",
  authMiddleware,
  allowRoles("admin"),
  upload.single("file"),
  uploadFinanceExcel,
);

router.post("/bulk-finance-test", (req, res) => {
  console.log("TEST HIT");
  res.json({ ok: true });
});

module.exports = router;