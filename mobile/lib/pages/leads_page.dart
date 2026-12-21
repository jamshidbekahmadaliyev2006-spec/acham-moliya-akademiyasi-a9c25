import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core.dart';
import '../store.dart';
import '../widgets.dart';
import 'status_sheet.dart';

class LeadsPage extends StatefulWidget {
  final Store store;
  const LeadsPage({super.key, required this.store});

  @override
  State<LeadsPage> createState() => _LeadsPageState();
}

class _LeadsPageState extends State<LeadsPage> {
  String _filter = 'all';
  String _query = '';

  @override
  Widget build(BuildContext context) {
    final store = widget.store;
    final all = store.leads;
    if (all == null) {
      return store.error.isEmpty ? const Center(child: CircularProgressIndicator()) : emptyState(Icons.wifi_off, store.error);
    }
    final q = _query.trim().toLowerCase();
    final qDigits = q.replaceAll(RegExp(r'\D'), '');
    final items = all.where((l) {
      if (_filter != 'all' && l.status != _filter) return false;
      if (q.isEmpty) return true;
      return l.name.toLowerCase().contains(q) || (qDigits.isNotEmpty && l.phone.contains(qDigits));
    }).toList()
      ..sort((a, b) => b.createdAt.compareTo(a.createdAt));

    int count(String k) => k == 'all' ? all.length : all.where((l) => l.status == k).length;

    return Column(children: [
      Padding(
        padding: const EdgeInsets.fromLTRB(14, 10, 14, 6),
        child: TextField(
          onChanged: (v) => setState(() => _query = v),
          decoration: InputDecoration(
            hintText: 'Ism yoki telefon',
            prefixIcon: const Icon(Icons.search),
            isDense: true,
            filled: true,
            fillColor: Colors.white,
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Brand.line)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(14), borderSide: const BorderSide(color: Brand.line)),
          ),
        ),
      ),
      SizedBox(
        height: 44,
        child: ListView(scrollDirection: Axis.horizontal, padding: const EdgeInsets.symmetric(horizontal: 14), children: [
          _chip('all', 'Hammasi', count('all'), Brand.purple),
          for (final s in statuses) _chip(s.key, s.label, count(s.key), s.color),
        ]),
      ),
      Expanded(
        child: RefreshIndicator(
          onRefresh: store.refresh,
          child: items.isEmpty
              ? ListView(children: [SizedBox(height: 300, child: emptyState(Icons.inbox_outlined, 'Ariza topilmadi'))])
              : ListView.separated(
                  padding: const EdgeInsets.fromLTRB(14, 8, 14, 20),
                  itemCount: items.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 10),
                  itemBuilder: (_, i) => LeadCard(store: store, lead: items[i]),
                ),
        ),
      ),
    ]);
  }

  Widget _chip(String key, String label, int n, Color color) {
    final sel = _filter == key;
    return Padding(
      padding: const EdgeInsets.only(right: 8),
      child: ChoiceChip(
        label: Text('$label · $n'),
        selected: sel,
        selectedColor: color.withAlpha(36),
        labelStyle: TextStyle(color: sel ? color : Brand.text, fontWeight: FontWeight.w700, fontSize: 13),
        onSelected: (_) => setState(() => _filter = key),
      ),
    );
  }
}

class LeadCard extends StatelessWidget {
  final Store store;
  final Lead lead;
  const LeadCard({super.key, required this.store, required this.lead});

  @override
  Widget build(BuildContext context) {
    final info = contactInfo(lead);
    final rs = reminderState(lead);
    final comments = lead.comments;
    return CardBox(
      accent: statusOf(lead.status).color,
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Initials(lead.name, statusOf(lead.status).color),
          const SizedBox(width: 10),
          Expanded(
            child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Text(lead.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
              const SizedBox(height: 2),
              Text(lead.phoneView, style: const TextStyle(color: Brand.muted, fontWeight: FontWeight.w600)),
            ]),
          ),
          StatusChip(lead.status),
        ]),
        const SizedBox(height: 10),
        Wrap(spacing: 6, runSpacing: 6, children: [
          if (tariffs[lead.tariff] != null) Pill(tariffs[lead.tariff]!),
          if (lead.repeatCount > 0) Pill('${lead.repeatCount + 1} marta qoldirgan', color: const Color(0xFFB45309), icon: Icons.replay),
          if (info.noAnswer > 0) Pill('${info.noAnswer} marta javob bermadi', color: const Color(0xFFB45309), icon: Icons.phone_missed),
          if (rs != null && !finalStatuses.contains(lead.status))
            Pill('${formatWhen(lead.nextContactAt!)} · ${reminderText(lead)}', color: reminderColor(rs.kind), icon: Icons.notifications_active),
        ]),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(child: _time('Kelgan', formatDateTime(lead.createdAt), Brand.text)),
          Expanded(
            child: info.talkedAt != null
                ? _time('Gaplashilgan', '${formatDateTime(info.talkedAt!)}\n${formatDuration(info.reaction!)} ichida', reactionColor(info.reaction))
                : _time('Gaplashilmagan', '${formatDuration(info.waiting!)} kutmoqda', reactionColor(info.waiting)),
          ),
        ]),
        if (comments.isNotEmpty) ...[
          const SizedBox(height: 10),
          InkWell(
            borderRadius: BorderRadius.circular(10),
            onTap: () => showHistorySheet(context, lead),
            child: Container(
              width: double.infinity,
              padding: const EdgeInsets.all(10),
              decoration: BoxDecoration(color: Brand.lav, borderRadius: BorderRadius.circular(10)),
              child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
                Text(comments.first.comment, maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontWeight: FontWeight.w600)),
                const SizedBox(height: 4),
                Text('Izohlar (${comments.length}) · Hammasi ›', style: const TextStyle(color: Brand.purple, fontSize: 12, fontWeight: FontWeight.w800)),
              ]),
            ),
          ),
        ],
        const SizedBox(height: 12),
        Row(children: [
          IconButton.filledTonal(
            tooltip: 'Qo‘ng‘iroq',
            onPressed: () => launchUrl(Uri(scheme: 'tel', path: lead.phone)),
            icon: const Icon(Icons.call, color: Color(0xFF16A34A)),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: FilledButton.icon(
              style: FilledButton.styleFrom(backgroundColor: Brand.purple),
              onPressed: () => showStatusSheet(context, store, lead),
              icon: const Icon(Icons.edit_note),
              label: const Text('Natija'),
            ),
          ),
          IconButton(tooltip: 'Tarix', onPressed: () => showHistorySheet(context, lead), icon: const Icon(Icons.history)),
          IconButton(
            tooltip: 'O‘chirish',
            onPressed: () => _confirmDelete(context),
            icon: const Icon(Icons.delete_outline, color: Color(0xFFDC2626)),
          ),
        ]),
      ]),
    );
  }

  Widget _time(String label, String value, Color color) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Text(label, style: const TextStyle(color: Brand.muted, fontSize: 11, fontWeight: FontWeight.w700)),
        const SizedBox(height: 2),
        Text(value, style: TextStyle(color: color, fontSize: 12.5, fontWeight: FontWeight.w700)),
      ]);

  Future<void> _confirmDelete(BuildContext context) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Arizani o‘chirish?'),
        content: Text('${lead.name} · ${lead.phoneView}\nBu amalni qaytarib bo‘lmaydi.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Bekor')),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: const Color(0xFFDC2626)), onPressed: () => Navigator.pop(context, true), child: const Text('O‘chirish')),
        ],
      ),
    );
    if (ok != true || !context.mounted) return;
    try {
      await store.remove(lead.id);
    } catch (e) {
      if (context.mounted) toast(context, e.toString());
    }
  }
}

/// To'liq tarix: har bir qo'ng'iroq/izoh/eslatma alohida.
Future<void> showHistorySheet(BuildContext context, Lead lead) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: Colors.white,
    builder: (_) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.7,
      maxChildSize: 0.95,
      builder: (_, controller) {
        final entries = lead.history.reversed.toList();
        return ListView.separated(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(18, 0, 18, 24),
          itemCount: entries.length + 1,
          separatorBuilder: (_, __) => const Divider(height: 20),
          itemBuilder: (_, i) {
            if (i == 0) return Text('${lead.name} — tarix', style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w800));
            final h = entries[i - 1];
            final by = h.by == 'sayt' ? 'Sayt' : h.by;
            return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text('${formatDateTime(h.at)} · $by', style: const TextStyle(color: Brand.muted, fontSize: 12, fontWeight: FontWeight.w700))),
                if (h.to.isNotEmpty) StatusChip(h.to),
              ]),
              if (h.comment.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(h.comment, style: const TextStyle(fontWeight: FontWeight.w600))),
              if (h.next != null) Padding(padding: const EdgeInsets.only(top: 6), child: Pill('Keyingi aloqa: ${formatWhen(h.next!)}', icon: Icons.notifications_active)),
            ]);
          },
        );
      },
    ),
  );
}
