const db = require("../db");

// ✅ GET MY PAYROLL HISTORY
exports.getMyPayroll = async (req, res) => {
  try {
    const records = await db("payroll_history")
      .where({ employeeId: req.user.id })
      .orderBy("year", "desc")
      .orderBy("month", "desc");

    res.json(records);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch payroll" });
  }
};

// ✅ SET PAYROLL CONFIG (ADMIN)
exports.setPayroll = async (req, res) => {
  const { employeeId, salary, savingsPercent } = req.body;

  const existing = await db("payroll_config").where({ employeeId }).first();

  if (existing) {
    await db("payroll_config")
      .where({ employeeId })
      .update({ salary, savingsPercent });
  } else {
    await db("payroll_config").insert({
      employeeId,
      salary,
      savingsPercent,
    });
  }

  res.json({ message: "Payroll configured" });
};

// ✅ RUN PAYROLL ENGINE
exports.runPayroll = async (req, res) => {
  const employees = await db("employees");

  for (const emp of employees) {
    // Get payroll config
    const config = await db("payroll_config")
      .where({ employeeId: emp.id })
      .first();

    if (!config) continue;

    const salary = Number(config.salary || 0);
    const percent = Number(config.savingsPercent || 0);

    // ✅ Calculate savings deduction
    const savingsAmount = (salary * percent) / 100;

    // ✅ Update savings balance
    await db("savings")
      .where({ employeeId: emp.id })
      .increment("balance", savingsAmount);

    // ✅ Record transaction
    await db("transactions").insert({
      employeeId: emp.id,
      type: "deposit",
      amount: savingsAmount,
      description: "Payroll auto savings",
    });

    // ✅ Loan deduction (optional future improvement)
    let loanDeduction = 0;

    const activeLoan = await db("loans")
      .where({ employeeId: emp.id, status: "approved" })
      .first();

    if (activeLoan) {
      loanDeduction = activeLoan.monthlyPayment;

      await db("loans")
        .where({ id: activeLoan.id })
        .decrement("balance", loanDeduction);
    }

    const netSalary = salary - savingsAmount - loanDeduction;

    // ✅ Save payroll history
    await db("payroll_history").insert({
      employeeId: emp.id,
      salary,
      savingsDeduction: savingsAmount,
      loanDeduction,
      netSalary,
      month: new Date().getMonth() + 1,
      year: new Date().getFullYear(),
    });
  }

  res.json({ message: "Payroll processed successfully" });
};
