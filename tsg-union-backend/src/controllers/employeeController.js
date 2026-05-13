const db = require("../db");
const bcrypt = require("bcrypt");

// CREATE EMPLOYEE
exports.createEmployee = async (req, res) => {
  const { name, email, password, role, staffId, salary } = req.body;

  const hashedPassword = await bcrypt.hash(password, 10);

  const [id] = await db("employees").insert({
    name,
    email,
    password: hashedPassword,
    staffId,
    role: (role || "employee").toLowerCase().trim(),
    salary: salary || 0,
    mustChangePassword: true,
  });

  await db("savings").insert({
    employeeId: id,
    balance: 0,
  });

  res.json({ id, message: "Employee created" });
};

// GET ALL
exports.getEmployees = async (req, res) => {
  const employees = await db("employees").select(
    "id",
    "name",
    "email",
    "role",
    "staffId",
    "salary",
    "createdAt",
  );
  res.json(employees);
};

// UPDATE
exports.updateEmployee = async (req, res) => {
  const { id } = req.params;
  const { name, role, salary } = req.body;

  await db("employees").where({ id }).update({ name, role, salary });
  res.json({ message: "Updated successfully" });
};

// DELETE
exports.deleteEmployee = async (req, res) => {
  const { id } = req.params;

  await db("employees").where({ id }).del();
  res.json({ message: "Deleted successfully" });
};
