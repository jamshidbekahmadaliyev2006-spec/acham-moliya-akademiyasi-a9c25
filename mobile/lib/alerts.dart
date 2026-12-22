// Telefon bildirishnomalari. Ilova yopiq bo'lsa ham ishlashi uchun Android "foreground service"
// ishlaydi (doimiy kichik bildirishnoma bilan) va har 15 soniyada serverni tekshiradi:
//  • yangi ariza kelsa — "Yangi ariza" bildirishnomasi;
//  • aloqa vaqtiga 10 daqiqa qolganda — "Qo'ng'iroq qiling" eslatmasi.
import 'dart:async';
import 'dart:ui';

import 'package:flutter/material.dart';
import 'package:flutter_background_service/flutter_background_service.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';
import 'core.dart';
import 'recorder.dart';

final FlutterLocalNotificationsPlugin _plugin = FlutterLocalNotificationsPlugin();

const _serviceChannel = AndroidNotificationChannel('crm_service_v3', 'Kuzatuv (ko‘rinmaydi)', description: 'CRM fonda ishlab turibdi — yozuv ko‘rsatilmaydi. Yangi arizalar xabari alohida kanalda, ovoz bilan keladi', importance: Importance.none, playSound: false, enableVibration: false, showBadge: false);
const _alertChannel = AndroidNotificationChannel(
  'crm_alerts_v2',
  'Ariza va eslatmalar (ovozli)',
  description: 'Yangi arizalar va qo‘ng‘iroq eslatmalari — ovoz va tebranish bilan',
  importance: Importance.max,
  playSound: true,
  enableVibration: true,
  audioAttributesUsage: AudioAttributesUsage.alarm,
);

Future<void> initNotifications() async {
  await _plugin.initialize(const InitializationSettings(android: AndroidInitializationSettings('@drawable/ic_stat')));
  final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
  await android?.createNotificationChannel(_serviceChannel);
  await android?.createNotificationChannel(_alertChannel);
}

/// Android 13+ da bildirishnoma ruxsatini so'raydi.
Future<bool> requestNotificationPermission() async {
  final android = _plugin.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
  return (await android?.requestNotificationsPermission()) ?? true;
}

Future<void> _show(int id, String title, String body) {
  return _plugin.show(
    id & 0x7fffffff,
    title,
    body,
    NotificationDetails(
      android: AndroidNotificationDetails(
        _alertChannel.id,
        _alertChannel.name,
        channelDescription: _alertChannel.description,
        importance: Importance.max,
        priority: Priority.high,
        playSound: true,
        enableVibration: true,
        audioAttributesUsage: AudioAttributesUsage.alarm,
        category: AndroidNotificationCategory.reminder,
        styleInformation: BigTextStyleInformation(body),
        color: Brand.purple,
      ),
    ),
  );
}

Future<void> configureBackgroundService() async {
  await FlutterBackgroundService().configure(
    androidConfiguration: AndroidConfiguration(
      onStart: onServiceStart,
      autoStart: false,
      autoStartOnBoot: true,
      isForegroundMode: true,
      notificationChannelId: _serviceChannel.id,
      initialNotificationTitle: 'Aqcham CRM',
      initialNotificationContent: 'Yangi arizalar kuzatilmoqda',
      foregroundServiceNotificationId: 888,
      foregroundServiceTypes: [AndroidForegroundType.dataSync],
    ),
    iosConfiguration: IosConfiguration(),
  );
}

Future<void> startWatching() async {
  final service = FlutterBackgroundService();
  if (!await service.isRunning()) await service.startService();
}

Future<void> stopWatching() async {
  final service = FlutterBackgroundService();
  if (await service.isRunning()) service.invoke('stop');
}

@pragma('vm:entry-point')
Future<void> onServiceStart(ServiceInstance service) async {
  DartPluginRegistrant.ensureInitialized();
  await initNotifications();
  service.on('stop').listen((_) => service.stopSelf());
  final watcher = Watcher(onSignedOut: () async => service.stopSelf());
  await watcher.tick();
  Timer.periodic(const Duration(seconds: 15), (_) => watcher.tick());
}

class Watcher {
  final Future<void> Function() onSignedOut;
  bool _busy = false;
  Watcher({required this.onSignedOut});

  Future<void> tick() async {
    if (_busy) return;
    _busy = true;
    try {
      final tok = await Api.token();
      if (tok == null) {
        await onSignedOut();
        return;
      }
      final leads = await Api.leads(tok: tok);
      await check(leads);
      await Recorder.sync(leads); // qo'ng'iroq yozuvlari fonda o'zi yuklanadi
    } on ApiException catch (e) {
      if (e.unauthorized) await onSignedOut();
    } catch (_) {
      // tarmoq vaqtincha yo'q — keyingi urinishda
    } finally {
      _busy = false;
    }
  }

  /// Yangi arizalar va eslatmalarni aniqlab, bildirishnoma chiqaradi.
  Future<void> check(List<Lead> leads, {DateTime? now}) async {
    now ??= DateTime.now();
    final p = await SharedPreferences.getInstance();
    await p.reload();
    final seenList = p.getStringList('seen_ids');
    final seen = seenList?.toSet();
    final fired = (p.getStringList('fired') ?? <String>[]).toList();

    if (seen != null) {
      for (final l in leads) {
        if (!seen.contains(l.id) && l.status == 'new') {
          final tariff = tariffs[l.tariff];
          await _show(l.id.hashCode, 'Yangi ariza', '${l.name} · ${l.phoneView}${tariff != null ? ' · $tariff' : ''}\nQo‘ng‘iroq qiling');
        }
      }
    }
    await p.setStringList('seen_ids', leads.map((l) => l.id).toList());

    for (final l in leads) {
      final next = l.nextContactAt;
      if (next == null || finalStatuses.contains(l.status)) continue;
      final key = '${l.id}|${next.toUtc().toIso8601String()}';
      final dueFrom = next.subtract(remindBefore);
      if (now.isBefore(dueFrom) || now.isAfter(next.add(const Duration(hours: 6))) || fired.contains(key)) continue;
      final left = next.difference(now);
      final when = left.isNegative ? '${formatDuration(left.abs())} kechikdi' : '${formatDuration(left)} qoldi';
      final note = l.nextContactNote.isNotEmpty ? '\n${l.nextContactNote}' : '';
      await _show(key.hashCode, 'Qo‘ng‘iroq qiling · ${hm(next)}', '${l.name} · ${l.phoneView}\n$when$note');
      fired.add(key);
    }
    if (fired.length > 200) fired.removeRange(0, fired.length - 200);
    await p.setStringList('fired', fired);
  }
}
