const express = require("express");
const {
  initiatePayment,
  paymentCallback,
} = require("../controllers/paymentsController");

const { authMiddleware } = require("../middlewares/authMiddleware");

const router = express.Router();

router.post("/momo/pay", authMiddleware, initiatePayment);
router.post("/momo/callback", paymentCallback);

module.exports = router;