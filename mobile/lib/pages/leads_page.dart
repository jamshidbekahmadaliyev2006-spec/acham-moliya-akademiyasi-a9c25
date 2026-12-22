import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:url_launcher/url_launcher.dart';

import '../core.dart';
import '../recorder.dart';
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
  final _tabScroll = ScrollController();

  @override
  void dispose() {
    _tabScroll.dispose();
    super.dispose();
  }

  void _revealTab() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (!_tabScroll.hasClients) return;
      final keys = ['all', ...statuses.map((s) => s.key)];
      final i = keys.indexOf(_filter);
      final max = _tabScroll.position.maxScrollExtent;
      final target = keys.length <= 1 ? 0.0 : max * i / (keys.length - 1);
      _tabScroll.animateTo(target.clamp(0.0, max), duration: const Duration(milliseconds: 220), curve: Curves.easeOut);
    });
  }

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
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 0),
        child: TextField(
          onChanged: (v) => setState(() => _query = v),
          decoration: InputDecoration(
            hintText: 'Ism yoki telefon',
            hintStyle: const TextStyle(color: Brand.muted, fontSize: 14),
            prefixIcon: const Icon(Icons.search, color: Brand.muted),
            isDense: true,
            filled: true,
            fillColor: Colors.white,
            contentPadding: const EdgeInsets.symmetric(vertical: 12),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.line)),
            enabledBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.line)),
            focusedBorder: OutlineInputBorder(borderRadius: BorderRadius.circular(12), borderSide: const BorderSide(color: Brand.purple, width: 1.4)),
          ),
        ),
      ),
      // Tablar: ingichka chiziq, faol — qalin matn va pastki chiziq
      Container(
        height: 42,
        margin: const EdgeInsets.fromLTRB(14, 6, 14, 0),
        decoration: const BoxDecoration(border: Border(bottom: BorderSide(color: Brand.line))),
        child: ListView(controller: _tabScroll, scrollDirection: Axis.horizontal, children: [
          _tab('all', 'Hammasi', count('all')),
          for (final s in statuses) _tab(s.key, s.label, count(s.key)),
        ]),
      ),
      Expanded(
        child: GestureDetector(
          behavior: HitTestBehavior.translucent,
          onHorizontalDragEnd: (d) {
            final v = d.primaryVelocity ?? 0;
            if (v.abs() < 250) return;
            final keys = ['all', ...statuses.map((s) => s.key)];
            final i = keys.indexOf(_filter);
            final next = v < 0 ? i + 1 : i - 1; // chapga surilsa — keyingi bo'lim
            if (next < 0 || next >= keys.length) return;
            HapticFeedback.selectionClick();
            setState(() => _filter = keys[next]);
            _revealTab();
          },
          child: RefreshIndicator(
          onRefresh: store.refresh,
          child: items.isEmpty
              ? ListView(children: [SizedBox(height: 300, child: emptyState(Icons.inbox_outlined, 'Ariza topilmadi'))])
              : ListView(
                  padding: const EdgeInsets.fromLTRB(14, 12, 14, 24),
                  children: [GroupedList(children: [for (final l in items) LeadTile(store: store, lead: l)])],
                ),
          ),
        ),
      ),
    ]);
  }

  Widget _tab(String key, String label, int n) {
    final sel = _filter == key;
    return GestureDetector(
      behavior: HitTestBehavior.opaque,
      onTap: () {
        setState(() => _filter = key);
        _revealTab();
      },
      child: Container(
        margin: const EdgeInsets.only(right: 18),
        decoration: BoxDecoration(border: Border(bottom: BorderSide(color: sel ? Brand.purple : Colors.transparent, width: 2))),
        alignment: Alignment.center,
        child: Text('$label $n', style: TextStyle(fontSize: 13.5, fontWeight: sel ? FontWeight.w700 : FontWeight.w400, color: sel ? Brand.text : Brand.muted)),
      ),
    );
  }
}

/// Bitta lid: ism, status, telefon, (eslatma), oxirgi izoh, tugmalar. Vaqtlar — "Aloqa" bo'limida.
class LeadTile extends StatelessWidget {
  final Store store;
  final Lead lead;
  const LeadTile({super.key, required this.store, required this.lead});

  @override
  Widget build(BuildContext context) {
    final rs = reminderState(lead);
    final comments = lead.comments;
    final tariff = tariffs[lead.tariff];
    return Padding(
      padding: const EdgeInsets.fromLTRB(14, 14, 14, 12),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Expanded(child: Text(lead.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700))),
          const SizedBox(width: 8),
          Padding(padding: const EdgeInsets.only(top: 4), child: StatusChip(lead.status)),
        ]),
        const SizedBox(height: 2),
        Text(tariff == null ? lead.phoneView : '${lead.phoneView} · $tariff', style: const TextStyle(color: Brand.muted, fontSize: 13.5)),
        if (lead.companySize.isNotEmpty || lead.who.isNotEmpty || lead.amount != null || lead.rejectReason.isNotEmpty || lead.repeatCount > 0)
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Wrap(spacing: 6, runSpacing: 6, children: [
              if (lead.amount != null) _tag('${formatSum(lead.amount!)} so‘m', const Color(0xFF15803D)),
              if (lead.rejectReason.isNotEmpty) _tag(lead.rejectReason, const Color(0xFFDC2626)),
              if (lead.companySize.isNotEmpty) _tag(sizeLabels[lead.companySize] ?? lead.companySize, Brand.muted),
              if (lead.who.isNotEmpty) _tag(whoLabels[lead.who] ?? lead.who, Brand.muted),
              if (lead.repeatCount > 0) _tag('+${lead.repeatCount} qayta', Brand.purple),
            ]),
          ),
        if (rs != null && !finalStatuses.contains(lead.status))
          Padding(
            padding: const EdgeInsets.only(top: 8),
            child: Pill('${formatWhen(lead.nextContactAt!)} · ${reminderText(lead)}', color: reminderColor(rs.kind), icon: Icons.notifications_none),
          ),
        if (comments.isNotEmpty)
          InkWell(
            onTap: () => showHistorySheet(context, lead),
            child: Padding(
              padding: const EdgeInsets.only(top: 8),
              child: Text(comments.first.comment, maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 14)),
            ),
          ),
        const SizedBox(height: 12),
        Row(children: [
          Expanded(
            child: OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: Brand.text,
                side: const BorderSide(color: Brand.line),
                minimumSize: const Size.fromHeight(40),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: () async {
                await Recorder.rememberCall(lead);
                await launchUrl(Uri(scheme: 'tel', path: lead.phone));
              },
              icon: const Icon(Icons.phone_outlined, size: 18),
              label: const FittedBox(fit: BoxFit.scaleDown, child: Text('Qo‘ng‘iroq', maxLines: 1, softWrap: false, style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14))),
            ),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: FilledButton(
              style: FilledButton.styleFrom(
                backgroundColor: Brand.purple,
                minimumSize: const Size.fromHeight(40),
                shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
              ),
              onPressed: () => showStatusSheet(context, store, lead),
              child: const Text('Natija', style: TextStyle(fontWeight: FontWeight.w700, fontSize: 14)),
            ),
          ),
          const SizedBox(width: 8),
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(border: Border.all(color: Brand.line), borderRadius: BorderRadius.circular(10)),
            child: PopupMenuButton<String>(
              padding: EdgeInsets.zero,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
              icon: const Icon(Icons.more_horiz, color: Brand.muted),
              onSelected: (v) {
                if (v == 'history') showHistorySheet(context, lead);
                if (v == 'delete') _confirmDelete(context);
              },
              itemBuilder: (_) => [
                PopupMenuItem(value: 'history', child: Text(comments.isEmpty ? 'Tarix' : 'Izohlar va tarix (${comments.length})')),
                const PopupMenuItem(value: 'delete', child: Text('O‘chirish', style: TextStyle(color: Color(0xFFB91C1C)))),
              ],
            ),
          ),
        ]),
      ]),
    );
  }

  Widget _tag(String text, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(color: color.withAlpha(24), borderRadius: BorderRadius.circular(8)),
        child: Text(text, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w600)),
      );

  Future<void> _confirmDelete(BuildContext context) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Arizani o‘chirish?'),
        content: Text('${lead.name} · ${lead.phoneView}\nBu amalni qaytarib bo‘lmaydi.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(context, false), child: const Text('Bekor')),
          FilledButton(style: FilledButton.styleFrom(backgroundColor: const Color(0xFFB91C1C)), onPressed: () => Navigator.pop(context, true), child: const Text('O‘chirish')),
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
          separatorBuilder: (_, __) => const Divider(height: 22, color: Brand.line),
          itemBuilder: (_, i) {
            if (i == 0) return Text(lead.name, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w700));
            final h = entries[i - 1];
            final by = h.by == 'sayt' ? 'Sayt' : h.by;
            return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
              Row(children: [
                Expanded(child: Text('${formatDateTime(h.at)} · $by', style: const TextStyle(color: Brand.muted, fontSize: 12))),
                if (h.to.isNotEmpty) StatusChip(h.to),
              ]),
              if (h.comment.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 6), child: Text(h.comment, style: const TextStyle(fontSize: 14.5))),
              if (h.next != null) Padding(padding: const EdgeInsets.only(top: 6), child: Pill('Keyingi aloqa: ${formatWhen(h.next!)}', icon: Icons.notifications_none)),
            ]);
          },
        );
      },
    ),
  );
}
