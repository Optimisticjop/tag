// import 'package:flutter/material.dart';
// import 'package:intl/intl.dart';
// import 'package:pdf/widgets.dart' as pw;
// import 'package:printing/printing.dart';
// import '../services/api.dart';

// class StatementScreen extends StatefulWidget {
//   final Map<String, dynamic> data;

//   StatementScreen(this.data);

//   @override
//   _StatementScreenState createState() => _StatementScreenState();
// }

// class _StatementScreenState extends State<StatementScreen> {
//   List loans = [];
//   List transactions = [];

//   List filteredTransactions = [];
//   List filteredLoans = [];

//   bool loading = true;

//   String search = "";
//   String filter = "all";
//   double balance = 0;

//   @override
//   void initState() {
//     super.initState();
//     loadData();
//   }

//   String formatDate(dynamic date) {
//     try {
//       final dt = DateTime.parse(date.toString());
//       return DateFormat('dd MMM yyyy, hh:mm a').format(dt);
//     } catch (e) {
//       return "Invalid date";
//     }
//   }

//   DateTime? parseDate(dynamic value) {
//     try {
//       return DateTime.parse(value.toString());
//     } catch (e) {
//       return null;
//     }
//   }

//   void loadData() async {
//     try {
//       final token = widget.data["token"];
//       final user = widget.data["user"];
//       final userId = user["id"] ?? user["employeeId"];

//       final results = await Future.wait([
//         ApiService.getSummary(token, userId),
//         ApiService.getMyLoans(token),
//         ApiService.getTransactions(token, userId),
//       ]);

//       final summary = results[0] as Map<String, dynamic>;
//       final loanData = results[1] as List<dynamic>;
//       final trx = results[2] as List<dynamic>;

//       setState(() {
//         balance = (summary["balance"] ?? 0).toDouble();
//         loans = loanData;
//         transactions = trx;
//         applyFilters();
//         loading = false;
//       });
//     } catch (e) {
//       print("Statement error: $e");
//       setState(() => loading = false);
//     }
//   }

//   void applyFilters() {
//     final now = DateTime.now();

//     final trxFiltered = transactions.where((t) {
//       final date = parseDate(t["createdAt"]);
//       if (date == null) return false;

//       bool matchDate = true;

//       if (filter == "today") {
//         matchDate =
//             date.day == now.day &&
//             date.month == now.month &&
//             date.year == now.year;
//       } else if (filter == "week") {
//         matchDate = now.difference(date).inDays <= 7;
//       } else if (filter == "month") {
//         matchDate = date.month == now.month && date.year == now.year;
//       } else {
//         matchDate = true;
//       }

//       final desc = (t["description"] ?? "").toString().toLowerCase();
//       final type = (t["type"] ?? "").toString().toLowerCase();

//       final matchSearch = desc.contains(search) || type.contains(search);

//       return matchDate && matchSearch;
//     }).toList();

//     final loanFiltered = loans.where((l) {
//       final loan = l as Map<String, dynamic>;
//       final text = "${loan["productName"]} ${loan["status"]}".toLowerCase();
//       return text.contains(search);
//     }).toList();

//     setState(() {
//       filteredTransactions = trxFiltered;
//       filteredLoans = loanFiltered;
//     });
//   }

//   Color getColor(String type, String? description) {
//     if (description == "MoMo Deposit") return Colors.green;
//     if (description == "Payroll auto savings") return Colors.purple;
//     if (type == "withdrawal") return Colors.red;
//     return Colors.grey;
//   }

//   Future<void> exportPDF() async {
//     final pdf = pw.Document();

//     pdf.addPage(
//       pw.Page(
//         build: (context) {
//           return pw.Column(
//             crossAxisAlignment: pw.CrossAxisAlignment.start,
//             children: [
//               pw.Text("Full Statement", style: pw.TextStyle(fontSize: 18)),
//               pw.SizedBox(height: 10),
//               pw.Text("Transactions"),

//               ...filteredTransactions.map((t) {
//                 return pw.Row(
//                   mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
//                   children: [
//                     pw.Text("₵ ${t["amount"]}"),
//                     pw.Text(t["type"].toString()),
//                     pw.Text(formatDate(t["createdAt"])),
//                   ],
//                 );
//               }),

//               pw.SizedBox(height: 20),
//               pw.Text("Loans"),

//               ...filteredLoans.map((l) {
//                 final loan = l as Map<String, dynamic>;
//                 return pw.Column(
//                   crossAxisAlignment: pw.CrossAxisAlignment.start,
//                   children: [
//                     pw.Text("₵ ${loan["principal"]}"),
//                     pw.Text("Status: ${loan["status"]}"),
//                   ],
//                 );
//               }),
//             ],
//           );
//         },
//       ),
//     );

//     await Printing.layoutPdf(onLayout: (format) async => pdf.save());
//   }

//   Widget filterButton(String label, String value) {
//     return ChoiceChip(
//       label: Text(label),
//       selected: filter == value,
//       onSelected: (_) {
//         setState(() {
//           filter = value;
//           applyFilters();
//         });
//       },
//     );
//   }

//   Widget balanceSection() {
//     return Column(
//         crossAxisAlignment: CrossAxisAlignment.start,
//         children: [
//           Text("Savings", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
//           ),
//           SizedBox(height: 10),

//           ...filteredLoans.map((l) {
//           final excelRepayment = l as Map<String, dynamic>;
//           return Card(
//             child: ListTile(
//               title: Text("₵ ${excelRepayment["principal"]}"),
//               subtitle: Column(
//                 crossAxisAlignment: CrossAxisAlignment.start,
//               ),
//             ),
//           );
//         })
//         ]);
//   }

//   Widget excelRepayment() {
//     return Column(
//       crossAxisAlignment: CrossAxisAlignment.start,
//       children: [
//         Text(
//           "Payment from Excel",
//           style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
//         ),
//         SizedBox(height: 10),

//         ...filteredLoans.map((l) {
//           final excelRepayment = l as Map<String, dynamic>;
//           return Card(
//             child: ListTile(
//               title: Text("₵ ${excelRepayment["excelRepayment"]}"),
//               subtitle: Column(crossAxisAlignment: CrossAxisAlignment.start),
//             ),
//           );
//         }),
//       ],
//     );
//   }
  

//   Widget transactionSection() {
//     return Column(
//       crossAxisAlignment: CrossAxisAlignment.start,
//       children: [
//         Text(
//           "Monthly Payment History",
//           style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
//         ),
//         SizedBox(height: 10),

//         ...filteredTransactions.map((t) {
//           final amount = (t["amount"] ?? 0);
//           final type = (t["type"] ?? "").toString();
//           final description = (t["description"] ?? "").toString();

//           final isLoanRepayment = type == "loan_repayment";

//           return ListTile(
//             title: Text("₵ $amount"),
//             subtitle: Column(
//               crossAxisAlignment: CrossAxisAlignment.start,
//               children: [
//                 Text(description),

//                 if (isLoanRepayment)
//                   Text(
//                     "Monthly Payment: ₵ $amount",
//                     style: TextStyle(fontSize: 12, color: Colors.blueGrey),
//                   ),

//                 Text(
//                   formatDate(t["createdAt"]),
//                   style: TextStyle(fontSize: 12, color: Colors.grey),
//                 ),
//               ],
//             ),
//             trailing: Container(
//               padding: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
//               decoration: BoxDecoration(
//                 color: getColor(type, description),
//                 borderRadius: BorderRadius.circular(10),
//               ),
//               child: Text(type, style: TextStyle(color: Colors.white)),
//             ),
//           );
//         }),

//         if (filteredTransactions.isEmpty)
//           Column(
//             crossAxisAlignment: CrossAxisAlignment.start,
//             children: [
//               Text("No transactions found"),
//               if (balance > 0)
//                 Text(
//                   "Balance exists but no transaction history available",
//                   style: TextStyle(color: Colors.grey, fontSize: 12),
//                 ),
//             ],
//           ),

//         SizedBox(height: 20),
//       ],
//     );
//   }

//   Widget loanSection() {
//     return Column(
//       crossAxisAlignment: CrossAxisAlignment.start,
//       children: [
//         Text(
//           "Loans",
//           style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
//         ),
//         SizedBox(height: 10),

//         ...filteredLoans.map((l) {
//           final loan = l as Map<String, dynamic>;
//           return Card(
//             child: ListTile(
//               title: Text("₵ ${loan["principal"]}"),
//               subtitle: Column(
//                 crossAxisAlignment: CrossAxisAlignment.start,
//                 children: [
//                   Text("Product: ${loan["productName"]}"),
//                   Text("Duration: ${loan["durationMonths"]} months"),
//                   Text("Monthly: ₵ ${loan["monthlyPayment"]}"),
//                   Text("Status: ${loan["status"]}"),
//                 ],
//               ),
//             ),
//           );
//         }),

//         if (filteredLoans.isEmpty) Text("No loans found"),
//       ],
//     );
//   }

//   @override
//   Widget build(BuildContext context) {
//     if (loading) {
//       return Scaffold(
//         appBar: AppBar(title: Text("Statement")),
//         body: Center(child: CircularProgressIndicator()),
//       );
//     }

//     return Scaffold(
//       appBar: AppBar(
//         title: Text("Statement"),
//         actions: [
//           IconButton(icon: Icon(Icons.picture_as_pdf), onPressed: exportPDF),
//         ],
//       ),
//       body: Column(
//         children: [
//           Padding(
//             padding: EdgeInsets.all(10),
//             child: TextField(
//               decoration: InputDecoration(
//                 hintText: "Search statements...",
//                 prefixIcon: Icon(Icons.search),
//                 border: OutlineInputBorder(),
//               ),
//               onChanged: (val) {
//                 search = val.toLowerCase();
//                 applyFilters();
//               },
//             ),
//           ),

//           SingleChildScrollView(
//             scrollDirection: Axis.horizontal,
//             child: Row(
//               children: [
//                 SizedBox(width: 10),
//                 filterButton("All", "all"),
//                 SizedBox(width: 10),
//                 filterButton("Today", "today"),
//                 SizedBox(width: 10),
//                 filterButton("This Week", "week"),
//                 SizedBox(width: 10),
//                 filterButton("This Month", "month"),
//               ],
//             ),
//           ),

//           SizedBox(height: 10),

//           Expanded(
//             child: RefreshIndicator(
//               onRefresh: () async => loadData(),
//               child: ListView(
//                 padding: EdgeInsets.all(16),
//                 children: [
//                   balanceSection(),
//                   loanSection(),
//                   excelRepayment(),
//                   transactionSection(),
//                 ],
//               ),
//             ),
//           ),
//         ],
//       ),
//     );
//   }
// }


import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:pdf/widgets.dart' as pw;
import 'package:printing/printing.dart';
import '../services/api.dart';

class StatementScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  StatementScreen(this.data);

  @override
  _StatementScreenState createState() => _StatementScreenState();
}

class _StatementScreenState extends State<StatementScreen> {
  List loans = [];
  List transactions = [];

  List filteredTransactions = [];
  List filteredLoans = [];

  bool loading = true;

  String search = "";
  String filter = "all";
  double balance = 0;

  @override
  void initState() {
    super.initState();
    loadData();
  }

  DateTime? parseDate(dynamic value) {
    try {
      return DateTime.parse(value.toString());
    } catch (_) {
      return null;
    }
  }

  String formatDate(dynamic date) {
    try {
      final dt = DateTime.parse(date.toString());
      return DateFormat('dd MMM yyyy, hh:mm a').format(dt);
    } catch (_) {
      return "Invalid date";
    }
  }

  void loadData() async {
    try {
      final token = widget.data["token"];
      final user = widget.data["user"];
      final userId = user["id"] ?? user["employeeId"];

      final results = await Future.wait([
        ApiService.getSummary(token, userId),
        ApiService.getMyLoans(token),
        ApiService.getTransactions(token, userId),
      ]);

      final summary = results[0] as Map<String, dynamic>;
      final loanData = results[1] as List<dynamic>;
      final trx = results[2] as List<dynamic>;

      setState(() {
        balance = (summary["balance"] ?? 0).toDouble();
        loans = loanData;
        transactions = trx;
        applyFilters();
        loading = false;
      });
    } catch (e) {
      print("Statement error: $e");
      setState(() => loading = false);
    }
  }

  void applyFilters() {
    final now = DateTime.now();

    final trxFiltered = transactions.where((t) {
      final date = parseDate(t["createdAt"]);
      if (date == null) return false;

      bool matchDate = true;

      if (filter == "today") {
        matchDate =
            date.day == now.day &&
            date.month == now.month &&
            date.year == now.year;
      } else if (filter == "week") {
        matchDate = now.difference(date).inDays <= 7;
      } else if (filter == "month") {
        matchDate = date.month == now.month && date.year == now.year;
      }

      final desc = (t["description"] ?? "").toString().toLowerCase();
      final type = (t["type"] ?? "").toString().toLowerCase();
      final matchSearch = desc.contains(search) || type.contains(search);

      return matchDate && matchSearch;
    }).toList();

    final loanFiltered = loans.where((l) {
      final loan = l as Map<String, dynamic>;
      final text = "${loan["productName"]} ${loan["status"]}".toLowerCase();
      return text.contains(search);
    }).toList();

    setState(() {
      filteredTransactions = trxFiltered;
      filteredLoans = loanFiltered;
    });
  }

  Widget loanSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          "Loans",
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        SizedBox(height: 10),
        ...filteredLoans.map((l) {
          final loan = l as Map<String, dynamic>;
          return Card(
            child: ListTile(
              title: Text("₵ ${loan["principal"]}"),
              subtitle: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text("Product: ${loan["productName"]}"),
                  Text("Duration: ${loan["durationMonths"]} months"),
                  Text("Monthly: ₵ ${loan["monthlyPayment"]}"),
                  Text("Status: ${loan["status"]}"),
                ],
              ),
            ),
          );
        }),
        if (filteredLoans.isEmpty) Text("No loans found"),
      ],
    );
  }

  Widget savingsSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          "Savings Balance",
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        SizedBox(height: 10),
        Card(
          child: ListTile(
            title: Text("Current Balance"),
            trailing: Text("₵ $balance"),
          ),
        ),
      ],
    );
  }

  Widget transactionSection() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          "Transactions",
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold),
        ),
        SizedBox(height: 10),

        ...filteredTransactions.map((t) {
          final amount = t["amount"] ?? 0;
          final type = (t["type"] ?? "").toString();
          final description = (t["description"] ?? "").toString();

          return ListTile(
            title: Text("₵ $amount"),
            subtitle: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(description),
                Text(
                  formatDate(t["createdAt"]),
                  style: TextStyle(fontSize: 12, color: Colors.grey),
                ),
              ],
            ),
            trailing: Container(
              padding: EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: type == "withdrawal" ? Colors.red : Colors.green,
                borderRadius: BorderRadius.circular(10),
              ),
              child: Text(type, style: TextStyle(color: Colors.white)),
            ),
          );
        }),

        if (filteredTransactions.isEmpty) Text("No transactions found"),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    if (loading) {
      return Scaffold(
        appBar: AppBar(title: Text("Statement")),
        body: Center(child: CircularProgressIndicator()),
      );
    }

    return Scaffold(
      appBar: AppBar(title: Text("Statement")),
      body: ListView(
        padding: EdgeInsets.all(16),
        children: [
          savingsSection(),
          SizedBox(height: 20),
          loanSection(),
          SizedBox(height: 20),
          transactionSection(),
        ],
      ),
    );
  }
}
