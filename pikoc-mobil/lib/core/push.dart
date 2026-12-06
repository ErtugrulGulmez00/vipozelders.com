import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import 'session.dart';

/// iOS Firebase ayarı derlemede verilir (GoogleService-Info.plist depoya konmaz; Codemagic ortam değişkenlerinden):
/// --dart-define=FIREBASE_IOS_APP_ID=… FIREBASE_IOS_API_KEY=… FIREBASE_SENDER_ID=… FIREBASE_PROJECT_ID=…
/// Verilmezse iOS'ta bildirimler kapalı kalır. Android google-services.json'dan okur.
/// Firebase konsolu → Proje ayarları → Apple uygulaması com.pikampus.app
const _iosAppId = '1:178217329716:ios:cd0239804bb7bbe89e9661';

FirebaseOptions? _iosOptions() {
  // Değerler Codemagic'e elle yapıştırılır: baştaki/sondaki boşluk ve tırnak temizlenir
  String clean(String v) => v.trim().replaceAll(RegExp(r'''^["']+|["']+$'''), '');
  // Uygulama kimliği gizli değildir (uygulamanın içinde gider); Codemagic'te boş kalırsa buradaki kullanılır
  final fromEnv = clean(const String.fromEnvironment('FIREBASE_IOS_APP_ID'));
  final appId = fromEnv.startsWith('1:') ? fromEnv : _iosAppId;
  // Gerçek kimlik "1:<numara>:ios:<…>" biçimindedir; boş ya da yer tutucu değerde Firebase hiç başlatılmaz
  if (!appId.startsWith('1:')) return null;
  return FirebaseOptions(
    apiKey: clean(const String.fromEnvironment('FIREBASE_IOS_API_KEY')),
    appId: appId,
    messagingSenderId: clean(const String.fromEnvironment('FIREBASE_SENDER_ID', defaultValue: '178217329716')),
    projectId: clean(const String.fromEnvironment('FIREBASE_PROJECT_ID', defaultValue: 'pi-kampus')),
    iosBundleId: 'com.pikampus.app',
  );
}

/// Teşhis için ayarın biçimi (değerin kendisi yazılmaz)
String _iosConfigShape() {
  String shape(String v) => v.isEmpty ? 'boş' : '${v.length} karakter, "${v.substring(0, v.length < 2 ? v.length : 2)}…" ile başlıyor';
  return 'APP_ID ${shape(const String.fromEnvironment('FIREBASE_IOS_APP_ID'))}; API_KEY ${const String.fromEnvironment('FIREBASE_IOS_API_KEY').isEmpty ? 'boş' : 'dolu'}; '
      'SENDER_ID ${const String.fromEnvironment('FIREBASE_SENDER_ID').isEmpty ? 'boş' : 'dolu'}; PROJECT_ID ${const String.fromEnvironment('FIREBASE_PROJECT_ID').isEmpty ? 'boş' : 'dolu'}';
}

/// Uygulama kapalıyken gelen mesajı FCM kendisi gösterir; burada iş yok.
@pragma('vm:entry-point')
Future<void> firebaseBackgroundHandler(RemoteMessage message) async {}

/// Push bildirimleri (Firebase Cloud Messaging). Firebase ayarı yoksa (google-services.json olmadan derlenmişse)
/// sessizce kapalı kalır; uygulamaya dönülünce okunmamış sayısı yine yenilenir.
class PushService {
  PushService._();

  static final instance = PushService._();
  static const channelId = 'pikampus_genel';

  bool _ready = false;
  bool _started = false;
  // Kurulamadıysa nedeni: giriş yapılınca bir kez sunucuya bildirilir (Yönetim → Hatalar)
  (String, String)? _problem;
  final _reported = <String>{};
  String? _token;
  String? _registeredFor;
  Session? _session;
  final _local = FlutterLocalNotificationsPlugin();
  final _subs = <StreamSubscription<Object?>>[];
  AppLifecycleListener? _lifecycle;

  /// main() içinde, runApp'tan önce
  Future<void> initialize() async {
    if (kIsWeb) return;
    try {
      final ios = defaultTargetPlatform == TargetPlatform.iOS;
      final options = ios ? _iosOptions() : null;
      // iOS'ta GoogleService-Info.plist yok: ayar verilmediyse Firebase hiç başlatılmaz (bildirimler kapalı)
      if (ios && options == null) {
        _problem = ('firebase-ayari-yok', _iosConfigShape());
        return;
      }
      await Firebase.initializeApp(options: options);
      FirebaseMessaging.onBackgroundMessage(firebaseBackgroundHandler);
      _ready = true;
    } catch (error) {
      _problem = ('firebase-baslatilamadi', '$error');
      debugPrint('Firebase başlatılamadı (bildirimler kapalı): $error');
    }
  }

  /// Oturum hazır olunca: dinleyiciler kurulur, giriş yapılınca cihaz kaydedilir.
  void start(Session session) {
    if (_started) return;
    _started = true;
    _session = session;
    _lifecycle = AppLifecycleListener(onResume: () {
      if (session.me != null) session.refreshMe().catchError((_) {});
      // Kayıt önceki denemede olmadıysa (ör. iOS'ta APNs anahtarı gecikti, izin sonradan verildi) yeniden dene
      if (_ready && session.me != null && _registeredFor == null) unawaited(_register());
    });
    session.addListener(_onSession);
    if (_ready) unawaited(_startMessaging());
  }

  Future<void> _startMessaging() async {
    try {
      await _local.initialize(
        settings: const InitializationSettings(
          android: AndroidInitializationSettings('@drawable/ic_stat_pikampus'),
          iOS: DarwinInitializationSettings(requestAlertPermission: false, requestBadgePermission: false, requestSoundPermission: false),
        ),
      );
      final android = _local.resolvePlatformSpecificImplementation<AndroidFlutterLocalNotificationsPlugin>();
      await android?.createNotificationChannel(
        const AndroidNotificationChannel(channelId, 'Pi Kampüs bildirimleri', description: 'Ders talepleri, görüşmeler, raporlar ve kurum bildirimleri', importance: Importance.high),
      );
      final messaging = FirebaseMessaging.instance;
      await messaging.setForegroundNotificationPresentationOptions(alert: false, badge: true, sound: false);
      _subs.add(FirebaseMessaging.onMessage.listen(_onForeground));
      // ignore: deprecated_member_use
      _subs.add(messaging.onTokenRefresh.listen((token) {
        _token = token;
        _registeredFor = null;
        unawaited(_register());
      }));
      _onSession();
    } catch (error) {
      _problem = ('dinleyici-kurulamadi', '$error');
      _onSession();
      debugPrint('Bildirimler başlatılamadı: $error');
    }
  }

  void _onSession() {
    final me = _session?.me;
    if (me == null) return;
    final problem = _problem;
    if (problem != null) unawaited(_report(problem.$1, problem.$2));
    if (!_ready) return;
    final id = '${me.email ?? me.username}';
    if (_registeredFor == id) return;
    unawaited(_register());
  }

  Future<void> _register() async {
    final session = _session;
    if (session == null || session.me == null) return;
    try {
      final settings = await FirebaseMessaging.instance.requestPermission();
      if (settings.authorizationStatus == AuthorizationStatus.denied) return;
      // iOS: FCM anahtarı, Apple'ın (APNs) cihaz anahtarı gelmeden alınamaz; açılışta birkaç saniye gecikebilir
      if (defaultTargetPlatform == TargetPlatform.iOS && _token == null) {
        String? apns;
        for (var i = 0; i < 15 && apns == null; i++) {
          apns = await FirebaseMessaging.instance.getAPNSToken();
          if (apns == null) await Future<void>.delayed(const Duration(seconds: 1));
        }
        if (apns == null) {
          unawaited(_report('apns-anahtari-yok', 'İzin: ${settings.authorizationStatus.name}; 15 sn içinde APNs anahtarı gelmedi'));
          return;
        }
      }
      // Sunucu FCM HTTP v1 "token" hedeflemesi kullanır
      // ignore: deprecated_member_use
      _token ??= await FirebaseMessaging.instance.getToken();
      final token = _token;
      if (token == null) return;
      await session.api.post('/cihazlar', {'token': token, 'platform': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android'});
      _registeredFor = '${session.me?.email ?? session.me?.username}';
    } catch (error) {
      unawaited(_report('cihaz-kaydedilemedi', '$error'));
      debugPrint('Cihaz kaydedilemedi: $error');
    }
  }

  /// Kurulum sorununu sunucuya bir kez bildirir (sessiz; başarısız olursa önemsenmez)
  Future<void> _report(String stage, String message) async {
    final session = _session;
    if (session == null || session.me == null || !_reported.add(stage)) return;
    try {
      await session.api.post('/cihazlar/tani', {
        'platform': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android',
        'stage': stage,
        'message': message.length > 480 ? message.substring(0, 480) : message,
      });
    } catch (_) {}
  }

  /// Çıkışta: bu cihaza artık bildirim gitmesin
  Future<void> unregister(Session session) async {
    final token = _token;
    _registeredFor = null;
    if (!_ready || token == null) return;
    try {
      await session.api.delete('/cihazlar/${Uri.encodeComponent(token)}');
    } catch (_) {}
  }

  void _onForeground(RemoteMessage message) {
    _session?.refreshMe().catchError((_) {});
    final notification = message.notification;
    if (notification == null) return;
    _local.show(
      id: message.hashCode & 0x7fffffff,
      title: notification.title,
      body: notification.body,
      notificationDetails: const NotificationDetails(
        android: AndroidNotificationDetails(channelId, 'Pi Kampüs bildirimleri', importance: Importance.high, priority: Priority.high, icon: '@drawable/ic_stat_pikampus'),
        iOS: DarwinNotificationDetails(presentAlert: true, presentSound: true),
      ),
    );
  }

  void dispose() {
    for (final s in _subs) {
      s.cancel();
    }
    _session?.removeListener(_onSession);
    _lifecycle?.dispose();
  }
}
