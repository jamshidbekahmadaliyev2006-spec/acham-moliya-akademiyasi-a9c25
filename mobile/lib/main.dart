import 'package:flutter/material.dart';

import 'alerts.dart';
import 'api.dart';
import 'core.dart';
import 'pages/home_page.dart';
import 'pages/login_page.dart';
import 'store.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await initNotifications();
  await configureBackgroundService();
  runApp(const CrmApp());
}

class CrmApp extends StatelessWidget {
  const CrmApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'Aqcham CRM',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(seedColor: Brand.purple, surface: Colors.white),
        scaffoldBackgroundColor: Brand.bg,
        navigationBarTheme: const NavigationBarThemeData(backgroundColor: Colors.white, indicatorColor: Brand.lav),
      ),
      home: const Gate(),
    );
  }
}

/// Kirgan bo'lsa — asosiy ekran, aks holda — login.
class Gate extends StatefulWidget {
  const Gate({super.key});

  @override
  State<Gate> createState() => _GateState();
}

class _GateState extends State<Gate> {
  bool _loading = true;
  String? _user;
  Store? _store;

  @override
  void initState() {
    super.initState();
    _restore();
  }

  Future<void> _restore() async {
    final token = await Api.token();
    final user = await Api.user();
    if (token != null) {
      await _enter(user ?? '');
    } else if (mounted) {
      setState(() => _loading = false);
    }
  }

  Future<void> _enter(String user) async {
    _store?.dispose();
    final store = Store(onUnauthorized: _logout)..start();
    if (!mounted) return;
    setState(() {
      _user = user;
      _store = store;
      _loading = false;
    });
    await requestNotificationPermission();
    await startWatching();
  }

  Future<void> _logout() async {
    if (_store == null && _user == null) return;
    await stopWatching();
    await Api.signOut();
    _store?.dispose();
    if (!mounted) return;
    setState(() {
      _store = null;
      _user = null;
    });
  }

  @override
  void dispose() {
    _store?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) return const Scaffold(backgroundColor: Brand.navy, body: Center(child: CircularProgressIndicator(color: Brand.gold)));
    final store = _store;
    final user = _user;
    if (store == null || user == null) return LoginPage(onLogin: _enter);
    return HomePage(user: user, store: store, onLogout: _logout);
  }
}
