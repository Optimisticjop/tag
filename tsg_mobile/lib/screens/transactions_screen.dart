// import 'package:flutter/material.dart';
// import 'package:intl/intl.dart';
// import 'package:pdf/widgets.dart' as pw;
// import 'package:printing/printing.dart';
// import '../services/api.dart';

// class TransactionsScreen extends StatefulWidget {
//   final Map<String, dynamic> data;

//   TransactionsScreen(this.data);

//   @override
//   _TransactionsScreenState createState() => _TransactionsScreenState();
// }

// class _TransactionsScreenState extends State<TransactionsScreen> {
//   List transactions = [];
//   List filtered = [];

//   String search = "";
//   String filter = "all"; // today, week, month

//   @override
//   void initState() {
//     super.initState();
//     fetchTransactions();
//   }

//   String formatDate(dynamic date) {
//     try {
//       final dt = DateTime.parse(date.toString());
//       return DateFormat('dd MMM yyyy, hh:mm a').format(dt);
//     } catch (e) {
//       return "Invalid date";
//     }
//   }

//   void fetchTransactions() async {
//     try {
//       final token = widget.data["token"];
//       final user = widget.data["user"];
//       final userId = user["id"];

//       final res = await ApiService.getTransactions(token, userId);

//       setState(() {
//         transactions = res;
//         applyFilters();
//       });
//     } catch (e) {
//       print("Transaction error: $e");
//     }
//   }

//   void applyFilters() {
//     final now = DateTime.now();

//     List temp = transactions.where((t) {
//       final date = DateTime.parse(t["createdAt"]);

//       // 📅 DATE FILTER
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
//       }

//       // 🔍 SEARCH FILTER
//       final desc = (t["description"] ?? "").toString().toLowerCase();
//       final type = (t["type"] ?? "").toString().toLowerCase();

//       bool matchSearch = desc.contains(search) || type.contains(search);

//       return matchDate && matchSearch;
//     }).toList();

//     setState(() {
//       filtered = temp;
//     });
//   }

//   Color getColor(String type, String? description) {
//     if (description == "MoMo Deposit") return Colors.green;
//     if (description == "Payroll auto savings") return Colors.purple;
//     if (type == "withdrawal") return Colors.red;
//     return Colors.grey;
//   }

//   // 📄 PDF EXPORT
//   Future<void> exportPDF() async {
//     final pdf = pw.Document();

//     pdf.addPage(
//       pw.Page(
//         build: (pw.Context context) {
//           return pw.Column(
//             children: [
//               pw.Text(
//                 "Transaction Statement",
//                 style: pw.TextStyle(fontSize: 18),
//               ),

//               pw.SizedBox(height: 10),

//               ...filtered.map((t) {
//                 return pw.Row(
//                   mainAxisAlignment: pw.MainAxisAlignment.spaceBetween,
//                   children: [
//                     pw.Text("₵ ${t["amount"]}"),
//                     pw.Text(t["type"]),
//                     pw.Text(formatDate(t["createdAt"])),
//                   ],
//                 );
//               }).toList(),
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

//   @override
//   Widget build(BuildContext context) {
//     return Scaffold(
//       appBar: AppBar(
//         title: Text("Transactions"),
//         actions: [
//           IconButton(icon: Icon(Icons.picture_as_pdf), onPressed: exportPDF),
//         ],
//       ),

//       body: Column(
//         children: [
//           // 🔍 SEARCH
//           Padding(
//             padding: EdgeInsets.all(10),
//             child: TextField(
//               decoration: InputDecoration(
//                 hintText: "Search transactions...",
//                 prefixIcon: Icon(Icons.search),
//                 border: OutlineInputBorder(),
//               ),
//               onChanged: (val) {
//                 search = val.toLowerCase();
//                 applyFilters();
//               },
//             ),
//           ),

//           // 📅 FILTERS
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

//           // 📋 LIST
//           Expanded(
//             child: filtered.isEmpty
//                 ? Center(child: Text("No transactions"))
//                 : ListView.builder(
//                     itemCount: filtered.length,
//                     itemBuilder: (context, i) {
//                       final t = filtered[i];

//                       return ListTile(
//                         title: Text("₵ ${t["amount"]}"),

//                         subtitle: Column(
//                           crossAxisAlignment: CrossAxisAlignment.start,
//                           children: [
//                             Text(t["description"] ?? t["type"]),
//                             SizedBox(height: 4),
//                             Text(
//                               formatDate(t["createdAt"]),
//                               style: TextStyle(
//                                 fontSize: 12,
//                                 color: Colors.grey,
//                               ),
//                             ),
//                           ],
//                         ),

//                         trailing: Container(
//                           padding: EdgeInsets.symmetric(
//                             horizontal: 10,
//                             vertical: 5,
//                           ),
//                           decoration: BoxDecoration(
//                             color: getColor(t["type"], t["description"]),
//                             borderRadius: BorderRadius.circular(10),
//                           ),
//                           child: Text(
//                             t["type"],
//                             style: TextStyle(color: Colors.white),
//                           ),
//                         ),
//                       );
//                     },
//                   ),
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

class TransactionsScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  TransactionsScreen(this.data);

  @override
  _TransactionsScreenState createState() => _TransactionsScreenState();
}

class _TransactionsScreenState extends State<TransactionsScreen> {
  List transactions = [];
  List filtered = [];

  String search = "";
  String filter = "all";

  @override
  void initState() {
    super.initState();
    fetchTransactions();
  }

  String formatDate(dynamic date) {
    try {
      return DateFormat(
        'dd MMM yyyy, hh:mm a',
      ).format(DateTime.parse(date.toString()));
    } catch (_) {
      return "Invalid date";
    }
  }

  void fetchTransactions() async {
    final token = widget.data["token"];
    final user = widget.data["user"];
    final userId = user["id"];

    final res = await ApiService.getTransactions(token, userId);

    setState(() {
      transactions = res;
      applyFilters();
    });
  }

  void applyFilters() {
    final now = DateTime.now();

    filtered = transactions.where((t) {
      final date = DateTime.tryParse(t["createdAt"].toString());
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

    setState(() {});
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Transactions")),
      body: Column(
        children: [
          Padding(
            padding: EdgeInsets.all(10),
            child: TextField(
              decoration: InputDecoration(
                hintText: "Search transactions...",
                border: OutlineInputBorder(),
              ),
              onChanged: (val) {
                search = val.toLowerCase();
                applyFilters();
              },
            ),
          ),

          Expanded(
            child: filtered.isEmpty
                ? Center(child: Text("No transactions"))
                : ListView.builder(
                    itemCount: filtered.length,
                    itemBuilder: (context, i) {
                      final t = filtered[i];

                      return ListTile(
                        title: Text("₵ ${t["amount"]}"),
                        subtitle: Text(t["description"] ?? ""),
                        trailing: Text(t["type"] ?? ""),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }
}
