const db = require("../db");
const ExcelJS = require("exceljs");

// SYSTEM SUMMARY
exports.getSystemReport = async (req, res) => {
  const totalSavings = await db("transactions")
    .sum({
      total: db.raw(`
        CASE 
          WHEN type='deposit' THEN amount 
          ELSE -amount 
        END
      `),
    })
    .first();

  const activeLoans = await db("loans")
    .where({ status: "approved" })
    .count("id as count")
    .first();

  const totalLoanDisbursed = await db("loans")
    .sum("principal as total")
    .first();

  res.json({
    totalSavings: totalSavings.total || 0,
    activeLoans: activeLoans.count || 0,
    totalLoanDisbursed: totalLoanDisbursed.total || 0,
  });
};

// Employee report
exports.getEmployeeReport = async (req, res) => {
  const data = await db("employees as e")
    .leftJoin("transactions as t", "e.id", "t.employeeId")
    .leftJoin("loans as l", "e.id", "l.employeeId")
    .groupBy("e.id")
    .select(
      "e.name",
      db.raw(`
        SUM(CASE WHEN t.type='deposit' THEN t.amount ELSE 0 END) as savings
      `),
      db.raw(`
        SUM(CASE WHEN t.type='withdrawal' THEN t.amount ELSE 0 END) as withdrawals
      `),
      db.raw(`
        COUNT(l.id) as totalLoans
      `),
    );

  res.json(data);
};

exports.exportReport = async (req, res) => {
  try {
    const workbook = new ExcelJS.Workbook();
    const { type } = req.query;

    // helper for styling
    const styleSheet = (sheet) => {
      sheet.getRow(1).font = { bold: true };
      sheet.getRow(1).fill = {
        type: "pattern",
        pattern: "solid",
        fgColor: { argb: "FFD9E1F2" },
      };
    };

    // 📄 EMPLOYEES
    const employees = await db("employees as e")
      .leftJoin("savings as s", "e.id", "s.employeeId")
      .leftJoin("loans as l", "e.id", "l.employeeId")
      // .whereNotIn("e.role", ["admin", "fund_manager", "chairman", "union_rep"])
      .groupBy("e.id")
      .select(
        "e.name",
        "e.staffId",
        db.raw("COALESCE(s.balance, 0) as savings"),
        db.raw("COALESCE(SUM(l.principal), 0) as totalLoan"),
      );

    const empSheet = workbook.addWorksheet("Employees");

    empSheet.columns = [
      { header: "ID", key: "id" },
      { header: "Name", key: "name" },
      { header: "Staff ID", key: "staffId" },
      { header: "Email", key: "email" },
      // // { header: "Role", key: "role" },
      { header: "Salary", key: "salary" },
      { header: "Created At", key: "createdAt" },
    ];

    empSheet.addRows(employees);
    styleSheet(empSheet);

    // 💰 LOANS
    const loans = await db("loans");
    const loanSheet = workbook.addWorksheet("Loans");

    loanSheet.columns = [
      { header: "Loan ID", key: "id" },
      { header: "Employee ID", key: "employeeId" },
      { header: "Amount", key: "principal" },
      { header: "Balance", key: "balance" },
      { header: "Interest Rate", key: "interestRate" },
      { header: "Monthly Payment", key: "monthlyPayment" },
      { header: "Status", key: "status" },
      { header: "Created At", key: "createdAt" },
    ];

    loanSheet.addRows(loans);
    styleSheet(loanSheet);

    // Totals row
    loanSheet.addRow({});
    loanSheet.addRow({
      principal: loans.reduce((sum, l) => sum + (l.principal || 0), 0),
      balance: loans.reduce((sum, l) => sum + (l.balance || 0), 0),
    }).font = { bold: true };

    // 📅 REPAYMENTS
    const repayments = await db("repayments");
    const repaySheet = workbook.addWorksheet("Repayments");

    repaySheet.columns = [
      { header: "Loan ID", key: "loanId" },
      { header: "Amount", key: "amount" },
      { header: "Due Date", key: "dueDate" },
      { header: "Paid", key: "paid" },
      { header: "Interest Paid", key: "interestPaid" },
    ];

    repaySheet.addRows(repayments);
    styleSheet(repaySheet);

    // 💳 SAVINGS
    const transactions = await db("transactions");
    const trxSheet = workbook.addWorksheet("Savings");

    trxSheet.columns = [
      { header: "Employee ID", key: "employeeId" },
      { header: "Type", key: "type" },
      { header: "Amount", key: "amount" },
      { header: "Description", key: "description" },
      { header: "Date", key: "createdAt" },
    ];

    trxSheet.addRows(transactions);
    styleSheet(trxSheet);

    // 🏦 FUND CONFIG
    const config = await db("loan_config");
    const configSheet = workbook.addWorksheet("Loan Fund");

    configSheet.columns = [
      { header: "Year", key: "year" },
      { header: "Annual Fund", key: "annualFund" },
      { header: "Created At", key: "createdAt" },
    ];

    configSheet.addRows(config);
    styleSheet(configSheet);

    // 📊 FUND MANAGER VIEW (NEW SHEET)
    if (type !== "fund_manager") {
      // 📄 EMPLOYEES
      const employees = await db("employees as e")
        .leftJoin("savings as s", "e.id", "s.employeeId")
        .leftJoin("loans as l", "e.id", "l.employeeId")
        .groupBy("e.id")
        .select(
          "e.name",
          "e.staffId",
          "e.email",
          "e.salary",
          "e.createdAt",
          db.raw("COALESCE(s.balance, 0) as savings"),
          db.raw("COALESCE(SUM(l.principal), 0) as totalLoan"),
        );

      const empSheet = workbook.addWorksheet("Employees");

      empSheet.columns = [
        { header: "Name", key: "name" },
        { header: "Staff ID", key: "staffId" },
        { header: "Email", key: "email" },
        { header: "Salary", key: "salary" },
        { header: "Savings", key: "savings" },
        { header: "Total Loan", key: "totalLoan" },
        { header: "Created At", key: "createdAt" },
      ];

      empSheet.addRows(employees);
      styleSheet(empSheet);

      // 💰 LOANS
      const loans = await db("loans");
      const loanSheet = workbook.addWorksheet("Loans");
      loanSheet.addRows(loans);

      // 📅 REPAYMENTS
      const repayments = await db("repayments");
      const repaySheet = workbook.addWorksheet("Repayments");
      repaySheet.addRows(repayments);

      // 💳 SAVINGS
      const transactions = await db("transactions");
      const trxSheet = workbook.addWorksheet("Savings");
      trxSheet.addRows(transactions);

      // 🏦 FUND CONFIG
      const config = await db("loan_config");
      const configSheet = workbook.addWorksheet("Loan Fund");
      configSheet.addRows(config);
    }

    // 📊 SUMMARY SHEET (🔥 NEW)
    const summarySheet = workbook.addWorksheet("Summary");

    const totalSavings = transactions.reduce(
      (sum, t) => sum + (t.type === "deposit" ? t.amount : -t.amount),
      0,
    );

    const totalLoans = loans.reduce((sum, l) => sum + (l.principal || 0), 0);

    const activeLoans = loans.filter((l) => l.status === "approved").length;

    const fund = config[0]?.annualFund || 0;

    summarySheet.addRow(["SYSTEM SUMMARY"]);
    summarySheet.addRow([]);
    summarySheet.addRow(["Total Savings", totalSavings]);
    summarySheet.addRow(["Total Loans Issued", totalLoans]);
    summarySheet.addRow(["Active Loans", activeLoans]);
    summarySheet.addRow(["Annual Fund", fund]);

    summarySheet.getRow(1).font = { bold: true, size: 14 };

    // ⚠️ FUND WARNING IN EXCEL
    if (totalLoans > fund * 0.8) {
      summarySheet.addRow([]);
      const warn = summarySheet.addRow(["⚠️ Fund almost exhausted"]);
      warn.font = { color: { argb: "FFFF0000" }, bold: true };
    }

    // 📤 SEND FILE
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );

    res.setHeader(
      "Content-Disposition",
      "attachment; filename=system-report.xlsx",
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Export failed" });
  }
};

exports.getLoanConfig = async (req, res) => {
  const data = await db("loan_config").orderBy("year", "desc");
  res.json(data);
};