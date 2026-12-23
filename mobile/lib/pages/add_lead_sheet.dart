import 'package:flutter/material.dart';

import '../api.dart';
import '../core.dart';
import '../store.dart';
import '../widgets.dart';

/// Qo'lda lid qo'shish: ijtimoiy tarmoq yozishmalari, telefon qo'ng'iroqlari va h.k.
Future<void> showAddLeadSheet(BuildContext context, Store store) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: Colors.white,
    builder: (_) => Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: _AddLeadForm(store: store),
    ),
  );
}

class _AddLeadForm extends StatefulWidget {
  final Store store;
  const _AddLeadForm({required this.store});

  @override
  State<_AddLeadForm> createState() => _AddLeadFormState();
}

class _AddLeadFormState extends State<_AddLeadForm> {
  final _name = TextEditingController();
  final _phone = TextEditingController();
  final _comment = TextEditingController();
  String _source = 'instagram';
  String _tariff = '';
  bool _busy = false;
  String _error = '';

  @override
  void dispose() {
    _name.dispose();
    _phone.dispose();
    _comment.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_name.text.trim().length < 2) return setState(() => _error = 'Ismni kiriting');
    if (_phone.text.replaceAll(RegExp(r'\D'), '').length < 9) return setState(() => _error = 'Telefon raqamni to‘liq kiriting');
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      final dup = await Api.createLead({
        'name': _name.text,
        'phone': _phone.text,
        'source': _source,
        if (_tariff.isNotEmpty) 'tariff': _tariff,
        'comment': _comment.text,
      });
      await widget.store.refresh();
      if (!mounted) return;
      Navigator.pop(context);
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(dup ? 'Bu raqam avval bor edi — qayta murojaat sifatida yozildi' : 'Lid qo‘shildi')));
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } catch (_) {
      if (mounted) setState(() => _error = 'Tarmoq xatosi. Qayta urinib ko‘ring');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  Widget _chips(Map<String, String> items, String value, void Function(String) onPick) {
    return Wrap(spacing: 8, runSpacing: 8, children: [
      for (final e in items.entries)
        ChoiceChip(label: Text(e.value), selected: value == e.key, onSelected: (_) => setState(() => onPick(e.key))),
    ]);
  }

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.fromLTRB(18, 0, 18, 20),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        const Text('Lid qo‘shish', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
        const SizedBox(height: 14),
        TextField(controller: _name, textCapitalization: TextCapitalization.words, decoration: const InputDecoration(labelText: 'Ism', border: OutlineInputBorder())),
        const SizedBox(height: 12),
        TextField(controller: _phone, keyboardType: TextInputType.phone, decoration: const InputDecoration(labelText: 'Telefon', hintText: '90 123 45 67', border: OutlineInputBorder())),
        const SizedBox(height: 14),
        const Text('Qayerdan keldi', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        _chips(manualSources, _source, (k) => _source = k),
        const SizedBox(height: 14),
        const Text('Tarif (ixtiyoriy)', style: TextStyle(fontWeight: FontWeight.w600)),
        const SizedBox(height: 8),
        _chips({'': 'Tanlanmagan', ...tariffs}, _tariff, (k) => _tariff = k),
        const SizedBox(height: 14),
        TextField(controller: _comment, maxLines: 3, maxLength: 500, decoration: const InputDecoration(labelText: 'Izoh (ixtiyoriy)', border: OutlineInputBorder())),
        if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(bottom: 8), child: Text(_error, style: const TextStyle(color: Color(0xFFB91C1C)))),
        SizedBox(
          width: double.infinity,
          child: FilledButton(
            style: FilledButton.styleFrom(backgroundColor: Brand.purple, padding: const EdgeInsets.symmetric(vertical: 14)),
            onPressed: _busy ? null : _save,
            child: Text(_busy ? 'Saqlanmoqda…' : 'Qo‘shish'),
          ),
        ),
      ]),
    );
  }
}
