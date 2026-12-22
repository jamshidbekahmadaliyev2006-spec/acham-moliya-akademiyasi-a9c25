import 'dart:math' as math;

import 'package:flutter/material.dart';

import '../api.dart';
import '../core.dart';
import '../store.dart';
import '../widgets.dart';

/// Statistika — veb-CRM dagi bilan bir xil bo'limlar.
class StatsPage extends StatefulWidget {
  final Store store;
  const StatsPage({super.key, required this.store});

  @override
  State<StatsPage> createState() => _StatsPageState();
}

const _periodOpts = <(String, String)>[
  ('today', 'Bugun'),
  ('7', '7 kun'),
  ('30', '30 kun'),
  ('90', '90 kun'),
  ('all', 'Hammasi'),
  ('custom', 'Sana'),
];

const _warn = Color(0xFFB45309);
const _good = Color(0xFF15803D);

class _StatsPageState extends State<StatsPage> {
  String _key = '30';
  DateTime? _cFrom, _cTo;
  Map<String, double> _spend = {};
  DateTime _spendDay = DateTime.now();
  final _usd = TextEditingController();
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _loadSpend();
  }

  @override
  void dispose() {
    _usd.dispose();
    super.dispose();
  }

  Future<void> _loadSpend() async {
    try {
      final m = await Api.spend();
      if (mounted) setState(() => _spend = m);
    } catch (_) {}
  }

  Future<void> _saveSpend() async {
    final txt = _usd.text.trim().replaceAll(',', '.');
    final v = txt.isEmpty ? null : double.tryParse(txt);
    if (txt.isNotEmpty && v == null) return;
    setState(() => _saving = true);
    try {
      final m = await Api.saveSpend(dayKey(_spendDay), v);
      if (!mounted) return;
      setState(() => _spend = m);
      _usd.clear();
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(v == null ? 'Xarajat o‘chirildi' : 'Xarajat saqlandi')));
    } on ApiException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message)));
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  Future<void> _pickRange() async {
    final now = DateTime.now();
    final r = await showDateRangePicker(
      context: context,
      firstDate: DateTime(2024),
      lastDate: now,
      initialDateRange: DateTimeRange(start: _cFrom ?? DateTime(now.year, now.month, now.day - 6), end: _cTo ?? now),
    );
    if (r != null && mounted) {
      setState(() {
        _key = 'custom';
        _cFrom = r.start;
        _cTo = r.end;
      });
    }
  }

  /// (boshlanish, tugash (kiritilmaydi), kunlar soni)
  (DateTime?, DateTime?, int?) _range(DateTime now) {
    final today = DateTime(now.year, now.month, now.day);
    if (_key == 'custom' && _cFrom != null) {
      final a = DateTime(_cFrom!.year, _cFrom!.month, _cFrom!.day);
      final b = DateTime((_cTo ?? _cFrom!).year, (_cTo ?? _cFrom!).month, (_cTo ?? _cFrom!).day + 1);
      return (a, b, (b.difference(a).inHours / 24).round());
    }
    final days = switch (_key) { 'today' => 1, '7' => 7, '90' => 90, 'all' => null, _ => 30 };
    return (days == null ? null : DateTime(today.year, today.month, today.day - (days - 1)), null, days);
  }

  String _periodLabel() {
    if (_key == 'custom' && _cFrom != null) {
      final a = '${two(_cFrom!.day)}.${two(_cFrom!.month)}';
      final e = _cTo ?? _cFrom!;
      return sameDay(_cFrom!, e) ? a : '$a — ${two(e.day)}.${two(e.month)}';
    }
    return _periodOpts.firstWhere((o) => o.$1 == _key).$2;
  }

  bool _reached(Lead l, List<String> set) => set.contains(l.status) || l.history.any((h) => set.contains(h.to));

  @override
  Widget build(BuildContext context) {
    final all = widget.store.leads;
    if (all == null) return const Center(child: CircularProgressIndicator());
    final now = DateTime.now();
    final (from, to, days) = _range(now);
    final items = all.where((l) => (from == null || !l.createdAt.isBefore(from)) && (to == null || l.createdAt.isBefore(to))).toList();
    final total = items.length;
    final today = items.where((l) => sameDay(l.createdAt, now)).length;
    final soldList = items.where((l) => l.status == 'sold').toList();
    final pendingList = items.where((l) => l.status == 'payment').toList();
    final sold = soldList.length;
    final conversion = total == 0 ? 0.0 : (sold / total * 1000).round() / 10;
    final revenue = soldList.fold<int>(0, (a, l) => a + (l.amount ?? 0));
    final expected = pendingList.fold<int>(0, (a, l) => a + (l.amount ?? 0));
    final fresh = items.where((l) => l.status == 'new').length;
    final noAnswer = items.where((l) => l.status == 'no_answer').length;

    final reacts = [for (final l in items) contactInfo(l, now).reaction].whereType<Duration>().toList();
    final avgReact = reacts.isEmpty ? null : Duration(milliseconds: (reacts.fold<int>(0, (a, d) => a + d.inMilliseconds) / reacts.length).round());

    // Reklama xarajati (davr ichidagi kunlar)
    final fromKey = from == null ? '' : dayKey(from);
    final toKey = to == null ? dayKey(now) : dayKey(DateTime(to.year, to.month, to.day - 1));
    var spendTotal = 0.0;
    _spend.forEach((k, v) {
      if (k.compareTo(fromKey) >= 0 && k.compareTo(toKey) <= 0) spendTotal += v;
    });
    final cpl = spendTotal > 0 && total > 0 ? spendTotal / total : null;
    final cac = spendTotal > 0 && sold > 0 ? spendTotal / sold : null;

    // Oldingi davr bilan taqqoslash
    String prevNote = 'tanlangan davr';
    Color prevColor = Brand.muted;
    if (days != null && from != null) {
      final prevFrom = DateTime(from.year, from.month, from.day - days);
      final prev = all.where((l) => !l.createdAt.isBefore(prevFrom) && l.createdAt.isBefore(from)).length;
      prevNote = 'oldingi davr: $prev ta';
      if (prev > 0) {
        final pct = ((total - prev) / prev * 100).round();
        prevNote = '${pct >= 0 ? '↑ +' : '↓ '}$pct% · $prevNote';
        prevColor = pct >= 0 ? _good : const Color(0xFFDC2626);
      }
    }

    // Kunlik ustunlar
    final start = from ?? (items.isEmpty ? now : items.map((l) => l.createdAt).reduce((a, b) => a.isBefore(b) ? a : b));
    final first = DateTime(start.year, start.month, start.day);
    final last = to == null ? DateTime(now.year, now.month, now.day) : DateTime(to.year, to.month, to.day - 1);
    final dayList = <DateTime>[];
    for (var d = first; !d.isAfter(last); d = DateTime(d.year, d.month, d.day + 1)) {
      dayList.add(d);
    }
    final perDay = [for (final d in dayList) items.where((l) => sameDay(l.createdAt, d)).length];
    final dayLabels = _ticks(dayList.length, 5).map((i) => '${two(dayList[i].day)}.${two(dayList[i].month)}').toList();

    final perHour = List<int>.filled(24, 0);
    for (final l in items) {
      perHour[l.createdAt.hour]++;
    }
    final hMax = perHour.reduce(math.max);
    final tops = [for (var h = 0; h < 24; h++) if (perHour[h] == hMax && hMax > 0) h];
    final hourSub = tops.length == 1 ? 'Eng faol vaqt: ${two(tops.first)}:00 ($hMax ta). Qo‘ng‘iroqni shu vaqtga rejalang.' : 'Soatlar kesimida kelgan arizalar';

    final byStatus = [for (final s in statuses) (s.label, items.where((l) => l.status == s.key).length, s.color)];
    final pcts = percents([for (final s in byStatus) s.$2]);

    List<(String, int)> group(Iterable<Lead> src, String Function(Lead) key) {
      final m = <String, int>{};
      for (final l in src) {
        final k = key(l);
        m[k] = (m[k] ?? 0) + 1;
      }
      final e = m.entries.toList()..sort((a, b) => b.value != a.value ? b.value.compareTo(a.value) : a.key.compareTo(b.key));
      return [for (final x in e) (x.key, x.value)];
    }

    // Voronka
    final stages = <(String, int)>[
      ('Lid', total),
      ('Bog‘lanildi', items.where((l) => _reached(l, talkedStatuses)).length),
      ('Muzokara', items.where((l) => _reached(l, const ['negotiation', 'agreed', 'payment', 'sold'])).length),
      ('To‘lov kutilmoqda', items.where((l) => _reached(l, const ['payment', 'sold'])).length),
      ('Sotildi', items.where((l) => _reached(l, const ['sold'])).length),
    ];

    // Kreativ bo'yicha
    final creatives = <String, List<int>>{}; // key -> [lid, sotuv, summa]
    for (final l in items) {
      final r = creatives.putIfAbsent(l.creative, () => [0, 0, 0]);
      r[0]++;
      if (l.status == 'sold') {
        r[1]++;
        r[2] += l.amount ?? 0;
      }
    }
    final creativeRows = creatives.entries.toList()
      ..sort((a, b) {
        final c = b.value[2].compareTo(a.value[2]);
        if (c != 0) return c;
        final d = b.value[1].compareTo(a.value[1]);
        return d != 0 ? d : b.value[0].compareTo(a.value[0]);
      });
    final hasCreatives = creatives.keys.any((k) => k.isNotEmpty);

    // Tarif bo'yicha sotuv
    final tariffSales = <String, List<int>>{}; // tarif -> [soni, summa]
    for (final l in soldList) {
      final r = tariffSales.putIfAbsent(l.tariff, () => [0, 0]);
      r[0]++;
      r[1] += l.amount ?? 0;
    }
    final tariffSaleRows = tariffSales.entries.toList()..sort((a, b) => b.value[1].compareTo(a.value[1]));

    final bySize = group(items.where((l) => l.companySize.isNotEmpty), (l) => sizeLabels[l.companySize] ?? l.companySize);
    final byWho = group(items.where((l) => l.who.isNotEmpty), (l) => whoLabels[l.who] ?? l.who);
    final byReject = group(items.where((l) => l.status == 'rejected'), (l) => l.rejectReason.isEmpty ? 'Sabab ko‘rsatilmagan' : l.rejectReason);
    final byOperator = group(items.where((l) => l.owner.isNotEmpty), (l) => l.owner);

    return ListView(padding: const EdgeInsets.fromLTRB(14, 14, 14, 24), children: [
      const Text('Statistika', style: TextStyle(fontSize: 22, fontWeight: FontWeight.w700)),
      const SizedBox(height: 12),
      _periods(),
      const SizedBox(height: 12),
      if (total == 0) ...[
        _section('Bu davrda arizalar yo‘q', null, const SizedBox.shrink()),
        const SizedBox(height: 12),
      ],
      _kpiCard('Jami leadlar', '$total', prevNote, Brand.text, wide: true, noteColor: prevColor),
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
          _kpiCard('Sotildi', '$sold', '$conversion% konversiya', _good),
          _kpiCard('Tushgan summa', formatMoney(revenue), 'so‘m, sotilganlardan', _good),
          _kpiCard('Kutilayotgan', formatMoney(expected), '${pendingList.length} ta to‘lov kutilmoqda', _warn),
          _kpiCard('Hali tegilmagan', '$fresh', 'status: Yangi', fresh > 5 ? _warn : statusOf('new').color),
          _kpiCard('Javob bermadi', '$noAnswer', 'qayta qo‘ng‘iroq kerak', statusOf('no_answer').color),
          _kpiCard('Javob vaqti', avgReact == null ? '—' : formatDuration(avgReact), 'o‘rtacha, lid kelgandan', avgReact != null && avgReact > const Duration(minutes: 15) ? _warn : _good),
          _kpiCard('Lid narxi', cpl == null ? '—' : formatUsd(cpl), spendTotal > 0 ? 'xarajat ${formatUsd(spendTotal)}' : 'xarajat kiritilmagan', Brand.text),
          _kpiCard('Mijoz narxi', cac == null ? '—' : formatUsd(cac), 'bitta sotuv uchun', Brand.text),
        ],
      ),
      const SizedBox(height: 12),
      if (total > 0) ...[
        _section(
          'Kunlik leadlar',
          '${_periodLabel()} ichida kuniga kelgan arizalar',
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
          'Voronka',
          'Har bosqichda nechta lid qolgan',
          Column(children: [
            for (var i = 0; i < stages.length; i++)
              _barRow(
                stages[i].$1,
                stages[i].$2,
                stages[0].$2 == 0 ? 1 : stages[0].$2,
                extra: i > 0 && stages[i - 1].$2 > 0 ? ' · ${(stages[i].$2 / stages[i - 1].$2 * 100).round()}% o‘tdi' : '',
              ),
          ]),
        ),
        const SizedBox(height: 12),
        _section(
          'Qaysi soatda ariza ko‘p keladi',
          hourSub,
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
        _section(
          'Kreativ bo‘yicha',
          'Qaysi video pul keltirdi',
          hasCreatives
              ? Column(children: [
                  _tblRow(const ['Kreativ', 'Lid', 'Sotuv', 'Summa'], head: true),
                  for (final c in creativeRows)
                    _tblRow([c.key.isEmpty ? 'Belgilanmagan' : c.key, '${c.value[0]}', '${c.value[1]}', c.value[2] > 0 ? formatMoney(c.value[2]) : '—']),
                ])
              : const Text('Kreativ hali kelmagan. Reklama havolasiga e’lon ID’si (?ad_id={{ad.id}}) qo‘shilsa, ariza qaysi e’londan kelgani shu yerda ko‘rinadi.', style: TextStyle(color: Brand.muted, fontSize: 13)),
        ),
        const SizedBox(height: 12),
        _section(
          'Tariflar bo‘yicha sotuv',
          'Sotilganlar soni va tushgan summa',
          tariffSaleRows.isEmpty
              ? const Text('Bu davrda sotuv yo‘q.', style: TextStyle(color: Brand.muted, fontSize: 13))
              : Column(children: [
                  _tblRow(const ['Tarif', 'Soni', 'Summa'], head: true),
                  for (final t in tariffSaleRows) _tblRow([tariffs[t.key] ?? 'Tarifsiz', '${t.value[0]}', t.value[1] > 0 ? '${formatSum(t.value[1])} so‘m' : '—']),
                ]),
        ),
        const SizedBox(height: 12),
        _barsCard('Tarif bo‘yicha qiziqish', 'Mijoz qaysi tarifni tanlagan', group(items, (l) => tariffs[l.tariff] ?? 'Tanlanmagan')),
        const SizedBox(height: 12),
        _barsCard('Manba bo‘yicha', null, group(items, (l) => l.source.isEmpty ? 'Noma‘lum' : l.source)),
        const SizedBox(height: 12),
        _barsCard('Kampaniya bo‘yicha', null, group(items, (l) => l.campaign.isEmpty ? 'Noma‘lum' : l.campaign)),
        const SizedBox(height: 12),
        _barsCard('Til bo‘yicha', null, group(items, (l) => l.lang.isEmpty ? '—' : l.lang.toUpperCase())),
        if (bySize.isNotEmpty) ...[const SizedBox(height: 12), _barsCard('Xodimlar soni bo‘yicha', null, bySize)],
        if (byWho.isNotEmpty) ...[const SizedBox(height: 12), _barsCard('Kim qatnashadi', null, byWho)],
        if (byReject.isNotEmpty) ...[const SizedBox(height: 12), _barsCard('Rad etish sabablari', null, byReject)],
        if (byOperator.isNotEmpty) ...[const SizedBox(height: 12), _barsCard('Operator bo‘yicha', 'Lid bilan birinchi gaplashgan', byOperator)],
        const SizedBox(height: 12),
      ],
      _spendCard(),
    ]);
  }

  List<int> _ticks(int n, int count) {
    if (n <= 1) return [0];
    final k = math.min(count, n);
    return [for (var i = 0; i < k; i++) ((n - 1) * i / (k - 1)).round()];
  }

  Widget _periods() => SingleChildScrollView(
        scrollDirection: Axis.horizontal,
        child: Container(
          padding: const EdgeInsets.all(4),
          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Brand.line)),
          child: Row(children: [
            for (final o in _periodOpts)
              GestureDetector(
                behavior: HitTestBehavior.opaque,
                onTap: () => o.$1 == 'custom' ? _pickRange() : setState(() => _key = o.$1),
                child: Container(
                  margin: const EdgeInsets.only(right: 2),
                  padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 14),
                  decoration: BoxDecoration(color: _key == o.$1 ? Brand.purple : Colors.transparent, borderRadius: BorderRadius.circular(10)),
                  child: Text(
                    o.$1 == 'custom' && _key == 'custom' ? _periodLabel() : o.$2,
                    style: TextStyle(fontSize: 13.5, fontWeight: _key == o.$1 ? FontWeight.w700 : FontWeight.w400, color: _key == o.$1 ? Colors.white : Brand.muted),
                  ),
                ),
              ),
          ]),
        ),
      );

  Widget _kpiCard(String label, String value, String note, Color color, {bool wide = false, Color noteColor = Brand.muted}) => Container(
        width: wide ? double.infinity : null,
        padding: const EdgeInsets.fromLTRB(16, 14, 16, 14),
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(20), border: Border.all(color: Brand.line)),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, mainAxisAlignment: MainAxisAlignment.center, children: [
          Text(label, style: const TextStyle(color: Brand.muted, fontSize: 13)),
          FittedBox(fit: BoxFit.scaleDown, alignment: Alignment.centerLeft, child: Text(value, style: TextStyle(fontSize: 30, fontWeight: FontWeight.w700, color: color, height: 1.2))),
          Text(note, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(color: noteColor, fontSize: 12)),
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

  Widget _barRow(String label, int value, int maxV, {String extra = ''}) => Padding(
        padding: const EdgeInsets.only(bottom: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(child: Text(label, style: const TextStyle(fontSize: 14))),
            Text('$value', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            if (extra.isNotEmpty) Text(extra, style: const TextStyle(fontSize: 12, color: Brand.muted)),
          ]),
          const SizedBox(height: 5),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(value: (value / math.max(1, maxV)).clamp(0.02, 1.0).toDouble(), minHeight: 7, backgroundColor: const Color(0xFFEEEAF7), color: Brand.purple),
          ),
        ]),
      );

  Widget _barsCard(String title, String? sub, List<(String, int)> rows) {
    final maxV = rows.fold<int>(1, (a, r) => r.$2 > a ? r.$2 : a);
    return _section(
      title,
      sub,
      rows.isEmpty ? const Text('Ma‘lumot yo‘q', style: TextStyle(color: Brand.muted)) : Column(children: [for (final r in rows) _barRow(r.$1, r.$2, maxV)]),
    );
  }

  Widget _tblRow(List<String> cells, {bool head = false}) => Container(
        padding: const EdgeInsets.symmetric(vertical: 8),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: Brand.line.withOpacity(head ? 1 : 0.6)))),
        child: Row(children: [
          for (var i = 0; i < cells.length; i++)
            Expanded(
              flex: i == 0 ? 3 : 2,
              child: Text(
                cells[i],
                textAlign: i == 0 ? TextAlign.left : TextAlign.right,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontSize: head ? 12 : 13.5, color: head ? Brand.muted : (i == 2 && !head ? _good : Brand.text), fontWeight: head || i == 2 ? FontWeight.w600 : FontWeight.w400),
              ),
            ),
        ]),
      );

  Widget _spendCard() {
    final recent = _spend.entries.toList()..sort((a, b) => b.key.compareTo(a.key));
    return _section(
      'Reklama xarajati',
      'Kunlik summani kiriting — lid va mijoz narxi o‘zi hisoblanadi.',
      Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          OutlinedButton.icon(
            onPressed: () async {
              final d = await showDatePicker(context: context, initialDate: _spendDay, firstDate: DateTime(2024), lastDate: DateTime.now());
              if (d != null && mounted) setState(() => _spendDay = d);
            },
            icon: const Icon(Icons.calendar_today_outlined, size: 16),
            label: Text('${two(_spendDay.day)}.${two(_spendDay.month)}.${_spendDay.year}'),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: TextField(
              controller: _usd,
              keyboardType: const TextInputType.numberWithOptions(decimal: true),
              decoration: const InputDecoration(labelText: 'Summa, \$', isDense: true, border: OutlineInputBorder()),
            ),
          ),
        ]),
        const SizedBox(height: 10),
        SizedBox(
          width: double.infinity,
          child: FilledButton(onPressed: _saving ? null : _saveSpend, child: Text(_saving ? 'Saqlanmoqda…' : 'Saqlash')),
        ),
        if (recent.isNotEmpty) ...[
          const SizedBox(height: 10),
          for (final e in recent.take(5))
            InkWell(
              onTap: () {
                final p = e.key.split('-');
                setState(() => _spendDay = DateTime(int.parse(p[0]), int.parse(p[1]), int.parse(p[2])));
                _usd.text = e.value == e.value.roundToDouble() ? e.value.toInt().toString() : e.value.toString();
              },
              child: Padding(
                padding: const EdgeInsets.symmetric(vertical: 6),
                child: Row(children: [
                  Expanded(child: Text(e.key.split('-').reversed.join('.'), style: const TextStyle(color: Brand.purple, fontSize: 14))),
                  Text(formatUsd(e.value), style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
                ]),
              ),
            ),
        ],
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
