exports.checkOverdues = async (db) => {
  const today = new Date();

  const overdue = await db("repayments")
    .where("paid", false)
    .andWhere("dueDate", "<", today);

  for (let r of overdue) {
    await db("repayments")
      .where({ id: r.id })
      .update({
        isOverdue: true,
        penalty: r.amount * 0.05, 
      });
  }
};
