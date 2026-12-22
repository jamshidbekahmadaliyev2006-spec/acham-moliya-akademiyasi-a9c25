import 'dart:async';

import 'package:flutter/services.dart';
import 'package:flutter/widgets.dart';

import 'api.dart';
import 'core.dart';
import 'recorder.dart';

/// Lidlar ombori: ilova ochiq bo'lganda har 5 soniyada jim yangilanadi (veb-CRM kabi).
class Store extends ChangeNotifier with WidgetsBindingObserver {
  List<Lead>? leads;
  String error = '';
  Timer? _timer;
  bool _busy = false;
  bool _disposed = false;
  final VoidCallback onUnauthorized;

  Store({required this.onUnauthorized});

  void start() {
    WidgetsBinding.instance.addObserver(this);
    refresh();
    _startTimer();
    unawaited(Recorder.askPermission()); // ruxsat bir marta so'raladi
    unawaited(Recorder.syncSoon(() => leads));
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 5), (_) => refresh());
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.resumed) {
      refresh();
      _startTimer();
      unawaited(Recorder.syncSoon(() => leads));
    } else if (state == AppLifecycleState.paused) {
      _timer?.cancel(); // fonda kuzatuvni xizmat (alerts.dart) bajaradi
    }
  }

  Future<void> refresh() async {
    if (_busy || _disposed) return;
    _busy = true;
    try {
      final fresh = await Api.leads();
      final before = leads;
      if (before != null) {
        final known = before.map((l) => l.id).toSet();
        if (fresh.any((l) => !known.contains(l.id) && l.status == 'new')) _ring();
      }
      leads = fresh;
      error = '';
    } on ApiException catch (e) {
      if (e.unauthorized) {
        onUnauthorized();
      } else if (leads == null) {
        error = e.message;
      }
    } finally {
      _busy = false;
      if (!_disposed) notifyListeners();
    }
  }

  /// Ilova ochiq bo'lganda yangi ariza kelsa — ovoz va tebranish.
  Future<void> _ring() async {
    for (var i = 0; i < 3; i++) {
      SystemSound.play(SystemSoundType.alert);
      HapticFeedback.heavyImpact();
      await Future<void>.delayed(const Duration(milliseconds: 450));
    }
  }

  /// Statusni/izohni/eslatmani saqlaydi va ro'yxatni darhol yangilaydi.
  Future<void> update(String id, Map<String, dynamic> body) async {
    final lead = await Api.patch(id, body);
    final list = leads;
    if (list != null) {
      final i = list.indexWhere((l) => l.id == id);
      if (i >= 0) list[i] = lead;
    }
    notifyListeners();
  }

  Future<void> remove(String id) async {
    await Api.delete(id);
    leads?.removeWhere((l) => l.id == id);
    notifyListeners();
  }

  @override
  void dispose() {
    _disposed = true;
    _timer?.cancel();
    WidgetsBinding.instance.removeObserver(this);
    super.dispose();
  }
}
