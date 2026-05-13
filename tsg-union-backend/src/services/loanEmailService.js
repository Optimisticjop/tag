const { sendEmail } = require("../utils/email");
const db = require("../db");

// helper: get role email
const getRoleEmail = async (role) => {
  const user = await db("employees").where({ role }).first();
  return user?.email;
};

// 1. New loan submitted
const notifyLoanCreated = async (loan, amount) => {
  const roles = ["union_rep", "fund_manager", "chairman"];

  for (const role of roles) {
    const email = await getRoleEmail(role);

    if (email) {
      await sendEmail({
        to: email,
        subject: "New Loan Application",
        text: `A new loan of ₵${amount} has been submitted.`,
      });
    }
  }
};

// 2. Next approval stage
const notifyNextApprover = async (role, loanId) => {
  const email = await getRoleEmail(role);

  if (!email) return;

  await sendEmail({
    to: email,
    subject: "Loan Pending Your Approval",
    text: `Loan ID ${loanId} is now waiting for your approval.`,
  });
};

// 3. Final approval
const notifyLoanApproved = async (employeeEmail, loanId) => {
  await sendEmail({
    to: employeeEmail,
    subject: "Loan Approved",
    text: `Your loan #${loanId} has been fully approved.`,
  });
};

module.exports = {
  notifyLoanCreated,
  notifyNextApprover,
  notifyLoanApproved,
};
