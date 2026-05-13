exports.calculateEMI = (principal, rate, months) => {
  const monthlyRate = rate / 100 / 12;

  const emi =
    (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
    (Math.pow(1 + monthlyRate, months) - 1);

  return Number(emi.toFixed(2));
};
