import 'package:flutter/material.dart';
import '../services/api.dart';
import 'dart:math';

class ApplyLoanScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  ApplyLoanScreen(this.data);

  @override
  _ApplyLoanScreenState createState() => _ApplyLoanScreenState();
}

class _ApplyLoanScreenState extends State<ApplyLoanScreen> {
  List products = [];
  Map<String, dynamic>? selectedProduct;

  String amount = "";
  int duration = 1;
  bool loading = false;

  double monthlyPayment = 0;
  double totalInterest = 0;

  @override
  void initState() {
    super.initState();
    loadProducts();
  }

  void loadProducts() async {
    final token = widget.data["token"];
    final res = await ApiService.getLoanProducts(token);

    setState(() {
      products = res;
    });
  }

  // ✅ CALCULATE EMI (same as backend)
  void calculateLoan() {
    if (selectedProduct == null || amount.isEmpty) return;

    final principal = double.tryParse(amount) ?? 0;
    final rate = selectedProduct!["interestRate"];
    final monthlyRate = rate / 100 / 12;
    final n = duration;

    if (principal <= 0 || n <= 0) return;

    final emi = (principal *
            monthlyRate *
            pow(1 + monthlyRate, n)) /
        (pow(1 + monthlyRate, n) - 1);

    final totalPay = emi * n;

    setState(() {
      monthlyPayment = double.parse(emi.toStringAsFixed(2));
      totalInterest =
          double.parse((totalPay - principal).toStringAsFixed(2));
    });
  }

  void submit() async {
    if (selectedProduct == null || amount.isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Select product and enter amount")),
      );
      return;
    }

    setState(() => loading = true);

    try {
      await ApiService.applyLoan(
        widget.data["token"],
        selectedProduct!["id"],
        double.parse(amount),
        duration,
      );

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Loan application submitted")),
      );

      Navigator.pop(context);
    } catch (e) {
      print("Loan error: $e");

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.toString())),
      );
    }

    setState(() => loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final principal = double.tryParse(amount) ?? 0;

    return Scaffold(
      appBar: AppBar(title: Text("Apply Loan")),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: ListView(
          children: [
            // 🔽 Product Dropdown
            DropdownButtonFormField<Map<String, dynamic>>(
              hint: Text("Select Loan Product"),
              value: selectedProduct,
              items: products.map((p) {
                final product = p as Map<String, dynamic>;

                return DropdownMenuItem<Map<String, dynamic>>(
                  value: product,
                  child: Text(
                    "${product["name"]} (${product["interestRate"]}% - max ${product["maxAmount"]})",
                  ),
                );
              }).toList(),
              onChanged: (val) {
                setState(() {
                  selectedProduct = val;
                });
                calculateLoan();
              },
            ),

            SizedBox(height: 20),

            // 💰 Amount
            TextField(
              keyboardType: TextInputType.number,
              decoration: InputDecoration(labelText: "Amount"),
              onChanged: (v) {
                amount = v;
                calculateLoan();
              },
            ),

            SizedBox(height: 10),

            // 📅 Duration
            TextField(
              keyboardType: TextInputType.number,
              decoration: InputDecoration(labelText: "Duration (months)"),
              onChanged: (v) {
                duration = int.tryParse(v) ?? 1;
                calculateLoan();
              },
            ),

            SizedBox(height: 20),

            // 📊 LOAN PREVIEW
            if (principal > 0 && selectedProduct != null)
              Card(
                elevation: 3,
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text("Loan Summary",
                          style: TextStyle(
                              fontWeight: FontWeight.bold, fontSize: 16)),

                      SizedBox(height: 10),

                      Text("Principal: ₵ $principal"),
                      Text(
                          "Interest Rate: ${selectedProduct!["interestRate"]}%"),
                      Text("Duration: $duration months"),

                      Divider(),

                      Text(
                        "Monthly Payment: ₵ $monthlyPayment",
                        style: TextStyle(fontWeight: FontWeight.bold),
                      ),
                      Text("Total Interest: ₵ $totalInterest"),
                    ],
                  ),
                ),
              ),

            SizedBox(height: 20),

            // Submit
            loading
                ? Center(child: CircularProgressIndicator())
                : ElevatedButton(
                    onPressed: submit,
                    child: Text("Apply Loan"),
                  ),
          ],
        ),
      ),
    );
  }
}