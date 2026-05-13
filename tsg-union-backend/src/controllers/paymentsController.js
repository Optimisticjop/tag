const db = require("../db");
const axios = require("axios");

// INITIATE PAYMENT
exports.initiatePayment = async (req, res) => {
  const { amount, phone } = req.body;
  const userId = req.user.id;

  const reference = "PAY-" + Date.now();

  // Save as pending
  await db("payments").insert({
    employeeId: userId,
    amount,
    phone,
    reference,
    status: "pending",
    provider: "mtn",
  });

  try {
    // Call MTN API 
    await axios.post(
      "https://sandbox.momodeveloper.mtn.com/collection/v1_0/requesttopay", // Using sandbox as example
      {
        amount,
        currency: "GHS",
        externalId: reference,
        payer: {
          partyIdType: "MSISDN",
          partyId: phone,
        },
        payerMessage: "Savings deposit",
        payeeNote: "TSG Union",
      },
    );

    res.json({ message: "Payment request sent", reference });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Payment failed" });
  }
};


exports.paymentCallback = async (req, res) => {
  const { reference, status } = req.body;

  const payment = await db("payments").where({ reference }).first();

  if (!payment) return res.sendStatus(404);

  if (status === "SUCCESSFUL") {
    // update payment
    await db("payments").where({ reference }).update({ status: "success" });

    // 🔥 ADD TO SAVINGS
    await db("transactions").insert({
      employeeId: payment.employeeId,
      type: "deposit",
      amount: payment.amount,
      description: "MoMo Deposit",
    });
  }

  res.sendStatus(200);
};