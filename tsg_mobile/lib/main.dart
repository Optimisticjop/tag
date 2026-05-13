import 'package:flutter/material.dart';
import 'screens/login_screen.dart';
import 'screens/dashboard_screen.dart';
import 'screens/profile_screen.dart';
import 'screens/statement_screen.dart';
import 'screens/transactions_screen.dart';
import 'services/api.dart';
import 'services/storage_helper.dart';
import 'screens/apply_loan_screen.dart';

void main() {
  runApp(TsgMobile());
}

class TsgMobile extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'TSG Credit Union',
      debugShowCheckedModeBanner: false,

      home: FutureBuilder(
        future: StorageService.getUser(),
        builder: (context, snapshot) {
          if (!snapshot.hasData || snapshot.data == null) {
            return LoginScreen();
          }

          return DashboardScreen(snapshot.data as Map<String, dynamic>);
        },
      ),

      onGenerateRoute: (settings) {
        final args = settings.arguments;

        switch (settings.name) {
          case "/dashboard":
            return MaterialPageRoute(
              builder: (_) => AuthGate(
                user: args as Map<String, dynamic>,
                child: DashboardScreen(args),
              ),
            );

          case "/transactions":
            return MaterialPageRoute(
              builder: (_) => AuthGate(
                user: args as Map<String, dynamic>,
                child: TransactionsScreen(args),
              ),
            );

          case "/apply-loan":
            return MaterialPageRoute(
              builder: (_) => AuthGate(
                user: args as Map<String, dynamic>,
                child: ApplyLoanScreen(args),
              ),
            );

          case "/profile":
            return MaterialPageRoute(
              builder: (_) => AuthGate(
                user: args as Map<String, dynamic>,
                child: ProfileScreen(args),
              ),
            );

          case "/statement":
            return MaterialPageRoute(
              builder: (_) => AuthGate(
                user: args as Map<String, dynamic>,
                child: StatementScreen(args),
              ),
            );

          default:
            return null;
        }
      },
    );
  }
}