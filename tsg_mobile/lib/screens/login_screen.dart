import 'package:flutter/material.dart';
import '../services/api.dart';
import '../services/storage_helper.dart';
  
class LoginScreen extends StatefulWidget {
  @override
  _LoginScreenState createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  String email = "";
  String password = "";

 void handleLogin() async {
    try {
      final res = await ApiService.login(email, password);

      if (res["token"] != null) {
        final user = res["user"];

        await StorageService.saveUser({"token": res["token"], "user": user});

        // ✅ FORCE PASSWORD CHANGE
        if (user["mustChangePassword"] == true) {
          Navigator.pushReplacementNamed(
            context,
            "/profile",
            arguments: {"token": res["token"], "user": user},
          );
          return;
        }

        Navigator.pushReplacementNamed(
          context,
          "/dashboard",
          arguments: {"token": res["token"], "user": user},
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(SnackBar(content: Text("Login failed")));
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text("Login")),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            TextField(
              onChanged: (v) => email = v,
              decoration: InputDecoration(labelText: "Email"),
            ),
            TextField(
              onChanged: (v) => password = v,
              obscureText: true,
              decoration: InputDecoration(labelText: "Password"),
            ),
            SizedBox(height: 20),
            ElevatedButton(onPressed: handleLogin, child: Text("Login")),
          ],
        ),
      ),
    );
  }
}
