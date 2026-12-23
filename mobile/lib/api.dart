// CRM serveri bilan aloqa. Kirishdan keyin server 90 kunlik token beradi (Authorization: Bearer).
import 'dart:convert';

import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';

import 'core.dart';

class ApiException implements Exception {
  final int status;
  final String message;
  ApiException(this.status, this.message);
  bool get unauthorized => status == 401;
  @override
  String toString() => message;
}

class Api {
  static const _tokenKey = 'token';
  static const _userKey = 'user';

  static Future<String?> token() async {
    final p = await SharedPreferences.getInstance();
    await p.reload(); // fon xizmati boshqa isolate'da — yangi qiymatni o'qiymiz
    return p.getString(_tokenKey);
  }

  static Future<String?> user() async => (await SharedPreferences.getInstance()).getString(_userKey);

  static Future<void> signOut() async {
    final p = await SharedPreferences.getInstance();
    await p.remove(_tokenKey);
    await p.remove(_userKey);
    await p.remove('seen_ids');
    await p.remove('fired');
  }

  static Future<Map<String, dynamic>> _send(String method, String path, {Map<String, dynamic>? body, String? token}) async {
    final req = http.Request(method, Uri.parse('$apiBase$path'));
    req.headers['content-type'] = 'application/json';
    req.headers['x-requested-with'] = 'crm';
    if (token != null) req.headers['authorization'] = 'Bearer $token';
    if (body != null) req.body = jsonEncode(body);
    http.Response res;
    try {
      res = await http.Response.fromStream(await req.send().timeout(const Duration(seconds: 20)));
    } catch (_) {
      throw ApiException(0, 'Internet yo‘q yoki server javob bermadi');
    }
    Map<String, dynamic> data = {};
    try {
      final decoded = jsonDecode(utf8.decode(res.bodyBytes));
      if (decoded is Map<String, dynamic>) data = decoded;
    } catch (_) {}
    if (res.statusCode >= 400) {
      throw ApiException(res.statusCode, (data['error'] as String?) ?? 'Xatolik (${res.statusCode})');
    }
    return data;
  }

  static Future<String> login(String username, String password) async {
    final data = await _send('POST', '/api/auth/login', body: {'username': username, 'password': password, 'device': true});
    final tok = data['token'] as String?;
    if (tok == null) throw ApiException(500, 'Server token bermadi');
    final p = await SharedPreferences.getInstance();
    await p.setString(_tokenKey, tok);
    await p.setString(_userKey, (data['user'] as String?) ?? username);
    return (data['user'] as String?) ?? username;
  }

  /// [tok] berilmasa saqlangan token ishlatiladi. 401 bo'lsa [ApiException.unauthorized].
  static Future<List<Lead>> leads({String? tok}) async {
    final t = tok ?? await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    final data = await _send('GET', '/api/leads', token: t);
    return ((data['leads'] as List?) ?? const []).whereType<Map>().map((e) => Lead.fromJson(Map<String, dynamic>.from(e))).toList();
  }

  /// PATCH: status?, comment?, tariff?, nextContactAt? (ISO yoki null — eslatmani o'chirish).
  static Future<Lead> patch(String id, Map<String, dynamic> body) async {
    final t = await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    final data = await _send('PATCH', '/api/leads/$id', body: body, token: t);
    return Lead.fromJson(Map<String, dynamic>.from(data['lead'] as Map));
  }

  /// Qo'lda lid qo'shish. Qaytaradi: shu raqam avval bor bo'lganmi (duplicate).
  static Future<bool> createLead(Map<String, dynamic> body) async {
    final t = await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    final data = await _send('POST', '/api/leads', body: body, token: t);
    return data['duplicate'] == true;
  }

  static Future<void> delete(String id) async {
    final t = await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    await _send('DELETE', '/api/leads/$id', token: t);
  }

  static Map<String, double> _spendOf(Map<String, dynamic> data) {
    final raw = (data['settings'] is Map ? (data['settings'] as Map)['spend'] : null);
    final out = <String, double>{};
    if (raw is Map) {
      raw.forEach((k, v) {
        if (v is num) out['$k'] = v.toDouble();
      });
    }
    return out;
  }

  /// Reklama xarajatlari: { 'YYYY-MM-DD': USD }.
  static Future<Map<String, double>> spend() async {
    final t = await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    return _spendOf(await _send('GET', '/api/settings', token: t));
  }

  /// Bir kunlik xarajatni saqlaydi ([amount] null — o'chiradi).
  static Future<Map<String, double>> saveSpend(String day, double? amount) async {
    final t = await token();
    if (t == null) throw ApiException(401, 'Kirish talab etiladi');
    return _spendOf(await _send('PUT', '/api/settings', body: {'spend': {'day': day, 'amount': amount}}, token: t));
  }
}
