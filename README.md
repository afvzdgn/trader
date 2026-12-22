# Borsa Pusulası

[Analiz panelini aç](https://afvzdgn.github.io/trader/)

BIST gün sonu analizi, grafikler, otomatik destek ve direnç, teknik göstergeler, takip listesi, alarmlar, hisse taraması ve cihazda tutulan portföy.

## Giriş

Site sahibi yönetici kurulum koduyla kendi tarayıcısında PIN oluşturur. Ayarlar içinden yeni kişilere ayrı davet bağlantısı ve PIN oluşturabilir. İlk girişte bağlantıyı kullanın. Tarayıcı kaydı temizlenirse veya cihaz değişirse aynı bağlantı tekrar gerekir. Yönetici kodunu kimseyle paylaşmayın.

GitHub Pages statik barındırma sunar. PIN kilidi ve çözme işlemi tarayıcıda gerçekleşir. Sunucu tarafında hesap, deneme sınırı veya kişiye özel iptal yoktur. Davet ve PIN birlikte erişim sağlar. Kodlar çevrimdışı denenebileceğinden tahmin edilmesi zor PIN kullanın. Bireysel portföyler ve tercihler aynı tarayıcıdaki yerel depoda tutulur, hassas finansal verileri paylaşılan cihazlara kaydetmeyin.

## Güncelleme

Hafta içi Türkiye saatiyle 19.35 için GitHub Actions görevi tanımlanır. Gecikme ve veri eksikleri olabilir. Güncel olmayan kayıtlar son başarılı tarihleriyle saklanır. Yahoo Finance sağlayıcısının kullanım koşullarına uyun. İş Yatırım sembol listesi 629 hisse ve XU100 endeksi içerir. Her sembol için seri bulunması garanti edilmez. Fiyatlar ve teknik hesaplar yatırım tavsiyesi değildir.

Güncelleme kodu Node 24 üzerinde çalışır. `node daily.mjs download` yalnızca şifrelenmiş fiyat verisi yazar. access.json açık anahtarları ve korumalı yönetici kaydını içerir. PIN, davet bağlantısı, ham fiyat dosyası veya özel kullanıcı verisi yüklemeyin. Inter ve Lucide lisansları bu dizindedir. Şirket logolarının hakları ilgili sahiplerine aittir.
