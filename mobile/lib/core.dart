// Umumiy konstantalar, modellar va aloqa (qo'ng'iroq) mantiqi.
// Veb-CRM dagi crm/src/lib/contacts.js bilan bir xil qoidalar.
import 'package:flutter/material.dart';

/// API manzili. Boshqa server kerak bo'lsa: --dart-define=API_BASE=https://...
const apiBase = String.fromEnvironment('API_BASE', defaultValue: 'https://aqcham-crmm.netlify.app');

const remindBefore = Duration(minutes: 10);

class Brand {
  static const navy = Color(0xFF14102B);
  static const purple = Color(0xFF6800FF);
  static const gold = Color(0xFFFFBF00);
  static const bg = Color(0xFFF6F4FB);
  static const line = Color(0xFFE6E1F2);
  static const text = Color(0xFF17142B);
  static const muted = Color(0xFF7A7494);
  static const lav = Color(0xFFF0ECFA);
}

class StatusDef {
  final String key;
  final String label;
  final Color color;
  const StatusDef(this.key, this.label, this.color);
}

const statuses = <StatusDef>[
  StatusDef('new', 'Yangi', Color(0xFF2563EB)),
  StatusDef('no_answer', 'Qayta aloqa', Color(0xFFB45309)),
  StatusDef('negotiation', 'Muzokara', Color(0xFF7C3AED)),
  StatusDef('payment', 'To‘lov kutilmoqda', Color(0xFFD97706)),
  StatusDef('sold', 'Sotildi', Color(0xFF15803D)),
  StatusDef('rejected', 'Rad etdi', Color(0xFFDC2626)),
  StatusDef('next_stream', 'Keyingi oqim', Color(0xFF64748B)),
];

StatusDef statusOf(String key) => statuses.firstWhere((s) => s.key == key, orElse: () => statuses.first);

const finalStatuses = ['sold', 'rejected', 'next_stream'];
const talkedStatuses = ['no_answer', 'negotiation', 'payment', 'sold', 'rejected', 'next_stream'];

/// Eski statuslar: Qo‘ng‘iroq qilindi → Qayta aloqa, Kelishildi → To‘lov kutilmoqda.
String fixStatus(String k) => k == 'called' ? 'no_answer' : (k == 'agreed' ? 'payment' : k);

const manualSources = <String, String>{'instagram': 'Instagram', 'telegram': 'Telegram', 'facebook': 'Facebook', 'tiktok': 'TikTok', 'youtube': 'YouTube', 'tavsiya': 'Tavsiya', 'telefon': 'Telefon qo‘ng‘irog‘i', 'boshqa': 'Boshqa'};
const tariffs = <String, String>{'standart': 'Standart', 'premium': 'Premium', 'vip': 'VIP'};

const sizeLabels = <String, String>{
  '1-5': '1–5 xodim',
  '6-20': '6–20 xodim',
  '21-50': '21–50 xodim',
  '50+': '50+ xodim',
  '1-20': '1–20 xodim',
  '20-40': '20–40 xodim',
  '40-60': '40–60 xodim',
  '60+': '60 dan yuqori',
};

const whoLabels = <String, String>{
  'ozim': 'O‘zim',
  'ozim_va_moliyachi': 'O‘zim + moliyachi',
  'xodim': 'Faqat xodim',
  'ozim_va_xodim': 'O‘zim + xodimim',
  'boshqa': 'Boshqa',
};

const rejectReasons = <String>['Narx qimmat', 'Vaqti to‘g‘ri kelmadi', 'Qiziqmadi', 'Keyingi oqimda', 'Joylashuv uzoq'];

const quickComments = <String>['Ko‘tarmadi', 'Telefon o‘chiq', 'O‘zim qo‘ng‘iroq qilaman, dedi', 'Band, keyin qo‘ng‘iroq qiling', 'Narx so‘radi', 'O‘ylab ko‘radi', 'Telegram yubordim'];

String formatSum(int n) {
  final s = n.toString();
  final b = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    if (i > 0 && (s.length - i) % 3 == 0) b.write(' ');
    b.write(s[i]);
  }
  return b.toString();
}

/// 27 000 000 → "27 mln", 1 500 000 → "1,5 mln", 450 000 → "450 ming".
String formatMoney(num v) {
  final n = v.toDouble();
  if (n >= 1e6) {
    final x = (n / 1e5).round() / 10;
    final t = x == x.roundToDouble() ? x.toInt().toString() : x.toString();
    return '${t.replaceAll('.', ',')} mln';
  }
  if (n >= 1e3) return '${(n / 1e3).round()} ming';
  return n.round().toString();
}

String formatUsd(num v) {
  final r = (v * 100).round() / 100;
  if (r == r.roundToDouble()) return '\$${formatSum(r.toInt()).replaceAll(' ', ',')}';
  return '\$$r';
}

String dayKey(DateTime d) => '${d.year}-${two(d.month)}-${two(d.day)}';

String two(int n) => n.toString().padLeft(2, '0');

DateTime? _date(dynamic v) => v is String && v.isNotEmpty ? DateTime.tryParse(v)?.toLocal() : null;
String _str(dynamic v) => v is String ? v : '';

class HistoryEntry {
  final DateTime at;
  final String by, from, to, comment, kind;
  final DateTime? next;
  HistoryEntry({required this.at, required this.by, required this.from, required this.to, required this.comment, required this.kind, this.next});

  factory HistoryEntry.fromJson(Map<String, dynamic> j) => HistoryEntry(
        at: _date(j['at']) ?? DateTime.now(),
        by: _str(j['by']),
        from: fixStatus(_str(j['from'])),
        to: fixStatus(_str(j['to'])),
        comment: _str(j['comment']),
        kind: _str(j['kind']),
        next: _date(j['next']),
      );
}

class Lead {
  final String id, name, phone, tariff, source, campaign, lang, status, lastComment, nextContactNote;
  final String creative, companySize, who, rejectReason, owner;
  final int? amount;
  final DateTime createdAt;
  final int repeatCount;
  final List<HistoryEntry> history;
  final DateTime? nextContactAt;

  Lead({
    required this.id,
    required this.name,
    required this.phone,
    required this.tariff,
    required this.source,
    required this.campaign,
    required this.lang,
    required this.status,
    required this.lastComment,
    required this.nextContactNote,
    required this.createdAt,
    required this.repeatCount,
    required this.history,
    required this.nextContactAt,
    this.creative = '',
    this.companySize = '',
    this.who = '',
    this.rejectReason = '',
    this.owner = '',
    this.amount,
  });

  factory Lead.fromJson(Map<String, dynamic> j) => Lead(
        id: _str(j['id']),
        name: _str(j['name']),
        phone: _str(j['phone']),
        tariff: _str(j['tariff']),
        source: _str(j['source']),
        campaign: j['utm'] is Map ? _str((j['utm'] as Map)['campaign']) : '',
        lang: _str(j['lang']),
        status: _str(j['status']).isEmpty ? 'new' : fixStatus(_str(j['status'])),
        lastComment: _str(j['lastComment']),
        nextContactNote: _str(j['nextContactNote']),
        createdAt: _date(j['createdAt']) ?? DateTime.now(),
        repeatCount: (j['repeatCount'] is num) ? (j['repeatCount'] as num).toInt() : 0,
        history: ((j['history'] as List?) ?? const []).whereType<Map>().map((e) => HistoryEntry.fromJson(Map<String, dynamic>.from(e))).toList(),
        nextContactAt: _date(j['nextContactAt']),
        creative: _str(j['creative']),
        companySize: _str(j['companySize']),
        who: _str(j['who']),
        rejectReason: _str(j['rejectReason']),
        owner: _str(j['owner']),
        amount: j['amount'] is num ? (j['amount'] as num).toInt() : null,
      );

  /// Menejer qilgan aloqalar (sayt va faqat-eslatma yozuvlari hisobga olinmaydi).
  List<HistoryEntry> get contacts => history.where((h) => h.by != 'sayt' && h.kind != 'reminder').toList();

  /// Izohlar, eng yangisi birinchi.
  List<HistoryEntry> get comments => contacts.where((h) => h.comment.isNotEmpty).toList().reversed.toList();

  String get phoneView {
    final m = RegExp(r'^\+998(\d{2})(\d{3})(\d{2})(\d{2})$').firstMatch(phone);
    return m == null ? phone : '+998 (${m[1]}) ${m[2]} ${m[3]} ${m[4]}';
  }
}

class ContactInfo {
  final int count, noAnswer;
  final DateTime? last, talkedAt;
  final Duration? reaction, waiting;
  ContactInfo(this.count, this.noAnswer, this.last, this.talkedAt, this.reaction, this.waiting);
}

ContactInfo contactInfo(Lead lead, [DateTime? now]) {
  now ??= DateTime.now();
  final list = lead.contacts;
  HistoryEntry? talked;
  for (final h in list) {
    if (talkedStatuses.contains(h.to)) {
      talked = h;
      break;
    }
  }
  final reaction = talked == null ? null : _nonNeg(talked.at.difference(lead.createdAt));
  return ContactInfo(
    list.length,
    list.where((h) => h.to == 'no_answer').length,
    list.isEmpty ? null : list.last.at,
    talked?.at,
    reaction,
    talked == null ? _nonNeg(now.difference(lead.createdAt)) : null,
  );
}

Duration _nonNeg(Duration d) => d.isNegative ? Duration.zero : d;

String formatDuration(Duration d) {
  final m = (d.inSeconds / 60).round();
  if (m < 1) return '1 daqiqadan kam';
  if (m < 60) return '$m daq';
  final h = m ~/ 60;
  if (h < 24) return m % 60 != 0 ? '$h soat ${m % 60} daq' : '$h soat';
  final days = h ~/ 24;
  return h % 24 != 0 ? '$days kun ${h % 24} soat' : '$days kun';
}

bool sameDay(DateTime a, DateTime b) => a.year == b.year && a.month == b.month && a.day == b.day;

String hm(DateTime d) => '${two(d.hour)}:${two(d.minute)}';

/// "bugun 20:00", "ertaga 09:30", "22.12, 14:00"
String formatWhen(DateTime d, [DateTime? now]) {
  now ??= DateTime.now();
  if (sameDay(d, now)) return 'bugun ${hm(d)}';
  if (sameDay(d, DateTime(now.year, now.month, now.day + 1))) return 'ertaga ${hm(d)}';
  return '${two(d.day)}.${two(d.month)}, ${hm(d)}';
}

String formatDateTime(DateTime d) => '${two(d.day)}.${two(d.month)}.${d.year}, ${hm(d)}';

enum ReminderKind { overdue, soon, today, later }

class ReminderState {
  final ReminderKind kind;
  final Duration diff;
  ReminderState(this.kind, this.diff);
}

ReminderState? reminderState(Lead lead, [DateTime? now]) {
  final next = lead.nextContactAt;
  if (next == null) return null;
  now ??= DateTime.now();
  final diff = next.difference(now);
  if (diff.isNegative) return ReminderState(ReminderKind.overdue, diff);
  if (diff <= remindBefore) return ReminderState(ReminderKind.soon, diff);
  return ReminderState(sameDay(next, now) ? ReminderKind.today : ReminderKind.later, diff);
}

String reminderText(Lead lead, [DateTime? now]) {
  final st = reminderState(lead, now);
  if (st == null) return '';
  final abs = st.diff.abs();
  return st.kind == ReminderKind.overdue ? '${formatDuration(abs)} kechikdi' : '${formatDuration(abs)} qoldi';
}

/// Izohdan vaqtni ajratadi: "ertaga 20:00", "bugun 18.30", "soat 10". Topilmasa null.
DateTime? parseWhen(String text, [DateTime? now]) {
  now ??= DateTime.now();
  final s = text.toLowerCase().replaceAll(RegExp('[‘’`ʻ]'), "'");
  final m = RegExp(r'(?:soat\s*)?\b([01]?\d|2[0-3])\s*[:.\-]\s*([0-5]\d)\b').firstMatch(s) ?? RegExp(r'soat\s*([01]?\d|2[0-3])\b').firstMatch(s);
  if (m == null) return null;
  final h = int.parse(m.group(1)!);
  final min = m.groupCount >= 2 && m.group(2) != null ? int.parse(m.group(2)!) : 0;
  int? add;
  if (RegExp(r'\bindinga\b').hasMatch(s)) {
    add = 2;
  } else if (RegExp(r'\bertaga\b').hasMatch(s)) {
    add = 1;
  } else if (RegExp(r'\bbugun\b').hasMatch(s)) {
    add = 0;
  }
  var d = DateTime(now.year, now.month, now.day + (add ?? 0), h, min);
  if (add == null && !d.isAfter(now)) d = DateTime(d.year, d.month, d.day + 1, h, min);
  return d;
}

/// Foizlarni butun songa shunday yaxlitlaydiki, yig'indisi aniq 100 bo'ladi.
List<int> percents(List<int> counts) {
  final total = counts.fold<int>(0, (a, b) => a + b);
  if (total == 0) return counts.map((_) => 0).toList();
  final raw = counts.map((n) => n / total * 100).toList();
  final out = raw.map((v) => v.floor()).toList();
  var left = 100 - out.fold<int>(0, (a, b) => a + b);
  final order = List<int>.generate(raw.length, (i) => i)
    ..sort((a, b) {
      final c = (raw[b] - raw[b].floor()).compareTo(raw[a] - raw[a].floor());
      return c != 0 ? c : a.compareTo(b);
    });
  for (final i in order) {
    if (left <= 0) break;
    out[i]++;
    left--;
  }
  return out;
}
