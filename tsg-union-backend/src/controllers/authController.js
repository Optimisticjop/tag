const db = require("../db");
const bcrypt = require("bcrypt");
const { generateToken } = require("../utils/auth");

exports.login = async (req, res) => {
  const { email, password } = req.body;

  const user = await db("employees").where({ email }).first();
  if (!user) return res.status(404).json({ message: "User not found" });

  const match = await bcrypt.compare(password, user.password);
  if (!match) return res.status(400).json({ message: "Invalid credentials" });

  const token = generateToken(user);

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      staffId: user.staffId,
      role: user.role.toLowerCase().trim(),
      mustChangePassword: user.mustChangePassword,
    },
  });
};

exports.changePassword = async (req, res) => {
  const userId = req.user.id;
  const { oldPassword, newPassword } = req.body;

  const user = await db("employees").where({ id: userId }).first();

  const match = await bcrypt.compare(oldPassword, user.password);
  if (!match) {
    return res.status(400).json({ message: "Old password is incorrect" });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  await db("employees").where({ id: userId }).update({
    password: hashedPassword,
    mustChangePassword: false,
  });

  res.json({ message: "Password changed successfully" });
};


// For mobile
exports.getMe = async (req, res) => {
  const user = await db("employees")
    .where({ id: req.user.id })
    .select("id", "name", "email", "staffId", "role")
    .first();

  res.json(user);
};