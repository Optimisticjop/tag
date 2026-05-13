const xlsx = require("xlsx");
const db = require("../db");
const bcrypt = require("bcrypt");
const ExcelJS = require("exceljs");

exports.uploadStaffData = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet);

    const password = await bcrypt.hash("123456", 10);

    for (const row of data) {
      const staffId = row.staffId || row.staff_id;
      if (!staffId) continue;

      const existing = await db("employees").where({ staffId }).first();

      if (existing) continue;

      const [employeeId] = await db("employees").insert({
        name: row.name || row.Name || "Unknown",
        email: row.email || `${staffId}@company.com`,
        staffId,
        password,
        role: "employee",
        salary: row.salary || 0,
      });

      await db("savings").insert({
        employeeId,
        balance: 0,
      });
    }

    res.json({ message: "Upload successful" });
  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
};

exports.uploadFinanceExcel = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet);

    for (const row of rows) {
      const staffId =
        row.staffId || row.staff_id || row["Staff ID"] || row["STAFF ID"];

      const name = row.name || row.Name || "Unknown";
      const savingsAmount = Number(row.savings || 0);
      const loanPayment = Number(row.loan || 0);

      if (!staffId) continue;

      const employee = await db("employees").where({ staffId }).first();
      if (!employee) continue;

      // ENSURE SAVINGS ROW
      let savings = await db("savings")
        .where({ employeeId: employee.id })
        .first();

      if (!savings) {
        await db("savings").insert({
          employeeId: employee.id,
          balance: 0,
        });
      }

      // 💰 SAVINGS LOGIC
      if (savingsAmount > 0) {
        const salary = Number(employee.salary || 0);
        const percent = salary > 0 ? (savingsAmount / salary) * 100 : 0;

        await db("savings")
          .where({ employeeId: employee.id })
          .increment("balance", savingsAmount);

        await db("payroll_config")
          .where({ employeeId: employee.id })
          .update({ savingsPercent: percent });

        await db("transactions").insert({
          employeeId: employee.id,
          type: "deposit",
          amount: savingsAmount,
          description: `Savings upload (${name})`,
          reference: `TRX-${Date.now()}-${employee.id}-${Math.random()}`,
          createdAt: new Date(),
        });
      }

      // 💳 LOAN LOGIC
      if (loanPayment > 0) {
        const loan = await db("loans")
          .where({ employeeId: employee.id })
          .andWhere("status", "approved")
          .orderBy("createdAt", "desc")
          .first();

        if (loan) {
          const currentBalance = Number(loan.balance ?? loan.principal);
          const newBalance = Math.max(currentBalance - loanPayment, 0);

          await db("loans").where({ id: loan.id }).update({
            balance: newBalance,
            excelRepayment: loanPayment,
          });

          await db("transactions").insert({
            employeeId: employee.id,
            type: "loan_repayment",
            amount: loanPayment,
            description: `Loan repayment (${name})`,
            reference: `TRX-${Date.now()}-${employee.id}-${Math.random()}`,
            createdAt: new Date(),
          });
        }
      }
    }

    return res.json({ message: "Upload processed successfully" });
  } catch (err) {
    console.error("UPLOAD ERROR:", err);
    return res.status(500).json({
      message: "Upload failed",
      error: err.message,
    });
  }
};