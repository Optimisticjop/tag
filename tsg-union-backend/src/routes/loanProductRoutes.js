const express = require("express");
const {
  createProduct,
  getProducts,
  uploadLoanProducts,
} = require("../controllers/loanProductController");
const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");


const multer = require("multer");
const upload = multer({ storage: multer.memoryStorage() });

const router = express.Router();

router.use(authMiddleware);

router.post("/", allowRoles("admin"), createProduct);
router.get("/", getProducts);

router.post("/upload", allowRoles("admin"), upload.single("file"), uploadLoanProducts);

module.exports = router;
