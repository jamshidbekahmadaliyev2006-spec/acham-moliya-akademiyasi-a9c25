import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../core.dart';
import '../store.dart';
import '../widgets.dart';

/// Statistika — veb-CRM (mobil) dagi bilan bir xil bo'limlar.
class StatsPage extends StatefulWidget {
  final Store store;
  const StatsPage({super.key, required this.store});

  @override
  State<StatsPage> createState() => _StatsPageState();
}

class _StatsPageState extends State<StatsPage> {
  int? _days = 30; // null = hammasi

  @override
  Widget build(BuildContext context) {
    final all = widget.store.leads;
    if (all == null) return const Center(child: CircularProgressIndicator());
    final now = DateTime.now();
    final from = _days == null ? null : DateTime(now.year, now.month, now.day - (_days! - 1));
    final items = from == null ? all : all.where((l) => !l.createdAt.isBefore(from)).toList();
    final total = items.length;
    final today = items.where((l) => sameDay(l.createdAt, now)).length;
    final agreed = items.where((l) => l.status == 'agreed').length;
    final conversion = total == 0 ? 0.0 : (agreed / total * 1000).round() / 10;
    final fresh = items.where((l) => l.status == 'new').length;
    final noAnswer = items.where((l) => l.status == 'no_answer').length;

    String prevNote = 'barcha vaqt davomida';
    if (from != null) {
      final prevFrom = DateTime(from.year, from.month, from.day - _days!);
      final prev = all.where((l) => !l.createdAt.isBefore(prevFrom) && l.createdAt.isBefore(from)).length;
      prevNote = 'oldingi $_days kun: $prev ta';
    }

    // Kunlik ustunlar
    final start = from ?? (items.isEmpty ? now : items.map((l) => l.createdAt).reduce((a, b) => a.isBefore(b) ? a : b));
    final first = DateTime(start.year, start.month, start.day);
    final last = DateTime(now.year, now.month, now.day);
    final days = <DateTime>[];
    for (var d = first; !d.isAfter(last); d = DateTime(d.year, d.month, d.day + 1)) {
      days.add(d);
    }
    final perDay = [for (final d in days) items.where((l) => sameDay(l.createdAt, d)).length];
    final dayLabels = _ticks(days.length, 5).map((i) => '${two(days[i].day)}.${two(days[i].month)}').toList();

    final perHour = List<int>.filled(24, 0);
    for (final l in items) {
      perHour[l.createdAt.hour]++;
    }

    final byStatus = [for (final s in statuses) (s.label, items.where((l) => l.status == s.key).length, s.color)];
    final pcts = percents([for (final s in byStatus) s.$2]);

    List<(String, int)> group(String Function(Lead) key) {
      final m = <String, int>{};
      for (final l in items) {
        final k = key(l);
        m[k] = (m[k] ?? 0) + 1;
      }
      final e = m.entries.toList()..sort((a, b) => b.value != a.value ? b.value.compareTo(a.value) : a.key.compareTo(b.key));
      return [for (final x in e) (x.key, x.value)];
    }

    return ListView(padding: const EdgeInsets.fromLTRB(14, 14, 14, 24), children: [
      const Text('Statistika', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      _periods(),
      const SizedBox(height: 12),
      _kpiCard('Jami leadlar', '$total', prevNote, Brand.text, wide: true),
      const SizedBox(height: 12),
      GridView.count(
        crossAxisCount: 2,
        mainAxisSpacing: 12,
        crossAxisSpacing: 12,
        childAspectRatio: 1.45,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        children: [
          _kpiCard('Bugun', '$today', 'bugun kelgan arizalar', Brand.text),
          _kpiCard('Kelishildi', '$agreed', '$conversion% konversiya', const Color(0xFF15803D)),
          _kpiCard('Hali tegilmagan', '$fresh', 'status: Yangi', statusOf('new').color),
          _kpiCard('Javob bermadi', '$noAnswer', 'qayta qo‘ng‘iroq kerak', statusOf('no_answer').color),
        ],
      ),
      const SizedBox(height: 12),
      _section(
        'Kunlik leadlar',
        _days == null ? 'Barcha vaqt davomida kuniga kelgan arizalar' : '$_days kun ichida kuniga kelgan arizalar',
        Column(children: [
          SizedBox(height: 140, child: _Columns(values: perDay, average: true)),
          const SizedBox(height: 6),
          Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [for (final t in dayLabels) Text(t, style: const TextStyle(fontSize: 10.5, color: Brand.muted))]),
        ]),
      ),
      const SizedBox(height: 12),
      _section(
        'Status bo‘yicha',
        'Arizalar hozir qaysi bosqichda',
        Column(children: [
          const SizedBox(height: 4),
          SizedBox(
            width: 170,
            height: 170,
            child: CustomPaint(
              painter: _DonutPainter([for (final s in byStatus) (s.$2.toDouble(), s.$3)]),
              child: Center(
                child: Column(mainAxisSize: MainAxisSize.min, children: [
                  Text('$total', style: const TextStyle(fontSize: 34, fontWeight: FontWeight.w700, height: 1.1)),
                  const Text('jami', style: TextStyle(color: Brand.muted, fontSize: 12)),
                ]),
              ),
            ),
          ),
          const SizedBox(height: 14),
          for (var i = 0; i < byStatus.length; i++)
            Padding(
              padding: const EdgeInsets.symmetric(vertical: 6),
              child: Row(children: [
                Container(width: 11, height: 11, decoration: BoxDecoration(color: byStatus[i].$3, borderRadius: BorderRadius.circular(3))),
                const SizedBox(width: 10),
                Expanded(child: Text(byStatus[i].$1, style: const TextStyle(fontSize: 14))),
                Text('${byStatus[i].$2}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                SizedBox(width: 44, child: Text('${pcts[i]}%', textAlign: TextAlign.right, style: const TextStyle(color: Brand.muted, fontSize: 13))),
              ]),
            ),
        ]),
      ),
      const SizedBox(height: 12),
      _section(
        'Qaysi soatda ariza ko‘p keladi',
        'Soatlar kesimida kelgan arizalar',
        Column(children: [
          SizedBox(height: 120, child: _Columns(values: perHour)),
          const SizedBox(height: 6),
          const Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
            Text('00:00', style: TextStyle(fontSize: 10.5, color: Brand.muted)),
            Text('06:00', style: TextStyle(fontSize: 10.5, color: Brand.muted)),
            Text('12:00', style: TextStyle(fontSize: 10.5, color: Brand.muted)),
            Text('18:00', style: TextStyle(fontSize: 10.5, color: Brand.muted)),
            Text('21:00', style: TextStyle(fontSize: 10.5, color: Brand.muted)),
          ]),
        ]),
      ),
      const SizedBox(height: 12),
      _barsCard('Tarif bo‘yicha', 'Mijoz qaysi tarifni tanlagan', group((l) => tariffs[l.tariff] ?? 'Tanlanmagan')),
      const SizedBox(height: 12),
      _barsCard('Manba bo‘yicha', null, group((l) => l.source.isEmpty ? 'Noma‘lum' : l.source)),
      const SizedBox(height: 12),
      _barsCard('Kampaniya bo‘yicha', null, group((l) => l.campaign.isEmpty ? 'Noma‘lum' : l.campaign)),
      const SizedBox(height: 12),
      _barsCard('Til bo‘yicha', null, group((l) => l.lang.isEmpty ? '—' : l.lang.toUpperCase())),
    ]);
  }

  List<int> _ticks(int n, int count) {
    if (n <= 1) return [0];
    final k = math.min(count, n);
    return [for (var i = 0; i < k; i++) ((n - 1) * i / (k - 1)).round()];
  }

  Widget _periods() {
    const opts = <(String, int?)>[('7 kun', 7), ('30 kun', 30), ('90 kun', 90), ('Hammasi', null)];
    return Container(
      padding: const EdgeInsets.all(4),
      decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Brand.line)),
      child: Row(children: [
        for (final o in opts)
          Expanded(
            child: GestureDetector(
              behavior: HitTestBehavior.opaque,
              onTap: () => setState(() => _days = o.$2),
              child: Container(
                padding: const EdgeInsets.symmetric(vertical: 9),
                alignment: Alignment.center,
                decoration: BoxDecoration(color: _days == o.$2 ? Brand.purple : Colors.transparent, borderRadius: BorderRadius.circular(10)),
                child: Text(o.$1, style: TextStyle(fontSize: 13.5, fontWeight: _days == o.$2 ? FontWeight.w700 : FontWeight.w400, color: _days == o.$2 ? Colors.white : Brand.muted)),
              ),
            ),
          ),
      ]),
    );
  }

  Widget _kpiCard(String label, String value, String note, Color color, {bool wide = false}) => Container(
        width: wide ? double.infinity : null,
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Brand.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(label, style: const TextStyle(color: Brand.muted, fontSize: 13)),
          Text(value, style: TextStyle(fontSize: 30, fontWeight: FontWeight.w700, color: color, height: 1.2)),
          Text(note, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(color: Brand.muted, fontSize: 12)),
        ]),
      );

  Widget _section(String title, String? sub, Widget child) => Container(
        width: double.infinity,
        padding: const EdgeInsets.fromLTRB(18, 16, 18, 16),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Brand.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(title, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700)),
          if (sub != null) Padding(padding: const EdgeInsets.only(top: 2), child: Text(sub, style: const TextStyle(fontSize: 12.5, color: Brand.muted))),
          const SizedBox(height: 14),
          child,
        ]),
      );

  Widget _barsCard(String title, String? sub, List<(String, int)> rows) {
    final maxV = rows.fold<int>(1, (a, r) => r.$2 > a ? r.$2 : a);
    return _section(
      title,
      sub,
      rows.isEmpty
          ? const Text('Ma‘lumot yo‘q', style: TextStyle(color: Brand.muted))
          : Column(children: [
              for (final r in rows)
                Padding(
                  padding: const EdgeInsets.only(bottom: 12),
                  child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                    Row(children: [
                      Expanded(child: Text(r.$1, style: const TextStyle(fontSize: 14))),
                      Text('${r.$2}', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                    ]),
                    const SizedBox(height: 5),
                    ClipRRect(
                      borderRadius: BorderRadius.circular(4),
                      child: LinearProgressIndicator(value: r.$2 / maxV, minHeight: 7, backgroundColor: const Color(0xFFEEEAF7), color: Brand.purple),
                    ),
                  ]),
                ),
            ]),
    );
  }
}

/// Ustunli diagramma (ixtiyoriy: o'rtacha chizig'i).
class _Columns extends StatelessWidget {
  final List<int> values;
  final bool average;
  const _Columns({required this.values, this.average = false});

  @override
  Widget build(BuildContext context) => CustomPaint(painter: _ColumnsPainter(values, average), size: Size.infinite);
}

class _ColumnsPainter extends CustomPainter {
  final List<int> values;
  final bool average;
  _ColumnsPainter(this.values, this.average);

  @override
  void paint(Canvas canvas, Size size) {
    if (values.isEmpty) return;
    final maxV = math.max(1, values.reduce(math.max));
    final top = math.max(2, ((maxV + 1) ~/ 2) * 2); // yuqori chegara juft songa
    final chartH = size.height - 14;
    final grid = Paint()
      ..color = Brand.line
      ..strokeWidth = 1;
    for (final f in [0.0, 0.5, 1.0]) {
      final y = chartH - chartH * f;
      canvas.drawLine(Offset(0, y), Offset(size.width, y), grid);
    }
    final n = values.length;
    final gap = n > 40 ? 1.0 : (n > 20 ? 2.0 : 4.0);
    final w = (size.width - gap * (n - 1)) / n;
    final paint = Paint()..color = Brand.purple;
    for (var i = 0; i < n; i++) {
      final h = chartH * values[i] / top;
      final x = i * (w + gap);
      final r = Rect.fromLTWH(x, chartH - math.max(h, values[i] == 0 ? 1.5 : 2), w, math.max(h, values[i] == 0 ? 1.5 : 2));
      paint.color = values[i] == 0 ? const Color(0xFFEEEAF7) : Brand.purple;
      canvas.drawRRect(RRect.fromRectAndCorners(r, topLeft: const Radius.circular(3), topRight: const Radius.circular(3)), paint);
      if (n <= 14 && values[i] > 0) {
        final tp = TextPainter(text: TextSpan(text: '${values[i]}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: Brand.text)), textDirection: TextDirection.ltr)..layout();
        tp.paint(canvas, Offset(x + w / 2 - tp.width / 2, r.top - 13));
      }
    }
    if (average) {
      final avg = values.reduce((a, b) => a + b) / n;
      final y = chartH - chartH * avg / top;
      final dash = Paint()
        ..color = const Color(0xFFB9B3CF)
        ..strokeWidth = 1;
      for (double x = 0; x < size.width; x += 8) {
        canvas.drawLine(Offset(x, y), Offset(math.min(x + 4, size.width), y), dash);
      }
      final tp = TextPainter(text: TextSpan(text: 'o‘rtacha ${avg.toStringAsFixed(1)}', style: const TextStyle(fontSize: 10.5, color: Brand.muted)), textDirection: TextDirection.ltr)..layout();
      tp.paint(canvas, Offset(4, y - 14));
    }
  }

  @override
  bool shouldRepaint(covariant _ColumnsPainter old) => old.values != values || old.average != average;
}

class _DonutPainter extends CustomPainter {
  final List<(double, Color)> parts;
  _DonutPainter(this.parts);

  @override
  void paint(Canvas canvas, Size size) {
    final total = parts.fold<double>(0, (a, p) => a + p.$1);
    final stroke = size.width * 0.17;
    final rect = Rect.fromLTWH(stroke / 2, stroke / 2, size.width - stroke, size.height - stroke);
    final base = Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = stroke
      ..color = const Color(0xFFEEEAF7);
    if (total == 0) {
      canvas.drawArc(rect, 0, math.pi * 2, false, base);
      return;
    }
    var start = -math.pi / 2;
    for (final p in parts) {
      if (p.$1 <= 0) continue;
      final sweep = p.$1 / total * math.pi * 2;
      final paint = Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = stroke
        ..color = p.$2;
      // oq ingichka oraliq: segmentlar ajralib tursin
      canvas.drawArc(rect, start, math.max(0.0, sweep - (parts.where((x) => x.$1 > 0).length > 1 ? 0.03 : 0)), false, paint);
      start += sweep;
    }
  }

  @override
  bool shouldRepaint(covariant _DonutPainter old) => true;
}
