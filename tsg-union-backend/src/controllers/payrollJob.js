const cron = require("node-cron");
const db = require("../db");

// Runs every month (1st day)
cron.schedule("0 0 1 * *", async () => {
  console.log("Running payroll deductions...");

  const employees = await db("employees").where({ autoDeduct: true });

  for (const emp of employees) {
    const payroll = await db("payroll").where({ employeeId: emp.id }).first();

    if (!payroll) continue;

    const savingsAmount = (emp.salary * payroll.savingsPercent) / 100;

    // 💰 Savings deduction
    await db("transactions").insert({
      employeeId: emp.id,
      type: "deposit",
      amount: savingsAmount,
      description: "Payroll auto savings",
    });

    // 💳 Loan repayment
    const activeLoan = await db("loans")
      .where({ employeeId: emp.id, status: "approved" })
      .first();

    if (activeLoan) {
      await db("repayments")
        .where({ loanId: activeLoan.id, paid: false })
        .orderBy("dueDate")
        .first()
        .then(async (repayment) => {
          if (!repayment) return;

          await db("repayments").where({ id: repayment.id }).update({
            paid: true,
            paidAt: new Date(),
          });

          await db("loans")
            .where({ id: activeLoan.id })
            .decrement("balance", repayment.amount);
        });
    }
  }

  console.log("Payroll deductions completed");
});

