const db = require("./db");
const bcrypt = require("bcrypt");
const init = require("./models/init");

async function seedUsers() {
  await init();

  const password = await bcrypt.hash("tsg@123", 10);

  // ADMIN
  await db("employees").insert({
    name: "Super Admin",
    email: "kay@tsg.com",
    password,
    staffId: "TSGAdmin",
    role: "admin",
    mustChangePassword: false,
  });

  // CHAIRPERSON
  await db("employees").insert({
    name: "Chairperson",
    email: "chair@tsg.com",
    password,
    staffId: "TSGchair",
    role: "chairman",
    mustChangePassword: false,
  });

  // UNION REP
  await db("employees").insert({
    name: "Union Rep",
    email: "union@tsg.com",
    password,
    staffId: "TSGrep",
    role: "union_rep",
    mustChangePassword: false,
  });

  // FUND MANAGER
  await db("employees").insert({
    name: "Fund Manager",
    email: "fund@tsg.com",
    password,
    staffId: "TSGfundManager",
    role: "fund_manager",
    mustChangePassword: false,
  });

  console.log("Admin created!");
  console.log("Chairperson created!");
  console.log("Union rep created!");
  console.log("Fund manager created!");

  process.exit();
}

seedUsers();