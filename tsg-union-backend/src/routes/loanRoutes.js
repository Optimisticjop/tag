const express = require("express");
const {
  applyLoan,
  getLoans,
  getMyLoans,
  getRepayments,
  getLoanAnalytics,
  handleApproval,
  getPendingApprovals,
  getLoanGrowth,
  getSavingsTrends,
  getApprovalHistory,
  setLoanFund,
  getLoanConfigHistory,
  getLoanFundSummary,
  getAllApprovals,
  runPayroll,
} = require("../controllers/loanController");

const { authMiddleware, allowRoles } = require("../middlewares/authMiddleware");

const router = express.Router();

router.use(authMiddleware);

router.post("/apply", applyLoan);
router.get("/", allowRoles("admin", "fund_manager"), getLoans);

router.get("/my-loans", getMyLoans);
router.get("/:loanId/repayments", getRepayments);
router.get("/analytics", getLoanAnalytics);

router.get("/growth", getLoanGrowth);
router.get("/trends", getSavingsTrends);

router.get(
  "/approvals/pending",
  allowRoles("admin", "fund_manager", "chairman", "union_rep"),
  getPendingApprovals,
);
router.post("/approve", handleApproval);

router.get("/config", authMiddleware, allowRoles("admin"), getLoanConfigHistory);
router.post("/config", authMiddleware, allowRoles("admin"), setLoanFund);
router.get("/:loanId/approvals/history", getApprovalHistory);
router.get(
  "/fund-summary",
  allowRoles("admin", "fund_manager", "chairman", "union_rep"),
  getLoanFundSummary,
);

router.get(
  "/approvals/all",
  allowRoles("admin", "fund_manager", "chairman", "union_rep"),
  getAllApprovals,
);

router.post("/payroll/run", runPayroll);

module.exports = router;
