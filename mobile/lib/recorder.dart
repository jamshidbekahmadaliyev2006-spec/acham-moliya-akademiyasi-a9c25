// Qo'ng'iroq yozuvlari: telefonning o'z yozuvchisi (Samsung / Xiaomi) saqlagan faylni topib, CRM'dagi lidga yuklaydi.
// Faqat CRM'dagi lidlarga tegishli qo'ng'iroqlar yuklanadi — shaxsiy suhbatlar ilovadan tashqariga chiqmaydi.
// Hamma narsa try/catch ichida: xato bo'lsa ilovaning boshqa qismlari ishlashda davom etadi.
import 'dart:async';
import 'dart:convert';
import 'dart:io';

import 'package:http/http.dart' as http;
import 'package:permission_handler/permission_handler.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'api.dart';
import 'core.dart';

class Recorder {
  static const _pendingKey = 'rec_pending';
  static const _doneKey = 'rec_done';
  static const _maxBytes = 5400000; // server ~5.5 MB gacha qabul qiladi
  static const _exts = ['.m4a', '.mp3', '.amr', '.3gp', '.aac', '.wav', '.ogg', '.opus'];
  static const _dirs = [
    '/storage/emulated/0/Recordings',
    '/storage/emulated/0/Call',
    '/storage/emulated/0/MIUI/sound_recorder/call_rec',
    '/storage/emulated/0/Sounds/CallRecordings',
    '/storage/emulated/0/Music/Recordings/Call',
  ];
  static bool _busy = false;
  static const _enabledKey = 'rec_enabled';

  /// Yozuvlarni CRM'ga yuklash yoqilganmi (standart: yoqilgan). O'chirilsa, ilovaning boshqa qismlariga ta'sir qilmaydi.
  static Future<bool> enabled() async {
    try {
      return (await SharedPreferences.getInstance()).getBool(_enabledKey) ?? true;
    } catch (_) {
      return false;
    }
  }

  static Future<void> setEnabled(bool v) async {
    try {
      await (await SharedPreferences.getInstance()).setBool(_enabledKey, v);
    } catch (_) {}
  }

  static Future<bool> hasPermission() async {
    try {
      return await Permission.audio.isGranted || await Permission.storage.isGranted;
    } catch (_) {
      return false;
    }
  }

  /// Yozuvlarni o'qish ruxsatini so'raydi (bir marta; rad etilsa qayta bezovta qilmaydi).
  static Future<bool> askPermission() async {
    try {
      if (await hasPermission()) return true;
      if (await Permission.audio.isPermanentlyDenied && await Permission.storage.isPermanentlyDenied) return false;
      final r = await [Permission.audio, Permission.storage].request();
      return r.values.any((s) => s.isGranted);
    } catch (_) {
      return false;
    }
  }

  /// "Qo'ng'iroq" bosilganda chaqiriladi: qaysi lidga, qachon qo'ng'iroq qilinganini eslab qoladi.
  static Future<void> rememberCall(Lead lead) async {
    try {
      if (!await enabled()) return;
      final p = await SharedPreferences.getInstance();
      final now = DateTime.now().millisecondsSinceEpoch;
      final list = _readList(p.getString(_pendingKey)).where((e) => now - (e['at'] as int) < 2 * 86400000).toList();
      list.add({'id': lead.id, 'phone': _last9(lead.phone), 'at': now});
      await p.setString(_pendingKey, jsonEncode(list.length > 30 ? list.sublist(list.length - 30) : list));
      await askPermission();
    } catch (_) {}
  }

  /// Ilova ochilganda/qaytganda: qo'ng'iroq tugab, fayl yozilishi uchun biroz kutib tekshiradi.
  static Future<void> syncSoon(List<Lead>? Function() getLeads) async {
    for (final s in [2, 12]) {
      await Future.delayed(Duration(seconds: s));
      await sync(getLeads());
    }
  }

  static Future<void> sync(List<Lead>? leads) async {
    if (_busy || leads == null || leads.isEmpty) return;
    _busy = true;
    try {
      if (!await enabled()) return;
      if (!await hasPermission()) return;
      final tok = await Api.token();
      if (tok == null) return;
      final p = await SharedPreferences.getInstance();
      await p.reload();
      final done = (p.getStringList(_doneKey) ?? <String>[]).toSet();
      var pending = _readList(p.getString(_pendingKey));
      final nowMs = DateTime.now().millisecondsSinceEpoch;
      pending = pending.where((e) => nowMs - (e['at'] as int) < 2 * 86400000).toList();

      final files = await _candidates(nowMs);
      files.sort((a, b) => a.modified.compareTo(b.modified));
      for (final f in files) {
        final key = '${f.name}|${f.size}';
        if (done.contains(key)) continue;
        if (nowMs - f.modified.millisecondsSinceEpoch < 15000) continue; // hali yozilmoqda

        final start = _parseStart(f.name);
        String? leadId;
        final num9 = _phoneFromName(f.name);
        if (num9 != null) {
          for (final l in leads) {
            if (_last9(l.phone) == num9) {
              leadId = l.id;
              break;
            }
          }
        }
        if (leadId == null) {
          // Raqam fayl nomida yo'q (kontakt nomi yozilgan): "Qo'ng'iroq" bosilgan vaqtga qarab moslaymiz.
          final ref = (start ?? f.modified).millisecondsSinceEpoch;
          Map<String, dynamic>? best;
          var bestGap = 1 << 60;
          for (final e in pending) {
            final at = e['at'] as int;
            if (f.modified.millisecondsSinceEpoch < at - 60000) continue;
            final gap = (ref - at).abs();
            if (gap < 3 * 3600000 && gap < bestGap) {
              best = e;
              bestGap = gap;
            }
          }
          if (best != null) {
            leadId = best['id'] as String;
            pending.remove(best);
          }
        }
        if (leadId == null) {
          done.add(key); // lidga tegishli emas — tegmaymiz
          continue;
        }

        final dur = start == null ? 0 : f.modified.difference(start).inSeconds.clamp(0, 6 * 3600);
        final ok = await _upload(tok, leadId, f, start ?? f.modified.subtract(Duration(seconds: dur)), dur, key);
        if (ok) done.add(key);
      }
      final keep = done.toList();
      await p.setStringList(_doneKey, keep.length > 300 ? keep.sublist(keep.length - 300) : keep);
      await p.setString(_pendingKey, jsonEncode(pending));
    } catch (_) {
      // jim: keyingi safar qayta uriniladi
    } finally {
      _busy = false;
    }
  }

  static Future<bool> _upload(String tok, String leadId, _Rec f, DateTime at, int dur, String key) async {
    try {
      final tooBig = f.size > _maxBytes;
      final req = http.Request('POST', Uri.parse('$apiBase/api/calls/$leadId'));
      req.headers['authorization'] = 'Bearer $tok';
      req.headers['x-requested-with'] = 'crm';
      req.headers['content-type'] = _mime(f.name);
      req.headers['x-call-at'] = at.toUtc().toIso8601String();
      req.headers['x-call-duration'] = '$dur';
      req.headers['x-call-key'] = key;
      if (tooBig) {
        req.headers['x-call-nofile'] = '1';
      } else {
        req.bodyBytes = await File(f.path).readAsBytes();
      }
      final res = await http.Response.fromStream(await req.send().timeout(const Duration(seconds: 90)));
      return res.statusCode == 200 || res.statusCode == 201;
    } catch (_) {
      return false;
    }
  }

  static Future<List<_Rec>> _candidates(int nowMs) async {
    final out = <_Rec>[];
    for (final d in _dirs) {
      try {
        final dir = Directory(d);
        if (!await dir.exists()) continue;
        await for (final e in dir.list(recursive: true, followLinks: false)) {
          if (e is! File) continue;
          final path = e.path;
          final lower = path.toLowerCase();
          if (!_exts.any(lower.endsWith)) continue;
          final st = await e.stat();
          if (st.size < 3000) continue;
          if (nowMs - st.modified.millisecondsSinceEpoch > 3 * 86400000) continue;
          out.add(_Rec(path, path.split('/').last, st.size, st.modified));
        }
      } catch (_) {}
    }
    return out;
  }

  static List<Map<String, dynamic>> _readList(String? raw) {
    try {
      if (raw == null || raw.isEmpty) return [];
      return (jsonDecode(raw) as List).whereType<Map>().map((e) => Map<String, dynamic>.from(e)).toList();
    } catch (_) {
      return [];
    }
  }

  static String _last9(String phone) {
    final d = phone.replaceAll(RegExp(r'\D'), '');
    return d.length > 9 ? d.substring(d.length - 9) : d;
  }

  static final _ts14 = RegExp(r'(?<!\d)(20\d{2})(\d{2})(\d{2})[_-]?(\d{2})(\d{2})(\d{2})(?!\d)');
  static final _ts12 = RegExp(r'(?<!\d)(\d{2})(\d{2})(\d{2})[_-](\d{2})(\d{2})(\d{2})(?!\d)');

  /// Fayl nomidagi qo'ng'iroq boshlangan vaqt: 20251223004512 yoki 251223_004512 (mahalliy vaqt).
  static DateTime? _parseStart(String name) {
    try {
      var m = _ts14.firstMatch(name);
      if (m != null) return DateTime(int.parse(m[1]!), int.parse(m[2]!), int.parse(m[3]!), int.parse(m[4]!), int.parse(m[5]!), int.parse(m[6]!));
      m = _ts12.firstMatch(name);
      if (m != null) return DateTime(2000 + int.parse(m[1]!), int.parse(m[2]!), int.parse(m[3]!), int.parse(m[4]!), int.parse(m[5]!), int.parse(m[6]!));
    } catch (_) {}
    return null;
  }

  /// Fayl nomidagi telefon raqam (vaqt belgisidan tozalab): oxirgi 9 raqam yoki null.
  static String? _phoneFromName(String name) {
    final base = name.contains('.') ? name.substring(0, name.lastIndexOf('.')) : name;
    final cleaned = base.replaceAll(_ts14, ' ').replaceAll(_ts12, ' ');
    String? found;
    for (final m in RegExp(r'\d{9,13}').allMatches(cleaned)) {
      found = m[0];
    }
    if (found == null) return null;
    return found.substring(found.length - 9);
  }

  static String _mime(String name) {
    final n = name.toLowerCase();
    if (n.endsWith('.mp3')) return 'audio/mpeg';
    if (n.endsWith('.m4a') || n.endsWith('.aac')) return 'audio/mp4';
    if (n.endsWith('.amr')) return 'audio/amr';
    if (n.endsWith('.3gp')) return 'audio/3gpp';
    if (n.endsWith('.wav')) return 'audio/wav';
    return 'audio/ogg';
  }
}

class _Rec {
  final String path, name;
  final int size;
  final DateTime modified;
  _Rec(this.path, this.name, this.size, this.modified);
}
