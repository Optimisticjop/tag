import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:flutter/material.dart';
import '../screens/profile_screen.dart';

class ApiService {
  static const String baseUrl = "http://10.0.2.2:5000";

  static Future<Map<String, dynamic>> login(
    String email,
    String password,
  ) async {
    final res = await http.post(
      Uri.parse("$baseUrl/api/auth/login"),
      headers: {"Content-Type": "application/json"},
      body: jsonEncode({"email": email, "password": password}),
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Login failed: ${res.body}");
    }
  }

  static Future<List<dynamic>> getMyLoans(String token) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/loans/my-loans"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch loans");
    }
  }

  static Future<Map<String, dynamic>> getSummary(
    String token,
    int userId,
  ) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/savings/$userId/summary"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch summary");
    }
  }

  static Future<List<dynamic>> getTransactions(String token, int userId) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/savings/$userId/transactions"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch transactions");
    }
  }


  static Future<List<dynamic>> getRepayments(String token, int loanId) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/loans/$loanId/repayments"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch repayments");
    }
  }

  static Future<List<dynamic>> getLoanProducts(String token) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/loan-products"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch loan products");
    }
  }

  static Future applyLoan(
    String token,
    int productId,
    double amount,
    int durationMonths,
  ) async {
    final res = await http.post(
      Uri.parse("$baseUrl/api/loans/apply"), 
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer $token",
      },
      body: jsonEncode({
        "productId": productId,
        "amount": amount,
        "durationMonths": durationMonths,
      }),
    );

    if (res.statusCode != 200) {
      throw Exception(res.body); 
    }

    return jsonDecode(res.body);
  } 

static Future<List<dynamic>> getPayroll(String token) async {
    final res = await http.get(
      Uri.parse("$baseUrl/api/payroll"),
      headers: {"Authorization": "Bearer $token"},
    );

    if (res.statusCode == 200) {
      return jsonDecode(res.body);
    } else {
      throw Exception("Failed to fetch payroll");
    }
  }
}




class AuthGate extends StatelessWidget {
  final Widget child;
  final Map<String, dynamic> user;

  const AuthGate({required this.child, required this.user});

  @override
  Widget build(BuildContext context) {
    final innerUser = user["user"] ?? {};
    final mustChange = innerUser["mustChangePassword"] == true;

    if (mustChange) {
      return WillPopScope(
        onWillPop: () async => false,
        child: ProfileScreen(user),
      );
    }

    return child;
  }
}
