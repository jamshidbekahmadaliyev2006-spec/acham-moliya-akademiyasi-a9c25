import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

import '../core.dart';
import '../store.dart';
import '../widgets.dart';

/// "Qo'ng'iroq natijasi": izoh, status, keyingi aloqa, tarif — bitta oynada.
Future<void> showStatusSheet(BuildContext context, Store store, Lead lead) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    showDragHandle: true,
    backgroundColor: Colors.white,
    builder: (_) => Padding(
      padding: EdgeInsets.only(bottom: MediaQuery.of(context).viewInsets.bottom),
      child: _StatusForm(store: store, lead: lead),
    ),
  );
}

class _StatusForm extends StatefulWidget {
  final Store store;
  final Lead lead;
  const _StatusForm({required this.store, required this.lead});

  @override
  State<_StatusForm> createState() => _StatusFormState();
}

class _StatusFormState extends State<_StatusForm> {
  final _comment = TextEditingController();
  late final _amount = TextEditingController(text: widget.lead.amount?.toString() ?? '');
  late String _reject = widget.lead.rejectReason;
  late String _status = widget.lead.status;
  late String _tariff = widget.lead.tariff;
  DateTime? _next;
  bool _nextTouched = false;
  bool _busy = false;
  String _error = '';

  @override
  void initState() {
    super.initState();
    _next = widget.lead.nextContactAt;
    _comment.addListener(() {
      // Izohdan vaqtni o'zi topadi ("ertaga 20:00"), agar foydalanuvchi qo'lda tanlamagan bo'lsa.
      if (_nextTouched) return;
      final parsed = parseWhen(_comment.text);
      if (parsed != null && parsed != _next) setState(() => _next = parsed);
    });
  }

  @override
  void dispose() {
    _comment.dispose();
    _amount.dispose();
    super.dispose();
  }

  bool get _isFinal => finalStatuses.contains(_status);
  bool get _hasAmount => _status == 'payment' || _status == 'sold';

  void _setNext(DateTime? d) => setState(() {
        _next = d;
        _nextTouched = true;
      });

  Future<void> _pickNext() async {
    final now = DateTime.now();
    final date = await showDatePicker(context: context, initialDate: _next ?? now, firstDate: DateTime(now.year, now.month, now.day), lastDate: now.add(const Duration(days: 365)));
    if (date == null || !mounted) return;
    final time = await showTimePicker(context: context, initialTime: TimeOfDay.fromDateTime(_next ?? now.add(const Duration(hours: 1))));
    if (time == null) return;
    _setNext(DateTime(date.year, date.month, date.day, time.hour, time.minute));
  }

  Future<void> _save() async {
    final comment = _comment.text.trim();
    final body = <String, dynamic>{};
    if (_status != widget.lead.status) body['status'] = _status;
    if (comment.isNotEmpty) body['comment'] = comment;
    if (_tariff != widget.lead.tariff && _tariff.isNotEmpty) body['tariff'] = _tariff;
    if (_hasAmount) {
      final digits = _amount.text.replaceAll(RegExp(r'\D'), '');
      final value = digits.isEmpty ? null : int.tryParse(digits);
      if (value != widget.lead.amount) body['amount'] = value;
    }
    if (_status == 'rejected' && _reject != widget.lead.rejectReason) body['rejectReason'] = _reject;
    if (!_isFinal && _next != widget.lead.nextContactAt) body['nextContactAt'] = _next?.toUtc().toIso8601String();
    if (body.isEmpty) {
      Navigator.pop(context);
      return;
    }
    setState(() {
      _busy = true;
      _error = '';
    });
    try {
      await widget.store.update(widget.lead.id, body);
      if (mounted) Navigator.pop(context);
    } catch (e) {
      if (mounted) setState(() {
        _busy = false;
        _error = e.toString();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final quick = <(String, DateTime)>[
      ('+1 soat', now.add(const Duration(hours: 1))),
      ('Bugun 18:00', DateTime(now.year, now.month, now.day, 18)),
      ('Ertaga 10:00', DateTime(now.year, now.month, now.day + 1, 10)),
    ].where((q) => q.$2.isAfter(now)).toList();

    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(18, 0, 18, 18),
        child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(widget.lead.name, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
          Text(widget.lead.phoneView, style: const TextStyle(color: Brand.muted, fontWeight: FontWeight.w600)),
          const SizedBox(height: 14),
          TextField(
            controller: _comment,
            minLines: 2,
            maxLines: 4,
            maxLength: 1000,
            textCapitalization: TextCapitalization.sentences,
            decoration: const InputDecoration(labelText: 'Mijoz nima dedi?', border: OutlineInputBorder()),
          ),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final q in quickComments)
              ActionChip(
                label: Text(q, style: const TextStyle(fontSize: 12.5)),
                onPressed: () {
                  final t = _comment.text.trim();
                  _comment.text = t.isEmpty ? q : '$t. $q';
                  _comment.selection = TextSelection.collapsed(offset: _comment.text.length);
                  if (q == 'Ko‘tarmadi' || q == 'Telefon o‘chiq' || q == 'O‘zim qo‘ng‘iroq qilaman, dedi' || q == 'Band, keyin qo‘ng‘iroq qiling') setState(() => _status = 'no_answer');
                },
              ),
          ]),
          const SizedBox(height: 14),
          const Text('Natija', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, runSpacing: 8, children: [
            for (final s in statuses)
              ChoiceChip(
                label: Text(s.label),
                selected: _status == s.key,
                selectedColor: s.color.withAlpha(40),
                labelStyle: TextStyle(color: _status == s.key ? s.color : Brand.text, fontWeight: FontWeight.w700),
                onSelected: (_) => setState(() => _status = s.key),
              ),
          ]),
          if (_status == 'rejected') ...[
            const SizedBox(height: 16),
            const Text('Rad etish sababi', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Wrap(spacing: 8, runSpacing: 8, children: [
              for (final r in rejectReasons) ChoiceChip(label: Text(r), selected: _reject == r, onSelected: (_) => setState(() => _reject = _reject == r ? '' : r)),
            ]),
          ],
          if (_hasAmount) ...[
            const SizedBox(height: 16),
            TextField(
              controller: _amount,
              keyboardType: TextInputType.number,
              inputFormatters: [FilteringTextInputFormatter.digitsOnly, LengthLimitingTextInputFormatter(12)],
              decoration: const InputDecoration(labelText: 'Summa (so‘m)', border: OutlineInputBorder()),
            ),
          ],
          if (!_isFinal) ...[
            const SizedBox(height: 16),
            const Text('Keyingi aloqa', style: TextStyle(fontWeight: FontWeight.w800)),
            const SizedBox(height: 8),
            Wrap(spacing: 8, runSpacing: 8, children: [
              ChoiceChip(label: const Text('Yo‘q'), selected: _next == null, onSelected: (_) => _setNext(null)),
              for (final q in quick) ActionChip(label: Text(q.$1), onPressed: () => _setNext(q.$2)),
              ActionChip(avatar: const Icon(Icons.event, size: 16), label: const Text('Boshqa…'), onPressed: _pickNext),
            ]),
            if (_next != null)
              Padding(
                padding: const EdgeInsets.only(top: 10),
                child: Pill('${formatWhen(_next!)} · 10 daqiqa oldin eslatamiz', icon: Icons.notifications_active),
              ),
          ],
          const SizedBox(height: 16),
          const Text('Tarif', style: TextStyle(fontWeight: FontWeight.w800)),
          const SizedBox(height: 8),
          Wrap(spacing: 8, children: [
            for (final t in tariffs.entries) ChoiceChip(label: Text(t.value), selected: _tariff == t.key, onSelected: (_) => setState(() => _tariff = t.key)),
          ]),
          if (_error.isNotEmpty) Padding(padding: const EdgeInsets.only(top: 10), child: Text(_error, style: const TextStyle(color: Color(0xFFDC2626), fontWeight: FontWeight.w600))),
          const SizedBox(height: 18),
          SizedBox(
            width: double.infinity,
            child: FilledButton(
              style: FilledButton.styleFrom(backgroundColor: Brand.purple, padding: const EdgeInsets.symmetric(vertical: 14)),
              onPressed: _busy ? null : _save,
              child: Text(_busy ? 'Saqlanmoqda…' : 'Saqlash'),
            ),
          ),
        ]),
      ),
    );
  }
}
