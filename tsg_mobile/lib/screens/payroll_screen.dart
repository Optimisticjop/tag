import 'package:flutter/material.dart';
import '../services/api.dart';

class PayrollScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  PayrollScreen(this.data);

  @override
  _PayrollScreenState createState() => _PayrollScreenState();
}

class _PayrollScreenState extends State<PayrollScreen> {
  List payroll = [];
  bool loading = true;

  @override
  void initState() {
    super.initState();
    fetchPayroll();
  }

  void fetchPayroll() async {
    try {
      final res = await ApiService.getPayroll(widget.data["token"]);

      setState(() {
        payroll = res;
        loading = false;
      });
    } catch (e) {
      print(e);
      setState(() => loading = false);
    }
  }

  Widget payrollCard(Map p) {
    return Card(
      margin: EdgeInsets.only(bottom: 12),
      child: Padding(
        padding: const EdgeInsets.all(12),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // 📅 Month
            Text(
              "Month: ${p["month"]}/${p["year"]}",
              style: TextStyle(fontWeight: FontWeight.bold),
            ),

            Divider(),

            // 💰 Salary Breakdown
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [Text("Salary"), Text("₵ ${p["salary"]}")],
            ),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text("Savings Deduction"),
                Text("- ₵ ${p["savingsDeduction"] ?? 0}"),
              ],
            ),

            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text("Loan Deduction"),
                Text("- ₵ ${p["loanDeduction"] ?? 0}"),
              ],
            ),

            Divider(),

            // ✅ Net Salary
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  "Net Salary",
                  style: TextStyle(fontWeight: FontWeight.bold),
                ),
                Text(
                  "₵ ${p["netSalary"] ?? p["salary"]}",
                  style: TextStyle(
                    fontWeight: FontWeight.bold,
                    color: Colors.green,
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.data["user"];

    return Scaffold(
      appBar: AppBar(title: Text("Payroll")),
      body: loading
          ? Center(child: CircularProgressIndicator())
          : Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // 💼 USER INFO CARD
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(12),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            "Salary: ₵ ${user["salary"] ?? 0}",
                            style: TextStyle(fontSize: 18),
                          ),
                          SizedBox(height: 5),
                          Text(
                            "Auto Savings: ${user["autoDeduct"] == 1 ? "Enabled" : "Disabled"}",
                          ),
                        ],
                      ),
                    ),
                  ),

                  SizedBox(height: 20),

                  // 📜 HISTORY
                  Text("Payroll History", style: TextStyle(fontSize: 18)),

                  SizedBox(height: 10),

                  payroll.isEmpty
                      ? Text("No payroll records")
                      : Expanded(
                          child: ListView.builder(
                            itemCount: payroll.length,
                            itemBuilder: (context, i) {
                              return payrollCard(payroll[i]);
                            },
                          ),
                        ),
                ],
              ),
            ),
    );
  }
}
