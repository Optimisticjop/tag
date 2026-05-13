const db = require("../db");
const XLSX = require("xlsx");

// CREATE PRODUCT
exports.createProduct = async (req, res) => {
  const { name, interestRate, durationMonths, maxAmount } = req.body;

  await db("loan_products").insert({
    name,
    interestRate,
    durationMonths,
    maxAmount,
  });

  res.json({ message: "Loan product created" });
};

// GET PRODUCTS
exports.getProducts = async (req, res) => {
  const products = await db("loan_products");
  res.json(products);
};

exports.uploadLoanProducts = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "No file uploaded" });
    }

    const workbook = XLSX.read(req.file.buffer, { type: "buffer" });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const data = XLSX.utils.sheet_to_json(sheet);

    for (const row of data) {
      const name = row.name || row.Name;
      const interestRate = row.interest || row.interestRate;
      const maxAmount = row.maxAmount || row.max_amount;

      if (!name) continue;

      await db("loan_products").insert({
        name,
        interestRate: Number(interestRate) || 0,
        maxAmount: Number(maxAmount) || 0,
      });
    }

    res.json({ message: "Loan products uploaded successfully" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Upload failed" });
  }
};
