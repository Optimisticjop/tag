const db = require("../db");
const { calculateEMI, calculateMonthlyInterest } = require("../utils/loan");
const { sendEmail } = require("../utils/email");

// GET ALL LOANS
exports.getLoans = async (req, res) => {
  const loans = await db("loans")
    .join("employees", "loans.employeeId", "employees.id")
    .join("loan_products", "loans.productId", "loan_products.id")
    .select(
      "loans.*",
      "employees.name as employeeName",
      "employees.staffId as staffId",
      "loan_products.name as productName",
      db.raw(
        "DATE(loans.createdAt, '+' || loans.durationMonths || ' months') as deadline",
      ),
    );

  res.json(loans);
};

exports.getMyLoans = async (req, res) => {
  const userId = req.user.id;

  const loans = await db("loans")
    .join("loan_products", "loans.productId", "loan_products.id")
    .select("loans.*", "loan_products.name as productName")
    .where("loans.employeeId", userId);

  res.json(loans);
};

// APPLY LOAN
exports.applyLoan = async (req, res) => {
  try {
    const userId = req.user.id;
    const { productId, amount, durationMonths } = req.body;

    if (!productId || !amount || !durationMonths) {
      return res.status(400).json({ message: "All fields required" });
    }

    const employee = await db("employees").where({ id: userId }).first();

    const salaryLimit = employee.salary * 3;

    const config = await db("loan_config").first();
    const globalCap = config.annualFund * 0.1;

    const maxAllowed = Math.min(salaryLimit, globalCap);

    if (amount > maxAllowed) {
      return res.status(400).json({
        message: `Your max loan limit is ₵${maxAllowed}`,
      });
    }

    const product = await db("loan_products").where({ id: productId }).first();

    const monthlyPayment = calculateEMI(
      amount,
      product.interestRate,
      durationMonths,
    );
    const totalInterest = monthlyPayment * durationMonths - amount;

    const [loanId] = await db("loans").insert({
      employeeId: userId,
      productId,
      principal: amount,
      balance: amount,
      durationMonths,
      interestRate: product.interestRate,
      monthlyPayment,
      totalInterest,
      status: "pending",
    });

    await db("loan_approvals").insert([
      { loanId, role: "union_rep", stage: 1, status: "pending" },
      { loanId, role: "fund_manager", stage: 2, status: "waiting" },
      { loanId, role: "chairman", stage: 3, status: "waiting" },
    ]);

    // EMAIL ALERTS
    await sendEmail({
      to: "union@tsg.com", // Add mail
      subject: "New Loan Application Pending Approval",
      text: `A loan of ₵${amount} has been submitted and is awaiting approval.`,
    });

    await sendEmail({
      to: "fund@company.com", // Add mail
      subject: "New Loan Application Pending Approval",
      text: `A loan of ₵${amount} has been submitted and is awaiting approval.`,
    });

    await sendEmail({
      to: "chair@tsg.com", // Add mail
      subject: "New Loan Application Pending Approval",
      text: `A loan of ₵${amount} has been submitted and is awaiting approval.`,
    });

    return res.json({
      loanId,
      monthlyPayment,
      totalInterest,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ message: "Loan application failed" });
  }
};

exports.getRepayments = async (req, res) => {
  const { loanId } = req.params;

  const data = await db("repayments")
    .where({ loanId })
    .orderBy("dueDate", "asc");

  res.json(data);
};

// PAY LOAN with missed payment logic
exports.payLoan = async (req, res) => {
  const { repaymentId } = req.body;
  const repayment = await db("repayments").where({ id: repaymentId }).first();
  if (!repayment || repayment.paid) {
    return res.status(400).json({ message: "Invalid payment" });
  }

  const loan = await db("loans").where({ id: repayment.loanId }).first();

  // Calculate monthly interest for missed months
  const now = new Date();
  const dueDate = new Date(repayment.dueDate);
  let interestDue = 0;

  if (now > dueDate) {
    // missed payment scenario: interest only
    interestDue = calculateMonthlyInterest(loan.balance, loan.interestRate);
  }

  // Update repayment
  await db("repayments").where({ id: repaymentId }).update({
    paid: true,
    paidAt: new Date(),
    interestPaid: interestDue,
  });

  // Reduce loan balance only if principal portion paid
  const principalPaid = repayment.amount - interestDue;
  if (principalPaid > 0) {
    await db("loans")
      .where({ id: loan.id })
      .decrement("balance", principalPaid);
  }

  res.json({ message: "Payment successful", interestPaid: interestDue });
};

exports.calculateMonthlyInterest = (balance, interestRate) => {
  return (balance * interestRate) / 100;
};

exports.getLoanAnalytics = async (req, res) => {
  try {
    const loans = await db("loans").where({ status: "approved" });

    const repayments = await db("repayments");

    const totalLoans = loans.length;

    // Defaulted = overdue + not paid
    const now = new Date();

const defaulted = repayments.filter((r) => {
  return new Date(r.dueDate) < now && !r.paid;
}).length;

    // Interest ONLY from approved loans
    const totalInterestRaw = loans.reduce((acc, l) => {
      const interest = (l.monthlyPayment * l.durationMonths) - l.principal;
      return acc + interest;
    }, 0);

    // ROUND TO 3 DP
    const totalInterest = Number(totalInterestRaw.toFixed(3));

    const defaultRate = totalLoans
      ? Number(((defaulted / totalLoans) * 100).toFixed(2))
      : 0;

    res.json({
      totalLoans,
      defaultRate,
      totalInterest,
    });

  } catch (err) {
    console.error("Analytics Error:", err);
    res.status(500).json({ message: "Failed to fetch analytics" });
  }
};

exports.getLoanGrowth = async (req, res) => {
  const growth = await db("loans")
    .select(
      db.raw("strftime('%Y-%m', createdAt) as month"),
      db.raw("COUNT(*) as totalLoans"),
    )
    .groupBy("month")
    .orderBy("month");

  res.json(growth);
};

exports.getSavingsTrends = async (req, res) => {
  const trends = await db("transactions")
    .select(
      db.raw("strftime('%Y-%m', createdAt) as month"),
      db.raw(`
        SUM(
          CASE 
            WHEN type='deposit' THEN amount 
            ELSE -amount 
          END
        ) as totalSavings
      `),
    )
    .groupBy("month")
    .orderBy("month");

  res.json(trends);
};

exports.handleApproval = async (req, res) => {
  try {
    const { loanId, action, comment } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;

    // 1. ROLE FLOW MAP
    const flow = {
      union_rep: 1,
      fund_manager: 2,
      chairman: 3,
    };

    const currentStage = flow[userRole];

    if (!currentStage) {
      return res.status(403).json({ message: "Unauthorized role" });
    }

    // 2. GET LOAN (EARLY)
    const loan = await db("loans").where({ id: loanId }).first();

    if (!loan) {
      return res.status(404).json({ message: "Loan not found" });
    }

    // 3. GET ACTIVE APPROVAL
    const currentPending = await db("loan_approvals")
      .where({ loanId, status: "pending" })
      .orderBy("stage", "asc")
      .first();

    if (!currentPending || currentPending.stage !== currentStage) {
      return res.status(400).json({ message: "Not your approval stage" });
    }

    const approval = await db("loan_approvals")
      .where({ loanId, stage: currentStage })
      .first();

    if (!approval || approval.status !== "pending") {
      return res.status(400).json({ message: "Already processed" });
    }

    // 4. REJECT FLOW (STOP EVERYTHING)
    if (action === "reject") {
      await db("loan_approvals").where({ id: approval.id }).update({
        status: "rejected",
        approverId: userId,
        comment,
        updatedAt: new Date(),
      });

      await db("loans").where({ id: loanId }).update({
        status: "rejected",
      });

      return res.json({ message: "Loan rejected" });
    }

    // 5. FUND VALIDATION (IMPORTANT - BEFORE PROGRESSION)
    const config = await db("loan_config").first();

    if (!config || !config.annualFund) {
      return res.status(400).json({
        message: "Loan fund not configured. Contact admin.",
      });
    }

    const FUND_LIMIT = Number(config.annualFund);

    const totalLoans = await db("loans")
      .where("status", "approved")
      .sum("principal as total");

    const used = Number(totalLoans[0]?.total || 0);

    const remaining = FUND_LIMIT - used;

    if (loan.principal > remaining) {
      return res.status(400).json({
        message: `Insufficient fund. Remaining fund: ₵${remaining}`,
      });
    }

    // 6. UPDATE CURRENT APPROVAL
    await db("loan_approvals").where({ id: approval.id }).update({
      status: "approved",
      approverId: userId,
      comment,
      updatedAt: new Date(),
    });

    // 7. MOVE LOAN TO IN_PROGRESS (after first approval only)
    if (currentStage === 1) {
      await db("loans").where({ id: loanId }).update({
        status: "in_progress",
      });
    }

    // 8. MOVE TO NEXT STAGE
    const nextStage = currentStage + 1;

    const nextApproval = await db("loan_approvals")
      .where({ loanId, stage: nextStage })
      .first();

    if (nextApproval) {
      await db("loan_approvals")
        .where({ loanId, stage: nextStage })
        .update({ status: "pending" });

      // EMAIL NEXT APPROVER ONLY
      const roleEmailMap = {
        2: "fund@tsg.com",
        3: "chair@tsg.com",
      };

      await sendEmail({
        to: roleEmailMap[nextStage],
        subject: "Loan Pending Your Approval",
        text: `Loan ID ${loanId} is now waiting for your approval.`,
      });

      return res.json({ message: "Moved to next stage" });
    }

    // 9. FINAL APPROVAL (CHAIRMAN COMPLETION)
    await db("loans").where({ id: loanId }).update({
      status: "approved",
    });

const employee = await db("employees").where({ id: loan.employeeId }).first();

    await sendEmail({
      to: employee.email,
      subject: "Loan Approved",
      text: `Congratulations! Your loan has been fully approved.`,
    });

    const getRoleEmail = async (role) => {
      const user = await db("employees").where({ role }).first();
      return user?.email;
    };

    const email = await getRoleEmail("fund_manager");

    const repayments = [];

    for (let i = 1; i <= loan.durationMonths; i++) {
      const dueDate = new Date();
      dueDate.setMonth(dueDate.getMonth() + i);

      repayments.push({
        loanId: loan.id,
        amount: loan.monthlyPayment,
        dueDate,
      });
    }

    await db("repayments").insert(repayments);

    return res.json({ message: "Loan fully approved & activated" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({
      message: "Approval failed",
    });
  }
};

exports.getPendingApprovals = async (req, res) => {
  const userRole = req.user.role;

  const approvals = await db("loan_approvals as la")
    .join("loans as l", "la.loanId", "l.id")
    .join("employees as e", "l.employeeId", "e.id")
    .where("la.role", userRole)
    .andWhere("la.status", "pending")
    .andWhereRaw(`
  la.stage = (
    SELECT stage
    FROM loan_approvals
    WHERE loanId = la.loanId
    AND status = 'pending'
    ORDER BY stage ASC
    LIMIT 1
  )
`)
    .select(
      "la.id",
      "la.loanId",
      "la.stage",
      "l.principal",
      "e.name as employeeName",
    );

  res.json(approvals);
};

exports.getApprovalHistory = async (req, res) => {
  const { loanId } = req.params;

  const history = await db("loan_approvals")
    .leftJoin("employees", "loan_approvals.approverId", "employees.id")
    .where("loan_approvals.loanId", loanId)
    .select(
      "loan_approvals.stage",
      "loan_approvals.role",
      "loan_approvals.status",
      "loan_approvals.comment",
      "loan_approvals.updatedAt",
      "employees.name as approverName",
    )
    .orderBy("loan_approvals.stage");

  res.json(history);
};

exports.getAllApprovals = async (req, res) => {
  try {
    // 🔹 Get loans + employee + savings
    const loans = await db("loans as l")
      .join("employees as e", "l.employeeId", "e.id")
      .leftJoin("savings as s", "e.id", "s.employeeId")
      .select(
        "l.id as loanId",
        "e.name as employeeName",
        "l.principal",
        "l.balance as loanBalance",
        "l.status as loanStatus",
        "s.balance as savingsBalance",
      );

    // 🔹 Get approvals WITH approver names
    const approvals = await db("loan_approvals as la")
      .leftJoin("employees as approver", "la.approverId", "approver.id")
      .select(
        "la.loanId",
        "la.stage",
        "la.status",
        "la.comment",
        "la.role",
        "approver.name as approverName",
      )
      .orderBy(["la.loanId", "la.stage"]);

    // 🔹 Group everything
    const grouped = loans.map((loan) => {
      const stages = {};

      approvals
        .filter((a) => a.loanId === loan.loanId)
        .forEach((a) => {
          stages[a.stage] = {
            status: a.status,
            comment: a.comment,
            approver: a.approverName || a.role, 
          };
        });

      return {
        ...loan,
        savingsBalance: loan.savingsBalance || 0,
        stages,
      };
    });

    res.json(grouped);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch approvals" });
  }
};

exports.getFundStats = async (req, res) => {
  const totalLoans = await db("loans").sum("principal as total").first();

  const config = await db("loan_config").first();

  res.json({
    used: totalLoans.total || 0,
    total: config?.annualFund || 0,
  });
};

exports.runPayroll = async (req, res) => {
  const employees = await db("employees");

  for (const emp of employees) {
    const loans = await db("loans").where({
      employeeId: emp.id,
      status: "approved",
    });

    let totalDeduction = 0;

    await db("payroll").insert({
      employeeId: emp.id,
      salary: emp.salary || 0,
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    });
  }

  res.json({ message: "Payroll processed successfully" });
};

exports.getLoanFundSummary = async (req, res) => {
  const config = await db("loan_config").first();

  const totalLoans = await db("loans")
    .where("status", "approved")
    .sum("principal as total");

  const used = totalLoans[0].total || 0;
  const total = config?.annualFund || 0;

  res.json({
    totalFund: total,
    usedFund: used,
    remainingFund: total - used,
  });
};

// SET / UPDATE ANNUAL FUND
exports.setLoanFund = async (req, res) => {
  try {
    const { annualFund } = req.body;

    if (!annualFund || annualFund <= 0) {
      return res.status(400).json({ message: "Invalid fund amount" });
    }

    const existing = await db("loan_config").first();

    if (existing) {
      await db("loan_config").where({ id: existing.id }).update({
        annualFund,
        updatedAt: new Date(),
      });
    } else {
      await db("loan_config").insert({
        year: new Date().getFullYear(),
        annualFund,
      });
    }

    res.json({ message: "Loan fund updated successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to update fund" });
  }
};

exports.getLoanConfigHistory = async (req, res) => {
  const data = await db("loan_config").orderBy("id", "desc");
  res.json(data);
};