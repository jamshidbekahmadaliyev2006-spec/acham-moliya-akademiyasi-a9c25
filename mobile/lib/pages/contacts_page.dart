import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core.dart';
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
    final talked = all.where((l) => infos[l.id]!.talkedAt != null).length;
    final overdue = all.where((l) => !finalStatuses.contains(l.status) && reminderState(l, now)?.kind == ReminderKind.overdue).length;

    // Avval kutayotganlar (eng ko'p kutganlari tepada), keyin gaplashilganlar.
    final waiting = all.where((l) => infos[l.id]!.talkedAt == null).toList()..sort((a, b) => a.createdAt.compareTo(b.createdAt));
    final done = all.where((l) => infos[l.id]!.talkedAt != null).toList()..sort((a, b) => infos[b.id]!.talkedAt!.compareTo(infos[a.id]!.talkedAt!));
    final rows = [...waiting, ...done];

    return RefreshIndicator(
      onRefresh: store.refresh,
      child: ListView(padding: const EdgeInsets.fromLTRB(14, 12, 14, 24), children: [
        Row(children: [
          Expanded(child: _kpi('Gaplashilgan', talked, const Color(0xFF16A34A))),
          const SizedBox(width: 8),
          Expanded(child: _kpi('Gaplashilmagan', all.length - talked, const Color(0xFFB45309))),
          const SizedBox(width: 8),
          Expanded(child: _kpi('Kechikkan', overdue, const Color(0xFFDC2626))),
        ]),
        const SizedBox(height: 12),
        if (rows.isEmpty) SizedBox(height: 300, child: emptyState(Icons.phone_in_talk_outlined, 'Hozircha ariza yo‘q')),
        for (final l in rows) Padding(padding: const EdgeInsets.only(bottom: 8), child: _row(context, l, infos[l.id]!, now)),
      ]),
    );
  }

  Widget _kpi(String label, int n, Color color) => CardBox(
        padding: const EdgeInsets.all(12),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text('$n', style: TextStyle(fontSize: 26, fontWeight: FontWeight.w800, color: color)),
          const SizedBox(height: 2),
          Text(label, style: const TextStyle(color: Brand.muted, fontSize: 11.5, fontWeight: FontWeight.w700)),
        ]),
      );

  Widget _row(BuildContext context, Lead l, ContactInfo info, DateTime now) {
    final rs = reminderState(l, now);
    return CardBox(
      accent: statusOf(l.status).color,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(children: [
          Initials(l.name, statusOf(l.status).color),
          const SizedBox(width: 10),
          Expanded(child: Text(l.name, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w800))),
          StatusChip(l.status),
        ]),
        const SizedBox(height: 8),
        // Kelgan → Gaplashildi
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: _point('Kelgan', formatDateTime(l.createdAt), Brand.text)),
          const Padding(padding: EdgeInsets.only(top: 14, left: 4, right: 4), child: Icon(Icons.arrow_forward, size: 18, color: Brand.muted)),
          Expanded(
            child: info.talkedAt != null
                ? _point('Gaplashildi', formatDateTime(info.talkedAt!), const Color(0xFF16A34A))
                : _point('Gaplashilmagan', '${formatDuration(info.waiting!)} kutmoqda', reactionColor(info.waiting)),
          ),
        ]),
        if (info.reaction != null)
          Padding(padding: const EdgeInsets.only(top: 8), child: Pill('${formatDuration(info.reaction!)} ichida javob berildi', color: reactionColor(info.reaction), icon: Icons.bolt)),
        if (rs != null && !finalStatuses.contains(l.status))
          Padding(padding: const EdgeInsets.only(top: 6), child: Pill('Keyingi aloqa: ${formatWhen(l.nextContactAt!, now)} · ${reminderText(l, now)}', color: reminderColor(rs.kind), icon: Icons.notifications_active)),
        const SizedBox(height: 8),
        Row(children: [
          IconButton.filledTonal(onPressed: () => launchUrl(Uri(scheme: 'tel', path: l.phone)), icon: const Icon(Icons.call, color: Color(0xFF16A34A))),
          const SizedBox(width: 8),
          Expanded(child: OutlinedButton(onPressed: () => showStatusSheet(context, store, l), child: const Text('Natija'))),
          IconButton(onPressed: () => showHistorySheet(context, l), icon: const Icon(Icons.history)),
        ]),
      ]),
    );
  }

  Widget _point(String label, String value, Color color) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(color: Brand.muted, fontSize: 11, fontWeight: FontWeight.w700)),
        const SizedBox(height: 2),
        Text(value, style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w700)),
      ]);
}
