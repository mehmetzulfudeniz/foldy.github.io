# Foldy Web reklam hazırlığı

1 Ocak 2027 kontrolünde kök [ads.txt](https://lumivexsoft.com/ads.txt) HTTP 200 ile aşağıdaki satırı sundu.

```text
google.com, pub-9959229570851256, DIRECT, f08c47fec0942fa0
```

Canlı Foldy yapılandırmasında yayıncı ve reklam birimi alanları boştu. İzin kodu bir TCF sağlayıcısı bekliyordu. İki tanıtım sayfasında da sağlayıcı etiketi bulunmuyordu. Bu hazırlıkta yayıncı alanı yukarıdaki kayıtla eşleşir. AdSense site onayı, reklam birimi ve alan adına bağlı CMP kurulumu henüz doğrulanmadı.

## Hesapta tamamlanacak işlemler

1. AdSense → Siteler ekranında yayıncı hesabını, Foldy'yi kapsayan `lumivexsoft.com` kaydında onay durumunun **Hazır (Ready)** ve ads.txt durumunun **Yetkili (Authorized)** olduğunu ayrı ayrı kontrol edin. Onay kaydını ve kontrol tarihini sürüm notuna ekleyin. Kök dosyada değişiklik gerekmiyor.
2. AdSense → Reklamlar bölümünde bu siteye uygulanan Otomatik reklamları kapalı tutun. Tek bir **duyarlı görüntülü reklam birimi** oluşturun. Birimin kodundaki `data-ad-client` değerini yayıncıyla karşılaştırın. `data-ad-slot` değerini `foldy-ads-config.js` içindeki `homeSlotId` alanına metin olarak girin. Birim iki dilde ortak kullanılır.
3. Cookiebot CMP'de `foldy.lumivexsoft.com` alan adını tanımlayın. Web için güncel sertifika durumunu kontrol edin. TCF ve Google Advertising Products sağlayıcısını yapılandırın. TR/EN kabul, ret ve tercihi değiştirme seçeneklerini, tüm bölgelerde açık pazarlama tercihini ve hizmet verilen bölgelerin gerektirdiği ek kontrolleri doğrulayın. Yayımlanan alan adı grubunun **CBID** değerini `cookiebotDomainGroupId` alanına girin. İkinci bir CMP veya otomatik engelleme etiketi eklemeyin. Kaynak kodu CMP'yi manuel modda başlatır. Örnek kimliklerle etkinleştirmeyin.
4. `enabled` kapalıyken birim veya CBID girilmesi üçüncü taraf betiğini başlatmaz. Site onayı hesapta görüldükten sonra `adSenseApprovalVerified` değerini, gerçek CMP ayarları doğrulandıktan sonra `certifiedCmpConfigured` değerini işaretleyin. Bunlar operatörün kaydettiği kontrollerdir. Tarayıcı AdSense hesabına bağlanıp onay sorgulamaz.
5. Test ortamında gerçek alan adı için verilen CMP ayarlarını doğrularken AdSense betiğini ağ katmanında engelleyin veya yerel bir test yanıtıyla karşılayın. Canlı yayına geçişte `privacy.html` içindeki TR/EN durum bilgisini, sağlayıcı açıklamasını ve CMP bağlantısını güncelleyin. Hesap doğrulaması ve kabul kontrolleri tamamlanınca ayrı bir yayın değişikliğinde `enabled` açılabilir. Hızlı kapatma için `enabled` değerini false yapıp iki giriş sayfasında yapılandırma URL'sinin sürümünü yükseltin.

## Kabul kontrolleri

- `node tests/foldy-release-regression.cjs` çevrimdışı çalışır. Teslim sürümünde kapalı üretim ayarlarını da doğrular. Etkinleştirme sürümünde yalnızca gerçek üretim durumunu bekleyen kontrolleri güncelleyin. Olumsuz izin ve onay senaryolarını koruyun.
- Temiz tarayıcıda TR ve EN ana sayfaları açın. Teslim sürümünde Cookiebot ve AdSense istek sayıları sıfır olmalı. Düzenleyici, dönüştürücü, Studio, yönetim ve gizlilik sayfalarında da her iki sağlayıcı için sıfır olmalı. Sorgu ve fragment ile açılan tanıtım sayfalarında da yükleyici çalışmamalı.
- Onaylı test yapılandırmasında yalnızca izinli ana sayfalarda önce Cookiebot yüklenir. TCF hazır olmadan, ret veya belirsiz sonuçta, pazarlama kapalıyken veya Foldy'nin ayrı isteğe bağlı reklam tercihi verilmeden AdSense betiği ve reklam birimi isteği oluşmamalı. Analitik seçimi reklam izni sağlamaz.
- Olumlu senaryoda görünür, yeterli genişlikteki alanda tek manuel birim başlatılmalı. Aynı izin olayı tekrarlandığında ikinci birim oluşmamalı. CMP tercihleri düğmesi Cookiebot'u yeniden açmalı. İzni geri alın, yenilemeden sonra reklamın gelmediğini kontrol edin. Reklam engelleyici ve ağ kesintisiyle belge araçlarını ayrıca deneyin. Canlı reklama tıklamayın.

[AdSense site durumları](https://support.google.com/adsense/answer/12170222) · [Google sertifikalı CMP listesi](https://support.google.com/adsense/answer/13554116) · [Cookiebot TCF entegrasyonu](https://support.cookiebot.com/hc/en-us/articles/360007652694)
