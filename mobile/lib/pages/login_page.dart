import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../api.dart';
import '../core.dart';
import '../widgets.dart';

class LoginPage extends StatefulWidget {
  final void Function(String user) onLogin;
  const LoginPage({super.key, required this.onLogin});

  @override
  State<LoginPage> createState() => _LoginPageState();
}

class _LoginPageState extends State<LoginPage> {
  final _user = TextEditingController();
  final _pass = TextEditingController();
  final _passFocus = FocusNode();
  bool _show = false;
  bool _busy = false;
  String _error = '';

  @override
  void dispose() {
    _user.dispose();
    _pass.dispose();
    _passFocus.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final digits = _user.text.replaceAll(RegExp(r'\D'), '');
    if (digits.length != 9) {
      setState(() => _error = 'Telefon raqamni to‘liq kiriting');
      return;
    }
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      final name = await Api.login(digits, _pass.text);
      widget.onLogin(name);
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _pass.clear();
        _busy = false;
      });
    }
  }

  InputDecoration _dec(String label, {Widget? prefix, Widget? suffix, String? hint}) => InputDecoration(
        labelText: label,
        hintText: hint,
        prefixIcon: prefix,
        suffixIcon: suffix,
        filled: true,
        fillColor: Brand.lav,
        labelStyle: const TextStyle(color: Brand.muted, fontWeight: FontWeight.w600),
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 16),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: BorderSide.none),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(16), borderSide: const BorderSide(color: Brand.purple, width: 1.6)),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [Color(0xFF0D0A22), Color(0xFF241258), Color(0xFF4B12B8)]),
        ),
        child: Stack(children: [
          // dekorativ yorug'lik dog'lari
          Positioned(top: -90, right: -70, child: _blob(260, Brand.purple, 90)),
          Positioned(bottom: -110, left: -80, child: _blob(300, Brand.gold, 38)),
          SafeArea(
            child: Center(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(22, 24, 22, 24),
                child: ConstrainedBox(
                  constraints: const BoxConstraints(maxWidth: 420),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                    Center(
                      child: Container(
                        padding: const EdgeInsets.all(5),
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          gradient: const LinearGradient(colors: [Brand.gold, Color(0xFFB57CFF)]),
                          boxShadow: [BoxShadow(color: Brand.purple.withAlpha(140), blurRadius: 40, spreadRadius: 2)],
                        ),
                        child: const Logo(size: 92),
                      ),
                    ),
                    const SizedBox(height: 18),
                    const Text('Aqcham CRM', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 30, fontWeight: FontWeight.w800, letterSpacing: .3)),
                    const SizedBox(height: 6),
                    const Text('Arizalar va qo‘ng‘iroqlar nazorati', textAlign: TextAlign.center, style: TextStyle(color: Color(0xFFD9D2F5), fontSize: 14.5)),
                    const SizedBox(height: 26),
                    Container(
                      padding: const EdgeInsets.fromLTRB(20, 22, 20, 20),
                      decoration: BoxDecoration(
                        color: Colors.white,
                        borderRadius: BorderRadius.circular(28),
                        boxShadow: const [BoxShadow(color: Color(0x66000000), blurRadius: 40, offset: Offset(0, 18))],
                      ),
                      child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                        const Text('Tizimga kirish', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w800, color: Brand.text)),
                        const SizedBox(height: 16),
                        TextField(
                          controller: _user,
                          keyboardType: TextInputType.phone,
                          textInputAction: TextInputAction.next,
                          autofillHints: const [AutofillHints.username],
                          inputFormatters: [PhoneFormatter(), LengthLimitingTextInputFormatter(15)],
                          onSubmitted: (_) => _passFocus.requestFocus(),
                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700),
                          decoration: _dec(
                            'Telefon raqam',
                            hint: '(95) 144 52 65',
                            prefix: const Padding(
                              padding: EdgeInsets.only(left: 16, right: 6),
                              child: Center(widthFactor: 1, child: Text('+998', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w800, color: Brand.purple))),
                            ),
                          ),
                        ),
                        const SizedBox(height: 12),
                        TextField(
                          controller: _pass,
                          focusNode: _passFocus,
                          obscureText: !_show,
                          autofillHints: const [AutofillHints.password],
                          onSubmitted: (_) => _busy ? null : _submit(),
                          style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600),
                          decoration: _dec(
                            'Parol',
                            prefix: const Icon(Icons.lock_outline, color: Brand.muted),
                            suffix: IconButton(icon: Icon(_show ? Icons.visibility_off_outlined : Icons.visibility_outlined, color: Brand.muted), onPressed: () => setState(() => _show = !_show)),
                          ),
                        ),
                        if (_error.isNotEmpty)
                          Padding(
                            padding: const EdgeInsets.only(top: 12),
                            child: Container(
                              padding: const EdgeInsets.all(10),
                              decoration: BoxDecoration(color: const Color(0xFFFEF2F2), borderRadius: BorderRadius.circular(12)),
                              child: Row(children: [
                                const Icon(Icons.error_outline, size: 18, color: Color(0xFFDC2626)),
                                const SizedBox(width: 8),
                                Expanded(child: Text(_error, style: const TextStyle(color: Color(0xFFB91C1C), fontWeight: FontWeight.w600, fontSize: 13))),
                              ]),
                            ),
                          ),
                        const SizedBox(height: 18),
                        SizedBox(
                          height: 54,
                          child: DecoratedBox(
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(18),
                              gradient: const LinearGradient(colors: [Color(0xFF8A3DFF), Brand.purple]),
                              boxShadow: [BoxShadow(color: Brand.purple.withAlpha(110), blurRadius: 18, offset: const Offset(0, 8))],
                            ),
                            child: FilledButton(
                              style: FilledButton.styleFrom(backgroundColor: Colors.transparent, shadowColor: Colors.transparent, shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(18))),
                              onPressed: _busy ? null : _submit,
                              child: _busy
                                  ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white))
                                  : const Row(mainAxisAlignment: MainAxisAlignment.center, children: [
                                      Text('Kirish', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700)),
                                      SizedBox(width: 8),
                                      Icon(Icons.arrow_forward_rounded, size: 20),
                                    ]),
                            ),
                          ),
                        ),
                      ]),
                    ),
                  ]),
                ),
              ),
            ),
          ),
        ]),
      ),
    );
  }

  Widget _blob(double size, Color color, int alpha) => Container(
        width: size,
        height: size,
        decoration: BoxDecoration(shape: BoxShape.circle, gradient: RadialGradient(colors: [color.withAlpha(alpha), color.withAlpha(0)])),
      );
}
