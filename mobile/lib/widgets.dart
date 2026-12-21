import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'core.dart';

class StatusChip extends StatelessWidget {
  final String status;
  const StatusChip(this.status, {super.key});

  @override
  Widget build(BuildContext context) {
    final s = statusOf(status);
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
      decoration: BoxDecoration(color: s.color.withAlpha(28), borderRadius: BorderRadius.circular(20)),
      child: Row(mainAxisSize: MainAxisSize.min, children: [
        Container(width: 7, height: 7, decoration: BoxDecoration(color: s.color, shape: BoxShape.circle)),
        const SizedBox(width: 6),
        Text(s.label, style: TextStyle(color: s.color, fontSize: 12, fontWeight: FontWeight.w700)),
      ]),
    );
  }
}

class Pill extends StatelessWidget {
  final String text;
  final Color color;
  final IconData? icon;
  const Pill(this.text, {super.key, this.color = Brand.purple, this.icon});

  @override
  Widget build(BuildContext context) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
        decoration: BoxDecoration(color: color.withAlpha(26), borderRadius: BorderRadius.circular(8)),
        child: Row(mainAxisSize: MainAxisSize.min, children: [
          if (icon != null) ...[Icon(icon, size: 13, color: color), const SizedBox(width: 4)],
          Flexible(child: Text(text, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w700))),
        ]),
      );
}

class CardBox extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;

  /// Berilsa, kartochkaning chap chetida shu rangli chiziq chiqadi (status rangi).
  final Color? accent;
  const CardBox({super.key, required this.child, this.padding = const EdgeInsets.all(14), this.accent});

  @override
  Widget build(BuildContext context) {
    final body = Padding(padding: padding, child: child);
    return Container(
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Brand.line),
        boxShadow: const [BoxShadow(color: Color(0x0F14102B), blurRadius: 14, offset: Offset(0, 4))],
      ),
      clipBehavior: Clip.antiAlias,
      child: accent == null
          ? body
          : IntrinsicHeight(
              child: Row(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
                Container(width: 4, color: accent),
                Expanded(child: body),
              ]),
            ),
    );
  }
}

/// Aqcham logotipi (doira).
class Logo extends StatelessWidget {
  final double size;
  const Logo({super.key, this.size = 32});

  @override
  Widget build(BuildContext context) => ClipOval(child: Image.asset('assets/aqcham-logo.png', width: size, height: size, fit: BoxFit.cover));
}

/// Ism bosh harflari bilan doira (status rangida).
class Initials extends StatelessWidget {
  final String name;
  final Color color;
  const Initials(this.name, this.color, {super.key});

  @override
  Widget build(BuildContext context) {
    final parts = name.trim().split(RegExp(r'\s+')).where((e) => e.isNotEmpty).toList();
    final text = parts.isEmpty ? '?' : parts.take(2).map((e) => e[0].toUpperCase()).join();
    return Container(
      width: 40,
      height: 40,
      alignment: Alignment.center,
      decoration: BoxDecoration(color: color.withAlpha(30), shape: BoxShape.circle),
      child: Text(text, style: TextStyle(color: color, fontWeight: FontWeight.w800)),
    );
  }
}

/// Telefon niqobi: faqat 9 raqam yoziladi va "(95) 144 52 65" ko'rinishiga keltiriladi (+998 alohida turadi).
class PhoneFormatter extends TextInputFormatter {
  static String format(String raw) {
    var d = raw.replaceAll(RegExp(r'\D'), '');
    if (d.length > 9 && d.startsWith('998')) d = d.substring(3);
    if (d.length > 9) d = d.substring(0, 9);
    final b = StringBuffer();
    if (d.isNotEmpty) b.write('(${d.substring(0, d.length < 2 ? d.length : 2)}');
    if (d.length >= 2) b.write(') ');
    if (d.length > 2) b.write(d.substring(2, d.length < 5 ? d.length : 5));
    if (d.length > 5) b.write(' ${d.substring(5, d.length < 7 ? d.length : 7)}');
    if (d.length > 7) b.write(' ${d.substring(7)}');
    return b.toString();
  }

  @override
  TextEditingValue formatEditUpdate(TextEditingValue oldValue, TextEditingValue newValue) {
    final text = format(newValue.text);
    return TextEditingValue(text: text, selection: TextSelection.collapsed(offset: text.length));
  }
}

/// Reaksiya tezligi / eslatma rangi (matn har doim bor, rang faqat qo'shimcha).
Color reminderColor(ReminderKind k) {
  switch (k) {
    case ReminderKind.overdue:
      return const Color(0xFFDC2626);
    case ReminderKind.soon:
      return const Color(0xFFB45309);
    case ReminderKind.today:
      return const Color(0xFF0D9488);
    case ReminderKind.later:
      return Brand.muted;
  }
}

Color reactionColor(Duration? d) {
  if (d == null) return Brand.muted;
  if (d <= const Duration(minutes: 15)) return const Color(0xFF16A34A);
  if (d <= const Duration(hours: 1)) return const Color(0xFF0D9488);
  if (d <= const Duration(hours: 24)) return const Color(0xFFB45309);
  return const Color(0xFFDC2626);
}

void toast(BuildContext context, String msg) {
  ScaffoldMessenger.of(context)
    ..hideCurrentSnackBar()
    ..showSnackBar(SnackBar(content: Text(msg), behavior: SnackBarBehavior.floating));
}

Widget emptyState(IconData icon, String text) => Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(mainAxisSize: MainAxisSize.min, children: [
          Icon(icon, size: 44, color: Brand.line),
          const SizedBox(height: 10),
          Text(text, textAlign: TextAlign.center, style: const TextStyle(color: Brand.muted, fontWeight: FontWeight.w600)),
        ]),
      ),
    );
