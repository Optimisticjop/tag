require("dotenv").config();
const express = require("express");
const cors = require("cors");
const initDB = require("./models/init");
const db = require("./db");
const authRoutes = require("./routes/authRoutes");
const employeeRoutes = require("./routes/employeeRoutes");
const savingsRoutes = require("./routes/savingsRoutes");
const loanProductRoutes = require("./routes/loanProductRoutes");
const loanRoutes = require("./routes/loanRoutes");
const { checkOverdues } = require("./utils/loanMonitor");
const payrollRoutes = require("./routes/payrollRoutes");
const uploadRoutes = require("./routes/uploadRoutes");
const reportRoutes = require("./routes/reportRoutes");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/employees", employeeRoutes);
app.use("/api/savings", savingsRoutes);
app.use("/api/loan-products", loanProductRoutes);
app.use("/api/loans", loanRoutes);
app.use("/api/payroll", payrollRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/reports", reportRoutes);


// Initialize DB
initDB();

setInterval(
  () => {
    checkOverdues(db);
  },
  1000 * 60 * 60,
);

// Basic route
app.get("/", (req, res) => {
  res.send("Employee Savings Backend Running!");
});

app.listen(PORT, () =>
  console.log(`Server running on http://localhost:${PORT}`),
);
