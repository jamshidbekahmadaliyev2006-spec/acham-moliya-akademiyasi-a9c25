import 'package:flutter/material.dart';

import '../core.dart';
import '../store.dart';
import '../widgets.dart';
import '../recorder.dart';
import 'add_lead_sheet.dart';
import 'contacts_page.dart';
import 'leads_page.dart';
import 'stats_page.dart';
import 'status_sheet.dart';

class HomePage extends StatefulWidget {
  final String user;
  final Store store;
  final VoidCallback onLogout;
  const HomePage({super.key, required this.user, required this.store, required this.onLogout});

  @override
  State<HomePage> createState() => _HomePageState();
}

class _HomePageState extends State<HomePage> {
  int _tab = 0;
  bool _rec = true;

  @override
  void initState() {
    super.initState();
    Recorder.enabled().then((v) {
      if (mounted) setState(() => _rec = v);
    });
  }

  /// Qo'ng'iroqcha: 24 soat ichidagi eslatmalar + yangi (hali qo'ng'iroq qilinmagan) arizalar.
  List<Lead> _alerts(List<Lead> all) {
    final now = DateTime.now();
    return all.where((l) {
      if (finalStatuses.contains(l.status)) return false;
      final rs = reminderState(l, now);
      if (rs != null && rs.diff < const Duration(hours: 24) && rs.diff > const Duration(hours: -24)) return true;
      return l.status == 'new';
    }).toList()
      ..sort((a, b) => (a.nextContactAt ?? a.createdAt).compareTo(b.nextContactAt ?? b.createdAt));
  }

  void _openBell(List<Lead> items) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      showDragHandle: true,
      backgroundColor: Colors.white,
      builder: (_) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.6,
        maxChildSize: 0.95,
        builder: (ctx, controller) {
          if (items.isEmpty) return emptyState(Icons.check_circle_outline, 'Hammasi joyida');
          return ListView.separated(
            controller: controller,
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
            itemCount: items.length,
            separatorBuilder: (_, __) => const Divider(height: 1),
            itemBuilder: (_, i) {
              final l = items[i];
              final rs = reminderState(l);
              final isNew = rs == null || l.nextContactAt == null;
              final color = rs == null ? statusOf('new').color : reminderColor(rs.kind);
              return ListTile(
                contentPadding: EdgeInsets.zero,
                leading: CircleAvatar(
                  backgroundColor: color.withAlpha(30),
                  child: Icon(isNew ? Icons.person_add_alt_1 : Icons.call, color: color),
                ),
                title: Text(l.name, style: const TextStyle(fontWeight: FontWeight.w800)),
                subtitle: Text(isNew ? 'Yangi ariza · ${l.phoneView}' : '${l.phoneView}\n${formatWhen(l.nextContactAt!)} · ${reminderText(l)}'),
                isThreeLine: !isNew,
                trailing: const Icon(Icons.chevron_right),
                onTap: () {
                  Navigator.pop(ctx);
                  showStatusSheet(context, widget.store, l);
                },
              );
            },
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return ListenableBuilder(
      listenable: widget.store,
      builder: (context, _) {
        final alerts = widget.store.leads == null ? <Lead>[] : _alerts(widget.store.leads!);
        final hot = alerts.where((l) {
          final k = reminderState(l)?.kind;
          return l.status == 'new' || k == ReminderKind.overdue || k == ReminderKind.soon;
        }).length;
        final pages = [
          LeadsPage(store: widget.store),
          ContactsPage(store: widget.store),
          StatsPage(store: widget.store),
        ];
        return Scaffold(
          backgroundColor: Brand.bg,
          appBar: AppBar(
            backgroundColor: Brand.navy,
            foregroundColor: Colors.white,
            titleSpacing: 14,
            title: const Row(children: [
              Logo(size: 34),
              SizedBox(width: 10),
              Text('Aqcham CRM', style: TextStyle(fontWeight: FontWeight.w800)),
            ]),
            actions: [
              IconButton(
                tooltip: 'Eslatmalar',
                onPressed: () => _openBell(alerts),
                icon: Badge(isLabelVisible: hot > 0, label: Text('$hot'), child: const Icon(Icons.notifications_none)),
              ),
              PopupMenuButton<String>(
                onSelected: (v) {
                  if (v == 'logout') widget.onLogout();
                  if (v == 'rec') {
                    final next = !_rec;
                    setState(() => _rec = next);
                    Recorder.setEnabled(next);
                    if (next) Recorder.askPermission();
                  }
                },
                itemBuilder: (_) => [
                  PopupMenuItem(enabled: false, child: Text(widget.user)),
                  PopupMenuItem(value: 'rec', child: Text(_rec ? 'Qo‘ng‘iroq yozuvlari: yoqilgan' : 'Qo‘ng‘iroq yozuvlari: o‘chirilgan')),
                  const PopupMenuItem(value: 'logout', child: Text('Chiqish')),
                ],
              ),
            ],
          ),
          body: IndexedStack(index: _tab, children: pages),
          floatingActionButton: _tab == 0
              ? FloatingActionButton.extended(
                  backgroundColor: Brand.purple,
                  foregroundColor: Colors.white,
                  onPressed: () => showAddLeadSheet(context, widget.store),
                  icon: const Icon(Icons.add),
                  label: const Text('Lid qo‘shish'),
                )
              : null,
          bottomNavigationBar: NavigationBar(
            selectedIndex: _tab,
            onDestinationSelected: (i) => setState(() => _tab = i),
            destinations: const [
              NavigationDestination(icon: Icon(Icons.people_outline), selectedIcon: Icon(Icons.people_outline, color: Brand.purple), label: 'Leadlar'),
              NavigationDestination(icon: Icon(Icons.phone_outlined), selectedIcon: Icon(Icons.phone_outlined, color: Brand.purple), label: 'Aloqa'),
              NavigationDestination(icon: Icon(Icons.bar_chart_rounded), selectedIcon: Icon(Icons.bar_chart_rounded, color: Brand.purple), label: 'Statistika'),
            ],
          ),
        );
      },
    );
  }
}
