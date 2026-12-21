import 'package:flutter/material.dart';

import '../core.dart';
import '../store.dart';
import '../widgets.dart';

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
    final untouched = items.where((l) => l.status == 'new').length;

    int? delta;
    if (from != null) {
      final prevFrom = DateTime(from.year, from.month, from.day - _days!);
      final prev = all.where((l) => !l.createdAt.isBefore(prevFrom) && l.createdAt.isBefore(from)).length;
      if (prev > 0) delta = ((total - prev) / prev * 100).round();
    }

    // Kunlik ustunlar (oxirgi 14 kungacha)
    final dayCount = _days == null ? 14 : (_days! < 14 ? _days! : 14);
    final days = [for (var i = dayCount - 1; i >= 0; i--) DateTime(now.year, now.month, now.day - i)];
    final perDay = [for (final d in days) all.where((l) => sameDay(l.createdAt, d)).length];
    final maxDay = perDay.fold<int>(1, (a, b) => b > a ? b : a);

    List<(String, int)> group(String Function(Lead) key, String Function(String) label) {
      final m = <String, int>{};
      for (final l in items) {
        final k = key(l);
        m[k] = (m[k] ?? 0) + 1;
      }
      final e = m.entries.toList()..sort((a, b) => b.value.compareTo(a.value));
      return [for (final x in e) (label(x.key), x.value)];
    }

    final byStatus = [for (final s in statuses) (s.label, items.where((l) => l.status == s.key).length, s.color)];

    return ListView(padding: const EdgeInsets.fromLTRB(14, 12, 14, 24), children: [
      SegmentedButton<int?>(
        showSelectedIcon: false,
        segments: const [
          ButtonSegment<int?>(value: 7, label: Text('7 kun')),
          ButtonSegment<int?>(value: 30, label: Text('30 kun')),
          ButtonSegment<int?>(value: 90, label: Text('90 kun')),
          ButtonSegment<int?>(value: null, label: Text('Hammasi')),
        ],
        selected: {_days},
        onSelectionChanged: (s) => setState(() => _days = s.first),
      ),
      const SizedBox(height: 12),
      Row(children: [
        Expanded(child: _kpi('Jami arizalar', '$total', delta == null ? null : '${delta >= 0 ? '+' : ''}$delta% oldingi davrga nisbatan')),
        const SizedBox(width: 8),
        Expanded(child: _kpi('Bugun', '$today', null)),
      ]),
      const SizedBox(height: 8),
      Row(children: [
        Expanded(child: _kpi('Kelishildi', '$agreed', '$conversion% konversiya')),
        const SizedBox(width: 8),
        Expanded(child: _kpi('Qo‘ng‘iroq kutmoqda', '$untouched', null)),
      ]),
      const SizedBox(height: 12),
      CardBox(
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('Kunlik arizalar (oxirgi $dayCount kun)', style: const TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 12),
          SizedBox(
            height: 130,
            child: Row(crossAxisAlignment: CrossAxisAlignment.end, children: [
              for (var i = 0; i < days.length; i++)
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.symmetric(horizontal: 2),
                    child: Column(mainAxisAlignment: MainAxisAlignment.end, children: [
                      Text(perDay[i] == 0 ? '' : '${perDay[i]}', style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w700)),
                      const SizedBox(height: 2),
                      Container(
                        height: perDay[i] == 0 ? 2 : 80 * perDay[i] / maxDay,
                        decoration: BoxDecoration(color: perDay[i] == 0 ? Brand.line : Brand.purple, borderRadius: const BorderRadius.vertical(top: Radius.circular(4))),
                      ),
                      const SizedBox(height: 4),
                      Text(two(days[i].day), style: const TextStyle(fontSize: 10, color: Brand.muted)),
                    ]),
                  ),
                ),
            ]),
          ),
        ]),
      ),
      const SizedBox(height: 12),
      _bars('Holat bo‘yicha', [for (final s in byStatus) (s.$1, s.$2)], total, colors: [for (final s in byStatus) s.$3]),
      const SizedBox(height: 12),
      _bars('Tarif bo‘yicha', group((l) => l.tariff.isEmpty ? '—' : l.tariff, (k) => tariffs[k] ?? 'Tanlanmagan'), total),
      const SizedBox(height: 12),
      _bars('Manba bo‘yicha', group((l) => l.source.isEmpty ? '—' : l.source, (k) => k == '—' ? 'Noma‘lum' : k), total),
    ]);
  }

  Widget _kpi(String label, String value, String? note) => CardBox(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(label, style: const TextStyle(color: Brand.muted, fontSize: 11.5, fontWeight: FontWeight.w700)),
          const SizedBox(height: 4),
          Text(value, style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
          if (note != null) Text(note, style: const TextStyle(color: Brand.muted, fontSize: 11, fontWeight: FontWeight.w600)),
        ]),
      );

  /// Gorizontal ustunlar: aniq soni va foizi (foizlar yig'indisi 100).
  Widget _bars(String title, List<(String, int)> rows, int total, {List<Color>? colors}) {
    final pcts = percents([for (final r in rows) r.$2]);
    final maxV = rows.fold<int>(1, (a, r) => r.$2 > a ? r.$2 : a);
    return CardBox(
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(title, style: const TextStyle(fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        if (total == 0) const Text('Ma‘lumot yo‘q', style: TextStyle(color: Brand.muted)),
        for (var i = 0; i < rows.length; i++)
          if (rows[i].$2 > 0 || colors != null)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Row(children: [
                  Expanded(child: Text(rows[i].$1, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 13))),
                  Text('${rows[i].$2} · ${pcts[i]}%', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 13)),
                ]),
                const SizedBox(height: 4),
                ClipRRect(
                  borderRadius: BorderRadius.circular(4),
                  child: LinearProgressIndicator(
                    value: rows[i].$2 / maxV,
                    minHeight: 8,
                    backgroundColor: Brand.lav,
                    color: colors?[i] ?? Brand.purple,
                  ),
                ),
              ]),
            ),
      ]),
    );
  }
}
