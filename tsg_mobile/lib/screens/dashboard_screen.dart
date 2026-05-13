import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import '../services/api.dart';
import 'profile_screen.dart';

class DashboardScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  DashboardScreen(this.data);

  @override
  _DashboardScreenState createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  double balance = 0;
  List loans = [];
  bool loading = true;

  @override
  void initState() {
    super.initState();
    fetchData();
  }

  String formatDate(String? date) {
    if (date == null) return "N/A";
    try {
      final dt = DateTime.parse(date);
      return DateFormat('dd MMM yyyy').format(dt);
    } catch (e) {
      return "Invalid date";
    }
  }

  Future fetchData() async {
    try {
      final token = widget.data["token"];
      final user = widget.data["user"];
      final userId = user["id"];

      final results = await Future.wait([
        ApiService.getSummary(token, userId),
        ApiService.getMyLoans(token),
      ]);

      final summary = results[0] as Map<String, dynamic>;
      final loanData = results[1] as List<dynamic>;

      if (!mounted) return;

      setState(() {
        balance = (summary["balance"] ?? 0).toDouble();
        loans = loanData;
        loading = false;
      });
    } catch (e) {
      print(e);
      if (!mounted) return;
      setState(() => loading = false);
    }
  }

  Widget tile(String title, IconData icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: Colors.blue.shade50,
          borderRadius: BorderRadius.circular(12),
        ),
        padding: EdgeInsets.all(16),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 28, color: Colors.blue),
            SizedBox(height: 8),
            Text(title, textAlign: TextAlign.center),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return Scaffold(body: Center(child: CircularProgressIndicator()));
    }

    final loan = loans.isNotEmpty ? loans[0] as Map<String, dynamic> : null;

    return Scaffold(
      appBar: AppBar(
        title: Text("TSG Credit Union"),
        actions: [
          IconButton(
            icon: Icon(Icons.person),
            onPressed: () {
              Navigator.push(
                context,
                MaterialPageRoute(builder: (_) => ProfileScreen(widget.data)),
              );
            },
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: fetchData,
        child: ListView(
          padding: EdgeInsets.all(16),
          children: [
            // 💰 BALANCE CARD
            Container(
              padding: EdgeInsets.all(20),
              decoration: BoxDecoration(
                color: Colors.blue,
                borderRadius: BorderRadius.circular(12),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    "Savings Balance",
                    style: TextStyle(color: Colors.white70),
                  ),
                  SizedBox(height: 10),
                  Text(
                    "₵ $balance",
                    style: TextStyle(
                      color: Colors.white,
                      fontSize: 26,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ],
              ),
            ),

            SizedBox(height: 20),

            GridView.count(
              crossAxisCount: 3,
              shrinkWrap: true,
              physics: NeverScrollableScrollPhysics(),
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              children: [
                tile("Transactions", Icons.swap_horiz, () {
                  Navigator.pushNamed(
                    context,
                    "/transactions",
                    arguments: widget.data,
                  );
                }),
                tile("Apply Loan", Icons.add, () {
                  Navigator.pushNamed(
                    context,
                    "/apply-loan",
                    arguments: widget.data,
                  );
                }),
                tile("Statement", Icons.receipt_long, () {
                  Navigator.pushNamed(
                    context,
                    "/statement",
                    arguments: widget.data,
                  );
                }),
              ],
            ),

            SizedBox(height: 20),

            // 💳 LOAN SUMMARY
            Text(
              "My Loan",
              style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
            ),

            SizedBox(height: 10),

            loan == null
                ? Text("No active loan")
                : Card(
                    child: ListTile(
                      title: Text("Amount: ₵ ${loan["principal"]}"),
                      subtitle: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text("Duration: ${loan["durationMonths"]} months"),
                          Text("Monthly: ₵ ${loan["monthlyPayment"]}"),
                          SizedBox(height: 5),

                          // ✅ NEW DATE FIELD (FIXED)
                          Text(
                            "Applied on ${formatDate(loan["createdAt"])}",
                            style: TextStyle(fontSize: 12, color: Colors.grey),
                          ),
                        ],
                      ),
                    ),
                  ),
          ],
        ),
      ),
    );
  }
}
