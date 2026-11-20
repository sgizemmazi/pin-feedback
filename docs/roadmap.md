# Yol haritası

Her faz hem ürünün bir parçasını bitirir hem bir backend konusunu öğretir.
Bir fazı "mülakatta beyaz tahtada anlatabilir miyim?" sorusuna evet diyene kadar kapatma.

## Faz 0 — Eklenti prototipi (yapıldı)
- [x] Shadow DOM içinde toolbar
- [x] Hover'da element vurgusu
- [x] Tıklanan elemente uygulanan CSS kuralları + kaynak dosya + etkilenen element sayısı
- [x] Canlı önizleme: panelden bir özelliği değiştirip sonucu sayfada görmek
- [ ] Seçilen elemente yorum (pin) bırakma, sayfa yenilenince yeniden bulma

## Faz 1 — Temel API ve veritabanı
Öğrenilecek: REST tasarımı, DTO + validation, ilişkisel modelleme, migration.
- [ ] Prisma şeması: Organization, User, Project, ProjectMember, Pin, Comment
- [ ] Proje CRUD endpoint'leri
- [ ] Eklentiden gelen pin'i kaydetme (`POST /projects/:id/pins`)

## Faz 2 — Kimlik ve yetki
Öğrenilecek: şifre hash'leme, JWT + refresh token, Guard, rol bazlı yetki.
- [ ] Login / refresh / logout
- [ ] Roller: ADMIN, DEVELOPER, CLIENT
- [ ] Developer sadece atandığı projeleri görür
- [ ] Client sadece kendi projesinin sitesine yorum yapabilir

## Faz 3 — Eklenti ↔ API ve gerçek zamanlılık
Öğrenilecek: CORS, eklenti token'ı, WebSocket.
- [ ] Eklenti girişi ve pin'lerin sunucudan yüklenmesi
- [ ] Yeni yorumun dashboard'a anlık düşmesi

## Faz 4 — GitHub entegrasyonu
Öğrenilecek: GitHub App, OAuth, webhook imza doğrulama.
- [ ] Repo bağlama
- [ ] PR merge + deploy olunca pin'i kapatma

## Faz 5 — Arka plan işleri
Öğrenilecek: kuyruk (BullMQ), retry, idempotency.
- [ ] AI işlerini kuyruğa taşıma

## Faz 6 — AI analist
- [ ] Yorumu sınıflandırma: basit CSS değişikliği mi, task mı?
- [ ] Önizleme → müşteri onayı → PR

## Faz 7 — Yayına alma
- [ ] Docker imajları, environment yönetimi, loglama, deploy
