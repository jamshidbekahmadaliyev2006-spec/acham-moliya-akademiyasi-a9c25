import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import 'core.dart';

/// Status: kichik nuqta + matn (rangli quti yo'q).
class StatusChip extends StatelessWidget {
  final String status;
  const StatusChip(this.status, {super.key});

  @override
  Widget build(BuildContext context) {
    final s = statusOf(status);
    return Row(mainAxisSize: MainAxisSize.min, children: [
      Container(width: 7, height: 7, decoration: BoxDecoration(color: s.color, shape: BoxShape.circle)),
      const SizedBox(width: 6),
      Text(s.label, style: const TextStyle(color: Brand.text, fontSize: 12.5, fontWeight: FontWeight.w500)),
    ]);
  }
}

/// Qisqa belgi (kechikkan eslatma, necha marta qoldirgan va h.k.). Faqat rangli matn.
class Pill extends StatelessWidget {
  final String text;
  final Color color;
  final IconData? icon;
  const Pill(this.text, {super.key, this.color = Brand.purple, this.icon});

  @override
  Widget build(BuildContext context) => Row(mainAxisSize: MainAxisSize.min, children: [
        if (icon != null) ...[Icon(icon, size: 15, color: color), const SizedBox(width: 5)],
        Flexible(child: Text(text, style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w700))),
      ]);
}

/// Oq quti (ingichka chiziq bilan, soyasiz).
class CardBox extends StatelessWidget {
  final Widget child;
  final EdgeInsets padding;
  final double radius;
  const CardBox({super.key, required this.child, this.padding = const EdgeInsets.all(14), this.radius = 14});

  @override
  Widget build(BuildContext context) => Container(
        padding: padding,
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(radius), border: Border.all(color: Brand.line)),
        child: child,
      );
}

/// Bitta oq konteyner ichida chiziq bilan ajratilgan qatorlar.
class GroupedList extends StatelessWidget {
  final List<Widget> children;
  const GroupedList({super.key, required this.children});

  @override
  Widget build(BuildContext context) {
    final items = <Widget>[];
    for (var i = 0; i < children.length; i++) {
      if (i > 0) items.add(const Divider(height: 1, thickness: 1, color: Brand.line));
      items.add(children[i]);
    }
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Brand.line)),
      child: Column(children: items),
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

/// Eslatma rangi (matn har doim bor, rang faqat qo'shimcha).
Color reminderColor(ReminderKind k) {
  switch (k) {
    case ReminderKind.overdue:
      return const Color(0xFFB91C1C);
    case ReminderKind.soon:
      return const Color(0xFFB45309);
    case ReminderKind.today:
      return const Color(0xFF0F766E);
    case ReminderKind.later:
      return Brand.muted;
  }
}

Color reactionColor(Duration? d) {
  if (d == null) return Brand.muted;
  if (d <= const Duration(minutes: 15)) return const Color(0xFF15803D);
  if (d <= const Duration(hours: 1)) return const Color(0xFF0F766E);
  if (d <= const Duration(hours: 24)) return const Color(0xFFB45309);
  return const Color(0xFFB91C1C);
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
          Text(text, textAlign: TextAlign.center, style: const TextStyle(color: Brand.muted, fontWeight: FontWeight.w500)),
        ]),
      ),
    );
