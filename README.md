# Mback Desktop

Mback kompyuter uchun: **Mback View** o'z oynasida, Mac va Windows'da.

Bu yupqa qobiq (Electron): oyna ichida `https://www.mback.uz` ochiladi. Sayt kodi bu yerda
saqlanmaydi, shuning uchun sayt deploy qilinsa ilova ham yangilanadi — foydalanuvchi qayta
yuklab olmaydi. Yangi versiya faqat qobiqning o'zi o'zgarganda chiqariladi.

## Nima qiladi

- **Faqat Mback View.** Ilova `/view` da ochiladi va shu yerda qoladi. Saytning boshqa sahifalari
  (bosh sahifa, Mback Cashback, profil) ilovada ko'rsatilmaydi: ularga havola bosilsa, kompyuterning
  brauzerida ochiladi. Oyna joyi va o'lchami eslab qolinadi.
- **Boshqa Mac uchun yig'ilgan versiya.** Intel versiyasi Apple Silicon (M1 va undan yangi) Mac'da
  Rosetta orqali ishlaydi va hamma joyda qotadi. Ilova buni ochilishda aytadi va to'g'ri versiyani
  yuklab olishni taklif qiladi.
- **Bir nechta oyna.** `Cmd/Ctrl+N` — ikkinchi monitor uchun yana bir oyna.
- **Havolalar.** Mback View sahifalari ilovada qoladi; boshqa hamma havola (saytning qolgan
  sahifalari, Telegram bot orqali kirish, kanal, birjalar) kompyuterning brauzerida yoki
  Telegram'ida ochiladi.
- **Kirish.** Saytdagidek, Telegram bot orqali; sessiya ilova ichida saqlanadi.
- **Internet yo'q bo'lsa.** Ilovaning o'z sahifasi chiqadi va aloqa tiklanganda o'zi qaytadi.
- **Menyu.** Saytda tanlangan tilda (o'zbek, rus, ingliz). Yorliqlari brauzer o'ziga olib
  qo'yadiganlar (`Cmd+R`, `Cmd+N`, masshtab), chart yorliqlari bilan to'qnashmaydi.
  Windows'da menyu `Alt` bilan chiqadi.
- **Xavfsizlik.** Sahifa brauzer tabidan ortiq narsa olmaydi: Node yo'q, preload yo'q, sandbox
  yoqilgan. Ruxsatlardan faqat bildirishnoma, clipboard va to'liq ekran beriladi, faqat saytning
  o'ziga. Qoidalar `src/rules.js` da va testlar bilan (`src/rules.test.js`).

## Ishga tushirish

```bash
npm install
npm start          # jonli sayt bilan
npm run dev        # lokal sayt bilan (web/ da `npm run dev`, localhost:3000)
npm run check      # tiplar
npm test           # qoidalar testlari
```

## O'rnatuvchilarni yig'ish

```bash
npm run dist:mac   # dist/Mback-mac-arm64.dmg (Apple Silicon) va dist/Mback-mac-x64.dmg (Intel)
npm run dist:win   # dist/Mback-windows-setup.exe (Mac'da ham yig'iladi)
npm run dist:store # dist/Mback-windows-store.appx: Microsoft Store paketi (faqat Windows'da yig'iladi)
npm run icons      # build/icon.svg dan belgilarni qayta chizish (Chrome kerak); Store belgilari build/appx/ da
```

Sozlamalar `electron-builder.yml` da (sertifikatsiz Mac yig'ilishi uchun farqlari
`electron-builder.adhoc.yml` da). Versiya `package.json` dagi `version`.

GitHub'da ham yig'iladi (`.github/workflows/installers.yml`): Actions'dan qo'lda, yoki `v0.1.0`
kabi teg push qilinganda — shunda o'rnatuvchilar qoralama (draft) release'ga qo'yiladi.
Store paketi release'ga qo'yilmaydi: u yig'ilishning `store-package` artefaktida turadi.

## Chiqarish

Saytdagi "Yuklab olish" sahifasi (`web/`, `/download`) shu reponing **oxirgi release**'idagi
fayllarga ularning nomi bilan havola beradi:
`https://github.com/<egasi>/mback-desktop/releases/latest/download/Mback-mac-arm64.dmg`.
Shuning uchun fayl nomlarida versiya yo'q, repo esa ochiq (public) bo'lishi kerak. Tartibi:

1. `package.json` da `version` ni oshiring, commit qiling.
2. `git tag v<versiya> && git push --tags` — GitHub o'rnatuvchilarni yig'ib, qoralama release ochadi
   (yoki o'zingiz yig'ib, release'ga uchala faylni qo'lda yuklang).
3. Release'ni ko'rib chiqib, "Publish" bosing. Shundan keyin saytdagi tugmalar yangi fayllarni beradi.

Boshqa joyda saqlansa, saytda `NEXT_PUBLIC_DESKTOP_DOWNLOADS` ni o'sha manzilga qo'ying.

## Imzolash va notarizatsiya

**Mac.** `npm run dist:mac` (`scripts/dist-mac.mjs`) nima borligiga qarab o'zi tanlaydi:

| Nima bor | Natija |
|---|---|
| Sertifikat yo'q | Faqat shu build uchun ("ad hoc") imzo. Yuklab olingan nusxani macOS birinchi marta ochmaydi: System Settings → Privacy & Security → "Open Anyway" |
| "Developer ID Application" sertifikati | Imzolanadi, lekin macOS baribir ogohlantiradi |
| Sertifikat va Apple'ning notarizatsiya kaliti | Imzolanadi, notarizatsiya qilinadi, ogohlantirishsiz ochiladi |

Oxirida skript natijani macOS tekshirgandek tekshiradi; notarizatsiya o'tgan bo'lsa
`Gatekeeper: ... accepted; source=Notarized Developer ID` deb yozadi.

Kerakli narsalar (Apple Developer akkaunti, yiliga $99; iOS ilova uchun ochilgani yetadi):

1. **Sertifikat.** Keychain Access → Certificate Assistant → "Request a Certificate From a
   Certificate Authority…" → faylga saqlang. developer.apple.com → Certificates → "+" →
   **Developer ID Application** → o'sha faylni yuklang, `.cer` ni yuklab olib, ikki marta bosing.
   Buni faqat akkaunt egasi (Account Holder) qila oladi. Shundan keyin shu Mac'da
   `npm run dist:mac` o'zi imzolaydi.
2. **Notarizatsiya kaliti.** App Store Connect → Users and Access → Integrations →
   App Store Connect API → yangi kalit (Developer roli yetadi). `.p8` fayl bir marta yuklab
   olinadi; Key ID va Issuer ID shu sahifada.
3. **Shu Mac'da notarizatsiya.** Kalitni bir marta saqlab qo'ying, keyin profil nomi bilan yig'ing:

   ```bash
   xcrun notarytool store-credentials mback --key ~/AuthKey_XXXX.p8 --key-id XXXX --issuer <Issuer ID>
   APPLE_KEYCHAIN_PROFILE=mback npm run dist:mac
   ```

4. **GitHub'da.** Keychain Access → My Certificates → "Developer ID Application: …" → Export →
   `.p12` (parol qo'ying). Repo → Settings → Secrets and variables → Actions:

   | Secret | Qiymati |
   |---|---|
   | `MAC_CERTIFICATE_P12` | `.p12` fayl base64'da: `base64 -i sertifikat.p12 \| pbcopy` |
   | `MAC_CERTIFICATE_PASSWORD` | `.p12` ga qo'yilgan parol |
   | `APPLE_API_KEY_P8` | `.p8` faylning matni (`-----BEGIN PRIVATE KEY-----` bilan birga) |
   | `APPLE_API_KEY_ID` | Key ID |
   | `APPLE_API_ISSUER` | Issuer ID |

   Secret'lar bo'lmasa GitHub avvalgidek ad hoc yig'adi. `.p12` va `.p8` fayllarni repoga qo'shmang.

**Windows.** Saytdagi o'rnatuvchi (`.exe`) imzolanmagan: "Windows protected your PC" chiqadi
(More info → Run anyway). Ogohlantirishsiz yo'l — Microsoft Store: paketni Store o'zi imzolaydi.

1. **Paket.** GitHub → Actions → Installers → yig'ilishning `store-package` artefakti
   (`Mback-windows-store.appx`). U imzolanmagan va o'zi o'rnatilmaydi: faqat Store uchun.
2. **Yuborish.** Partner Center → Apps and games → Mback → Start submission → Packages ga
   shu faylni yuklang.
3. **Versiya.** Store birinchi raqami 0 bo'lgan versiyani olmaydi (`0.1.1` yo'q, `1.0.0` bo'ladi),
   va har yuborishda versiya oldingisidan katta bo'lishi kerak.

Paketning Store'dagi nomi va nashriyotchisi `electron-builder.yml` dagi `appx` da: ular
Partner Center → Mback → Product identity dagi qiymatlar bilan bir xil bo'lishi shart.
Store sahifasi: `https://apps.microsoft.com/detail/9N5RJ66QLM9Z`.

Avtomatik yangilanish hali yo'q: yangi qobiq chiqsa, foydalanuvchi qayta yuklab oladi.
Sayt o'zgarishlari bunga bog'liq emas.

## Tuzilishi

- `src/main.js` — oynalar, havolalar, ruxsatlar, eslab qolish
- `src/rules.js` — nima ilovada qoladi, nima tashqariga chiqadi (Electron'siz, testlanadi)
- `src/menu.js` — menyular uch tilda
- `src/offline.html` — internet yo'q paytdagi sahifa
- `build/` — belgilar (`icon.svg` manba; `appx/` — Microsoft Store paketi uchun)
- `scripts/dist-mac.mjs` — Mac o'rnatuvchilari: sertifikat bo'lsa imzolab, notarizatsiya qiladi
