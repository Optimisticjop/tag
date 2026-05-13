const db = require("../db");
const xlsx = require("xlsx");

// DEPOSIT
exports.deposit = async (req, res) => {
  const { employeeId, amount } = req.body;

  await db("transactions").insert({
    employeeId,
    type: "deposit",
    amount,
    description: "Savings deposit",
    reference: `TRX-${Date.now()}-${employeeId}`,
    createdAt: new Date(),
  });

  await db("savings").where({ employeeId }).increment("balance", amount);

  res.json({ message: "Deposit successful" });
};

// WITHDRAW
exports.withdraw = async (req, res) => {
  const { employeeId, amount } = req.body;

  const savings = await db("savings").where({ employeeId }).first();

  if (!savings || savings.balance < amount) {
    return res.status(400).json({ message: "Insufficient funds" });
  }

  await db("transactions").insert({
    employeeId,
    type: "withdrawal",
    amount,
    reference: `TRX-${Date.now()}-${employeeId}`,
    createdAt: new Date(),
  });

  await db("savings").where({ employeeId }).decrement("balance", amount);

  res.json({ message: "Withdrawal successful" });
};

// GET BALANCE
const getBalance = async (employeeId) => {
  const deposits = await db("transactions")
    .where({ employeeId, type: "deposit" })
    .sum("amount as total");

  const withdrawals = await db("transactions")
    .where({ employeeId, type: "withdrawal" })
    .sum("amount as total");

  return (deposits[0].total || 0) - (withdrawals[0].total || 0);
};

// TRANSACTION HISTORY
exports.getTransactions = async (req, res) => {
  const { employeeId } = req.params;

  const transactions = await db("transactions as t")
    .join("employees as e", "t.employeeId", "e.id")
    .where("t.employeeId", employeeId)
    .select("t.*", "e.name as employeeName")
    .orderBy("t.createdAt", "desc");

  res.json(transactions);
};

// GET ALL TRANSACTIONS (ADMIN)
exports.getAllTransactions = async (req, res) => {
  const transactions = await db("transactions as t")
    .join("employees as e", "t.employeeId", "e.id")
    .select("t.*", "e.name as employeeName")
    .orderBy("t.createdAt", "desc");

  res.json(transactions);
};

exports.getSummary = async (req, res) => {
  const { employeeId } = req.params;

  const deposits = await db("transactions")
    .where({ employeeId, type: "deposit" })
    .sum("amount as total");

  const withdrawals = await db("transactions")
    .where({ employeeId, type: "withdrawal" })
    .sum("amount as total");

  const balance = (deposits[0].total || 0) - (withdrawals[0].total || 0);

  res.json({ balance });
};

exports.getAllSavings = async (req, res) => {
  const data = await db("savings as s")
    .join("employees as e", "s.employeeId", "e.id")
    .select("s.*", "e.name");

  res.json(data);
};

exports.getSavingsBreakdown = async (req, res) => {
  const data = await db("employees as e")
    .leftJoin("savings as s", "e.id", "s.employeeId")
    .leftJoin("payroll_config as p", "e.id", "p.employeeId")
    .select(
      "e.id as employeeId",
      "e.name",
      "e.staffId",
      "e.salary",
      "p.savingsPercent",
      "s.balance",
    );

  const formatted = data.map((d) => {
    const salary = Number(d.salary || 0);
    const percent = Number(d.savingsPercent || 0);

    return {
      ...d,
      monthlySaved: (salary * percent) / 100,
    };
  });

  res.json(formatted);
};


const ensureSavings = async (employeeId) => {
  const exists = await db("savings").where({ employeeId }).first();
  if (!exists) {
    await db("savings").insert({ employeeId, balance: 0 });
  }
};

// 📥 UPLOAD DEPOSITS
exports.uploadDepositExcel = async (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet);

    for (const row of data) {
      const staffId =
        row.staffId ||
        row.staff_id ||
        row["Staff ID"] ||
        row["STAFF ID"] ||
        row["StaffId"];

      const employee = await db("employees").where({ staffId }).first();
      const amount = Number(row.amount || row.Amount || 0);
      const name = row.name || row.Name || "Unknown";

      if (!employee) continue;

      await db("transactions").insert({
        employeeId: employee.id,
        type: "deposit",
        amount,
        description: `Deposit upload (${name})`,
        reference: `TRX-${Date.now()}-${employee.id}`,
      });

      await ensureSavings(employee.id);

      await db("savings")
        .where({ employeeId: employee.id })
        .increment("balance", amount);
    }

    res.json({ message: "Deposits uploaded successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Upload failed" });
  }
};

// 📤 UPLOAD WITHDRAWALS
exports.uploadWithdrawExcel = async (req, res) => {
  try {
    const workbook = xlsx.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = xlsx.utils.sheet_to_json(sheet);

    for (const row of data) {
      const staffId =
        row.staffId ||
        row.staff_id ||
        row["Staff ID"] ||
        row["STAFF ID"] ||
        row["StaffId"];

      const name = row.name || row.Name || "Unknown";
      const amount = Number(row.amount || row.Amount || 0);

      if (!staffId || !amount) continue;

      const employee = await db("employees").where({ staffId }).first();
      if (!employee) continue;

      const savings = await db("savings")
        .where({ employeeId: employee.id })
        .first();

      if (!savings || savings.balance < amount) continue;

      await db("transactions").insert({
        employeeId: employee.id,
        type: "withdrawal",
        amount,
        description: `Withdraw upload (${name})`,
        reference: `TRX-${Date.now()}-${employee.id}`,
      });

      await db("savings")
        .where({ employeeId: employee.id })
        .decrement("balance", amount);
    }

    res.json({ message: "Withdrawals uploaded successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Upload failed", error: err.message });
  }
};