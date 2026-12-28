# Mback Desktop

Mback kompyuter uchun: **Mback View** va **Mback Cashback** o'z oynasida, Mac va Windows'da.

Bu yupqa qobiq (Electron): oyna ichida `https://www.mback.uz` ochiladi. Sayt kodi bu yerda
saqlanmaydi, shuning uchun sayt deploy qilinsa ilova ham yangilanadi — foydalanuvchi qayta
yuklab olmaydi. Yangi versiya faqat qobiqning o'zi o'zgarganda chiqariladi.

## Nima qiladi

- **Ochilish.** Birinchi marta `/view` ochiladi, keyin oxirgi ochilgan sahifa. Sahifa endi yo'q
  bo'lsa (404) bosh sahifaga o'tadi. Oyna joyi va o'lchami eslab qolinadi.
- **Bir nechta oyna.** `Cmd/Ctrl+N` — ikkinchi monitor uchun yana bir oyna.
- **Havolalar.** Saytning o'z sahifalari ilovada qoladi; boshqa hamma havola (Telegram bot orqali
  kirish, kanal, birjalar) kompyuterning brauzerida yoki Telegram'ida ochiladi.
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
npm run icons      # build/icon.svg dan belgilarni qayta chizish (Chrome kerak)
```

Sozlamalar `electron-builder.yml` da. Versiya `package.json` dagi `version`.

GitHub'da ham yig'iladi (`.github/workflows/installers.yml`): Actions'dan qo'lda, yoki `v0.1.0`
kabi teg push qilinganda — shunda o'rnatuvchilar qoralama (draft) release'ga qo'yiladi.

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

## Imzo: hozircha yo'q

O'rnatuvchilar imzolanmagan, shuning uchun birinchi ochishda ogohlantirish chiqadi:

- **Mac.** Ilova faqat shu build uchun ("ad hoc") imzolangan. Yuklab olingan nusxani macOS
  birinchi marta ochmaydi: System Settings → Privacy & Security → pastda "Open Anyway".
  Ogohlantirishsiz bo'lishi uchun Apple Developer akkaunti (yiliga $99) va notarizatsiya kerak:
  `electron-builder.yml` da `identity` ni olib tashlab, `hardenedRuntime: true` qilinadi.
- **Windows.** "Windows protected your PC" chiqadi: More info → Run anyway. Ogohlantirishsiz
  bo'lishi uchun kod imzolash sertifikati kerak.

Imzo bo'lmaguncha avtomatik yangilanish ham yo'q (macOS imzosiz ilovani yangilamaydi): yangi
qobiq chiqsa, foydalanuvchi qayta yuklab oladi. Sayt o'zgarishlari bunga bog'liq emas.

## Tuzilishi

- `src/main.js` — oynalar, havolalar, ruxsatlar, eslab qolish
- `src/rules.js` — nima ilovada qoladi, nima tashqariga chiqadi (Electron'siz, testlanadi)
- `src/menu.js` — menyular uch tilda
- `src/offline.html` — internet yo'q paytdagi sahifa
- `build/` — belgilar (`icon.svg` manba)
