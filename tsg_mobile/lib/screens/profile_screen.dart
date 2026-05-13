import 'package:flutter/material.dart';
import '../services/storage_helper.dart';
import 'login_screen.dart';

class ProfileScreen extends StatefulWidget {
  final Map<String, dynamic> data;

  ProfileScreen(this.data);

  @override
  _ProfileScreenState createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  void logout() async {
    await StorageService.logout();

    Navigator.pushAndRemoveUntil(
      context,
      MaterialPageRoute(builder: (_) => LoginScreen()),
      (route) => false,
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = widget.data["user"] ?? {};
    final mustChange = widget.data["user"]?["mustChangePassword"] == true;

    return Scaffold(
      appBar: AppBar(title: Text("Profile")),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Center(
          child: Column(
            children: [
              // 👤 USER INFO
              CircleAvatar(radius: 40, child: Icon(Icons.person, size: 40)),

              SizedBox(height: 10),

              Text(user["name"] ?? "No Name"),
              Text("Staff ID: ${user["staffId"] ?? "N/A"}"), 

              SizedBox(height: 30),

              // 🚪 LOGOUT
              if (!mustChange)
                ElevatedButton(
                  style: ElevatedButton.styleFrom(backgroundColor: Colors.red),
                  onPressed: logout,
                  child: Text("Logout"),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
