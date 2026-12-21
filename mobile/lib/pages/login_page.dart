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
        labelStyle: const TextStyle(color: Brand.muted, fontSize: 14),
        floatingLabelStyle: const TextStyle(color: Brand.purple, fontWeight: FontWeight.w500),
        contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 16),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.line)),
        enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.line)),
        focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.purple, width: 1.6)),
      );

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: Brand.navy,
      resizeToAvoidBottomInset: true,
      body: SafeArea(
        bottom: false,
        child: LayoutBuilder(
          builder: (context, c) => SingleChildScrollView(
            child: ConstrainedBox(
              constraints: BoxConstraints(minHeight: c.maxHeight),
              child: IntrinsicHeight(
                child: Column(children: [
                  Expanded(
                    flex: 4,
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 28),
                      child: Column(mainAxisAlignment: MainAxisAlignment.center, children: const [
                        Logo(size: 88),
                        SizedBox(height: 14),
                        Text('Aqcham CRM', style: TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.w700)),
                        SizedBox(height: 4),
                        Text('Arizalar va qo‘ng‘iroqlar nazorati', style: TextStyle(color: Color(0xFFBDB6DD), fontSize: 13.5)),
                      ]),
                    ),
                  ),
                  Container(
                    width: double.infinity,
                    padding: EdgeInsets.fromLTRB(22, 26, 22, 22 + MediaQuery.of(context).padding.bottom),
                    decoration: const BoxDecoration(color: Colors.white, borderRadius: BorderRadius.vertical(top: Radius.circular(26))),
                    child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                      const Text('Kirish', style: TextStyle(fontSize: 19, fontWeight: FontWeight.w700, color: Brand.text)),
                      const SizedBox(height: 16),
                      TextField(
                        controller: _user,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.next,
                        autofillHints: const [AutofillHints.username],
                        inputFormatters: [PhoneFormatter(), LengthLimitingTextInputFormatter(15)],
                        onSubmitted: (_) => _passFocus.requestFocus(),
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
                        decoration: _dec(
                          'Telefon raqam',
                          hint: '(95) 144 52 65',
                          prefix: const Padding(
                            padding: EdgeInsets.only(left: 14, right: 8),
                            child: Center(widthFactor: 1, child: Text('+998', style: TextStyle(fontSize: 17, fontWeight: FontWeight.w700, color: Brand.purple))),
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
                        style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w500),
                        decoration: _dec(
                          'Parol',
                          suffix: IconButton(icon: Icon(_show ? Icons.visibility_off_outlined : Icons.visibility_outlined, color: Brand.muted), onPressed: () => setState(() => _show = !_show)),
                        ),
                      ),
                      if (_error.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 12),
                          child: Text(_error, style: const TextStyle(color: Color(0xFFB91C1C), fontWeight: FontWeight.w500, fontSize: 13)),
                        ),
                      const SizedBox(height: 18),
                      FilledButton(
                        style: FilledButton.styleFrom(
                          backgroundColor: Brand.purple,
                          minimumSize: const Size.fromHeight(52),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
                        ),
                        onPressed: _busy ? null : _submit,
                        child: _busy
                            ? const SizedBox(width: 22, height: 22, child: CircularProgressIndicator(strokeWidth: 2.4, color: Colors.white))
                            : const Text('Kirish', style: TextStyle(fontSize: 16.5, fontWeight: FontWeight.w700)),
                      ),
                    ]),
                  ),
                ]),
              ),
            ),
          ),
        ),
      ),
    );
  }
}
