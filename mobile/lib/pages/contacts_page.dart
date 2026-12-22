import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core.dart';
import '../recorder.dart';
import '../store.dart';
import '../widgets.dart';
import 'leads_page.dart';
import 'status_sheet.dart';

/// "Aloqa": ariza qachon kelgan → qachon gaplashilgan. Bir qarashda tushunarli.
class ContactsPage extends StatelessWidget {
  final Store store;
  const ContactsPage({super.key, required this.store});

  @override
  Widget build(BuildContext context) {
    final all = store.leads;
    if (all == null) return const Center(child: CircularProgressIndicator());
    final now = DateTime.now();
    final infos = {for (final l in all) l.id: contactInfo(l, now)};
    final waiting = all.where((l) => infos[l.id]!.talkedAt == null).toList()..sort((a, b) => a.createdAt.compareTo(b.createdAt));
    final done = all.where((l) => infos[l.id]!.talkedAt != null).toList()..sort((a, b) => infos[b.id]!.talkedAt!.compareTo(infos[a.id]!.talkedAt!));
    final overdue = all.where((l) => !finalStatuses.contains(l.status) && reminderState(l, now)?.kind == ReminderKind.overdue).length;

    return RefreshIndicator(
      onRefresh: store.refresh,
      child: ListView(padding: const EdgeInsets.fromLTRB(14, 12, 14, 24), children: [
        _kpis(done.length, waiting.length, overdue),
        if (all.isEmpty) SizedBox(height: 300, child: emptyState(Icons.phone_in_talk_outlined, 'Hozircha ariza yo‘q')),
        if (waiting.isNotEmpty) ...[
          _section('Kutmoqda'),
          GroupedList(children: [for (final l in waiting) _row(context, l, infos[l.id]!, now)]),
        ],
        if (done.isNotEmpty) ...[
          _section('Gaplashilgan'),
          GroupedList(children: [for (final l in done) _row(context, l, infos[l.id]!, now)]),
        ],
      ]),
    );
  }

  Widget _kpis(int talked, int waiting, int overdue) => Container(
        decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(14), border: Border.all(color: Brand.line)),
        child: IntrinsicHeight(
          child: Row(children: [
            Expanded(child: _kpi('Gaplashilgan', talked, const Color(0xFF15803D))),
            const VerticalDivider(width: 1, color: Brand.line),
            Expanded(child: _kpi('Kutmoqda', waiting, Brand.text)),
            const VerticalDivider(width: 1, color: Brand.line),
            Expanded(child: _kpi('Kechikkan', overdue, const Color(0xFFB91C1C))),
          ]),
        ),
      );

  Widget _kpi(String label, int n, Color color) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('$n', style: TextStyle(fontSize: 24, fontWeight: FontWeight.w700, color: color, height: 1.2)),
          Text(label, style: const TextStyle(color: Brand.muted, fontSize: 12)),
        ]),
      );

  Widget _section(String text) => Padding(
        padding: const EdgeInsets.fromLTRB(2, 18, 2, 8),
        child: Text(text, style: const TextStyle(color: Brand.muted, fontSize: 13, fontWeight: FontWeight.w500)),
      );

  Widget _row(BuildContext context, Lead l, ContactInfo info, DateTime now) {
    final created = '${two(l.createdAt.day)}.${two(l.createdAt.month)} ${hm(l.createdAt)}';
    final rs = reminderState(l, now);
    return InkWell(
      onTap: () => showStatusSheet(context, store, l),
      onLongPress: () => showHistorySheet(context, l),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 12, 6, 12),
        child: Row(children: [
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text(l.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 15.5, fontWeight: FontWeight.w700))),
                const SizedBox(width: 8),
                StatusChip(l.status),
              ]),
              const SizedBox(height: 6),
              Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Expanded(child: _point('Kelgan', created, Brand.text)),
                Expanded(
                  flex: 2,
                  child: info.talkedAt != null
                      ? _point('Gaplashilgan', '${hm(info.talkedAt!)} · ${formatDuration(info.reaction!)} ichida', const Color(0xFF15803D))
                      : _point('Gaplashilmagan', '${formatDuration(info.waiting!)} kutmoqda', reactionColor(info.waiting)),
                ),
              ]),
              if (rs != null && !finalStatuses.contains(l.status))
                Padding(padding: const EdgeInsets.only(top: 6), child: Pill('${formatWhen(l.nextContactAt!, now)} · ${reminderText(l, now)}', color: reminderColor(rs.kind), icon: Icons.notifications_none)),
            ]),
          ),
          IconButton(
            tooltip: 'Qo‘ng‘iroq',
            onPressed: () async {
              await Recorder.rememberCall(l);
              await launchUrl(Uri(scheme: 'tel', path: l.phone));
            },
            icon: const Icon(Icons.phone_outlined, color: Brand.purple),
          ),
        ]),
      ),
    );
  }

  Widget _point(String label, String value, Color color) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(color: Brand.muted, fontSize: 11.5)),
        Text(value, style: TextStyle(color: color, fontSize: 13, fontWeight: FontWeight.w500)),
      ]);
}
