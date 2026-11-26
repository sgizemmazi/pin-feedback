# pin-feedback (çalışma adı)

Müşterilerin canlı site üzerinde elemente tıklayıp yorum bıraktığı, AI'ın basit UI
değişikliklerini önizleyip PR açtığı, geri kalanını task'a çevirdiği feedback aracı.

## Yapı

```
apps/
  api/          NestJS + Prisma + PostgreSQL   (backend)
  dashboard/    Angular                         (admin & developer paneli)
  extension/    Chrome MV3 eklentisi            (müşterinin sitedeki balon katmanı)
packages/
  shared/       Ortak TypeScript tipleri
docs/
  roadmap.md    Faz faz yol haritası
```

## Başlangıç

```bash
npm install
cp .env.example .env
npm run db:up            # Postgres + Redis (Docker gerekir)

npm run dev:extension    # eklentiyi izleme modunda derler
npm run dev:api          # http://localhost:3000
npm run dev:dashboard    # http://localhost:4300
```

### Eklentiyi Chrome'a yükleme

1. `npm run build:extension`
2. Chrome'da `chrome://extensions` → sağ üstte **Geliştirici modu** açık
3. **Paketlenmemiş öğe yükle** → `apps/extension/dist` klasörünü seç
4. Herhangi bir sitede eklenti ikonuna tıkla → **Yorum modunu aç**

Test için örnek site: `npm run demo -w apps/extension` → http://localhost:5555
