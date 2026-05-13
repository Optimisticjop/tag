const db = require("../db");

async function init() {
  // ---------- Employees ----------
  const employeesExists = await db.schema.hasTable("employees");
  if (!employeesExists) {
    await db.schema.createTableIfNotExists("employees", (table) => {
      table.increments("id").primary();
      table.string("name");
      table.string("email").unique();
      table.string("staffId").unique();
      table.string("password");
      table.string("role");
      table.float("salary").defaultTo(0);
      table.boolean("autoDeduct").defaultTo("0");
      table.boolean("mustChangePassword").defaultTo(true);
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Employees table created");
  }

  // ---------- Savings ----------
  const savingsExists = await db.schema.hasTable("savings");
  if (!savingsExists) {
    await db.schema.createTableIfNotExists("savings", (table) => {
      table.increments("id").primary();
      table.integer("employeeId").references("id").inTable("employees");
      table.float("balance").defaultTo(0);
      table.string("reference").unique();
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Savings table created");
  }

  // ---------- Loans ----------
  const loansExists = await db.schema.hasTable("loans");
  if (!loansExists) {
    await db.schema.createTableIfNotExists("loans", (table) => {
      table.increments("id").primary();
      table.integer("employeeId").references("id").inTable("employees");
      table.integer("productId").references("id").inTable("loan_products");
      table.float("principal");
      table.float("interestRate");
      table.float("monthlyPayment");
      table.float("totalInterest");
      table.integer("durationMonths");
      table.float("balance");
      table.string("status").defaultTo("pending");
      table.string("reference").unique();
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Loans table created");
  }

  const loanConfigExists = await db.schema.hasTable("loan_config");

  if (!loanConfigExists) {
    await db.schema.createTable("loan_config", (table) => {
      table.increments("id").primary();
      table.integer("year").unique();
      table.float("annualFund");
      table.string("reference").unique();
      table.timestamp("updatedAt").defaultTo(db.fn.now());
    });

    const currentYear = new Date().getFullYear();

    const config = await db("loan_config").where({ year: currentYear }).first();

    if (!config) {
      await db("loan_config").insert({
        year: new Date().getFullYear(),
        annualFund: 10,
      });
    }

    console.log("Loan config table created");
  }

  // ---------- Add missing columns safely ----------
  const hasInterestRate = await db.schema.hasColumn("loans", "interestRate");
  if (!hasInterestRate) {
    await db.schema.alterTable("loans", (table) => {
      table.float("interestRate");
    });
  }

  const hasDuration = await db.schema.hasColumn("loans", "duration");
  if (!hasDuration) {
    await db.schema.alterTable("loans", (table) => {
      table.integer("duration");
    });
  }

  const hasMonthlyPayment = await db.schema.hasColumn(
    "loans",
    "monthlyPayment",
  );
  if (!hasMonthlyPayment) {
    await db.schema.alterTable("loans", (table) => {
      table.float("monthlyPayment");
    });
  }

  // ---------- Transactions ----------
  const trxExists = await db.schema.hasTable("transactions");
  if (!trxExists) {
    await db.schema.createTableIfNotExists("transactions", (table) => {
      table.increments("id").primary();
      table.integer("employeeId").references("id").inTable("employees");
      table.string("type");
      table.float("amount");
      table.string("description");
      table.string("reference").unique();
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Transactions table created");
  }

  // ---------- Loan Products ----------
  const loanProductsExists = await db.schema.hasTable("loan_products");
  if (!loanProductsExists) {
    await db.schema.createTableIfNotExists("loan_products", (table) => {
      table.increments("id").primary();
      table.string("name");
      table.float("interestRate");
      table.integer("durationMonths");
      table.float("maxAmount");
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Loan products table created");
  }

  // ---------- Repayments ----------
  const repaymentsExists = await db.schema.hasTable("repayments");
  if (!repaymentsExists) {
    await db.schema.createTableIfNotExists("repayments", (table) => {
      table.increments("id").primary();
      table.integer("loanId").references("id").inTable("loans");
      table.float("amount");
      table.date("dueDate");
      table.boolean("paid").defaultTo(false);
      table.timestamp("paidAt");
      table.timestamp("createdAt").defaultTo(db.fn.now());
      table.boolean("isOverdue").defaultTo(false);
      table.float("penalty").defaultTo(0);
      table.float("interestPaid").defaultTo(0);
    });
    console.log("Repayments table created");
  }

  const hasExcelRepayment = await db.schema.hasColumn(
    "loans",
    "excelRepayment",
  );

  if (!hasExcelRepayment) {
    await db.schema.alterTable("loans", (table) => {
      table.float("excelRepayment").defaultTo(0);
    });
  }

  // ---------- Loan Approvals ----------
  const approvalsExists = await db.schema.hasTable("loan_approvals");

  if (!approvalsExists) {
    await db.schema.createTableIfNotExists("loan_approvals", (table) => {
      table.increments("id").primary();
      table.integer("loanId").references("id").inTable("loans");
      table.integer("approverId").nullable();

      table.string("role"); // chairperson, union_rep, fund_manager
      table.integer("stage"); // 1,2,3

      table.string("status").defaultTo("pending"); // pending, approved, rejected
      table.string("comment");

      table.timestamp("createdAt").defaultTo(db.fn.now());
      table.timestamp("updatedAt").defaultTo(db.fn.now());
    });

    console.log("Loan approvals table created");
  }

  // Payroll table
  const payroll = await db.schema.hasTable("payroll");
  if (!payroll) {
    await db.schema.createTableIfNotExists("payroll", (table) => {
      table.increments("id").primary();
      table.integer("employeeId").references("id").inTable("employees");
      table.float("salary");
      table.float("savingsPercent");
      table.string("month");
      table.string("year");
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Payroll table created");
  }

  // payroll_config
 const payrollConfigExists = await db.schema.hasTable("payroll_config");

if (!payrollConfigExists) {
  await db.schema.createTable("payroll_config", (table) => {
    table.increments("id").primary();
    table.integer("employeeId").references("id").inTable("employees");
    table.float("salary");
    table.float("savingsPercent");
  });

  console.log("Payroll config table created");
}

  // payroll_history
  const payrollHistoryExists = await db.schema.hasTable("payroll_history");

if (!payrollHistoryExists) {
  await db.schema.createTable("payroll_history", (table) => {
    table.increments("id").primary();
    table.integer("employeeId");
    table.float("salary");
    table.float("savingsDeduction");
    table.float("loanDeduction");
    table.float("netSalary");
    table.integer("month");
    table.integer("year");
    table.timestamp("createdAt").defaultTo(db.fn.now());
  });

  console.log("Payroll history table created");
};

  // Deductions table
  const deductions = await db.schema.hasTable("deductions");
  if (!deductions) {
    await db.schema.createTableIfNotExists("deductions", (table) => {
      table.increments("id").primary();
      table.string("employeeId");
      table.string("loanId").unique();
      table.string("amount");
      table.string("type");
      table.string("month");
      table.string("year");
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Deductions table created");
  }

  // payments
  const payments = await db.schema.hasTable("payments");
  if (!payments) {
    await db.schema.createTableIfNotExists("payments", (table) => {
      table.increments("id").primary();
      table.string("employeeId");
      table.string("amount");
      table.string("phone");
      table.string("reference");
      table
        .string("status")
        .defaultTo("pending");
      table.string("provider");
      table.timestamp("createdAt").defaultTo(db.fn.now());
    });
    console.log("Payments table created");
  }
}

module.exports = init;
