import 'package:flutter/material.dart';

import '../api.dart';
import '../core.dart';

class LoginPage extends StatefulWidget {
  final void Function(String user) onLogin;
  const LoginPage({super.key, required this.onLogin});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _user = TextEditingController();
  final _pass = TextEditingController();
  bool _show = false;
  bool _busy = false;
  String _error = '';

  @override
  void dispose() {
    _user.dispose();
    _pass.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      final name = await Api.login(_user.text.replaceAll(RegExp(r'\D'), ''), _pass.text);
      widget.onLogin(name);
    } on ApiException catch (e) {
      setState(() {
        _error = e.message;
        _pass.clear();
        _busy = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Brand.navy,
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                const Icon(Icons.account_balance_wallet_rounded, color: Brand.gold, size: 48),
                const SizedBox(height: 12),
                const Text('Aqcham CRM', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 28, fontWeight: FontWeight.w800)),
                const SizedBox(height: 4),
                const Text('Arizalar va qo‘ng‘iroqlar nazorati', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFFD9D2F5))),
                const SizedBox(height: 28),
                Container(
                  padding: const EdgeInsets.all(20),
                  decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20)),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    TextField(
                      controller: _user,
                      keyboardType: TextInputType.phone,
                      autofillHints: const [AutofillHints.username],
                      decoration: const InputDecoration(labelText: 'Login (telefon)', prefixText: '+998 ', border: OutlineInputBorder()),
                    ),
                    const SizedBox(height: 12),
                    TextField(
                      controller: _pass,
                      obscureText: !_show,
                      autofillHints: const [AutofillHints.password],
                      onSubmitted: (_) => _busy ? null : _submit(),
                      decoration: InputDecoration(
                        labelText: 'Parol',
                        border: const OutlineInputBorder(),
                        suffixIcon: IconButton(icon: Icon(_show ? Icons.visibility_off : Icons.visibility), onPressed: () => setState(() => _show = !_show)),
                      ),
                    ),
                    if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(_error, style: const TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.w600))),
                    const SizedBox(height: 16),
                    FilledButton(
                      style: FilledButton.styleFrom(backgroundColor: Brand.purple, padding: const EdgeInsets.symmetric(vertical: 14)),
                      onPressed: _busy ? null : _submit,
                      child: Text(_busy ? 'Kirilmoqda…' : 'Kirish'),
                    ),
                  ]),
                ),
              ]),
            ),
          ),
        ),
      ),
    );
  }
}
