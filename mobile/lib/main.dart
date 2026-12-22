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
      // Telefon shrifti katta qilingan bo‘lsa ham yozuvlar tushib ketmasin: masshtab 1.1 dan oshmaydi.
      builder: (context, child) => MediaQuery(
        data: MediaQuery.of(context).copyWith(textScaler: MediaQuery.of(context).textScaler.clamp(minScaleFactor: 0.9, maxScaleFactor: 1.1)),
        child: child ?? const SizedBox.shrink(),
      ),
      title: 'Aqcham CRM',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        useMaterial3: true,
        fontFamily: 'Poppins',
        colorScheme: ColorScheme.fromSeed(seedColor: Brand.purple, surface: Colors.white),
        scaffoldBackgroundColor: Brand.bg,
        navigationBarTheme: NavigationBarThemeData(
          backgroundColor: Colors.white,
          indicatorColor: const Color(0xFFEDE5FF),
          labelTextStyle: WidgetStateProperty.resolveWith((st) => TextStyle(fontSize: 12, fontWeight: st.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w400, color: st.contains(WidgetState.selected) ? Brand.purple : Brand.muted)),
        ),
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
