import 'package:flutter/material.dart';
import '../services/api.dart';

class RepaymentsScreen extends StatefulWidget {
  final Map data;
  final int loanId;

  RepaymentsScreen(this.data, this.loanId);

  @override
  _RepaymentsScreenState createState() => _RepaymentsScreenState();
}

class _RepaymentsScreenState extends State<RepaymentsScreen> {
  List repayments = [];

  @override
  void initState() {
    super.initState();
    loadRepayments();
  }

  void loadRepayments() async {
    final res = await ApiService.getRepayments(
      widget.data["token"],
      widget.loanId,
    );

    setState(() => repayments = res);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Repayments")),
      body: ListView(
        children: repayments.map((r) {
          return ListTile(
            title: Text("₵ ${r["amount"]}"),
            subtitle: Text("Due: ${r["dueDate"]}"),
            trailing: Text(
              r["paid"] ? "Paid" : "Pending",
              style: TextStyle(color: r["paid"] ? Colors.green : Colors.orange),
            ),
          );
        }).toList(),
      ),
    );
  }
}
