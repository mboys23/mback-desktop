// @ts-check
import { Menu } from "electron";

// The menus, in the site's three languages. Their shortcuts are the ones a
// browser keeps for itself, so none of them is one the chart uses.

/** @typedef {"uz" | "ru" | "en"} Lang */

const TEXTS = {
  uz: {
    about: "Mback haqida",
    hide: "Mback’ni yashirish",
    hideOthers: "Boshqalarini yashirish",
    showAll: "Hammasini ko‘rsatish",
    quit: "Mback’dan chiqish",
    file: "Fayl",
    newWindow: "Yangi oyna",
    closeWindow: "Oynani yopish",
    edit: "Tahrirlash",
    undo: "Bekor qilish",
    redo: "Qaytarish",
    cut: "Kesish",
    copy: "Nusxa olish",
    paste: "Qo‘yish",
    selectAll: "Hammasini belgilash",
    view: "Ko‘rinish",
    reload: "Qayta yuklash",
    actualSize: "Asl o‘lcham",
    zoomIn: "Kattalashtirish",
    zoomOut: "Kichiklashtirish",
    fullScreen: "To‘liq ekran",
    go: "O‘tish",
    back: "Orqaga",
    forward: "Oldinga",
    window: "Oyna",
    minimize: "Yig‘ish",
    zoom: "Kattalashtirish",
    front: "Hammasini oldinga chiqarish",
    help: "Yordam",
    site: "Mback sayti",
    channel: "Telegram kanal",
    support: "Yordam xizmati",
  },
  ru: {
    about: "О программе Mback",
    hide: "Скрыть Mback",
    hideOthers: "Скрыть остальные",
    showAll: "Показать все",
    quit: "Завершить Mback",
    file: "Файл",
    newWindow: "Новое окно",
    closeWindow: "Закрыть окно",
    edit: "Правка",
    undo: "Отменить",
    redo: "Повторить",
    cut: "Вырезать",
    copy: "Скопировать",
    paste: "Вставить",
    selectAll: "Выбрать все",
    view: "Вид",
    reload: "Обновить",
    actualSize: "Фактический размер",
    zoomIn: "Увеличить",
    zoomOut: "Уменьшить",
    fullScreen: "Полноэкранный режим",
    go: "Переход",
    back: "Назад",
    forward: "Вперёд",
    window: "Окно",
    minimize: "Свернуть",
    zoom: "Изменить масштаб",
    front: "Все окна — на передний план",
    help: "Справка",
    site: "Сайт Mback",
    channel: "Telegram-канал",
    support: "Поддержка",
  },
  en: {
    about: "About Mback",
    hide: "Hide Mback",
    hideOthers: "Hide Others",
    showAll: "Show All",
    quit: "Quit Mback",
    file: "File",
    newWindow: "New Window",
    closeWindow: "Close Window",
    edit: "Edit",
    undo: "Undo",
    redo: "Redo",
    cut: "Cut",
    copy: "Copy",
    paste: "Paste",
    selectAll: "Select All",
    view: "View",
    reload: "Reload",
    actualSize: "Actual Size",
    zoomIn: "Zoom In",
    zoomOut: "Zoom Out",
    fullScreen: "Toggle Full Screen",
    go: "Go",
    back: "Back",
    forward: "Forward",
    window: "Window",
    minimize: "Minimize",
    zoom: "Zoom",
    front: "Bring All to Front",
    help: "Help",
    site: "Mback website",
    channel: "Telegram channel",
    support: "Support",
  },
};

export const LINKS = { site: "https://www.mback.uz", channel: "https://t.me/MBackUZ", support: "https://t.me/mback_support" };

/**
 * @typedef {{
 *   newWindow: () => void;
 *   go: (path: string) => void;
 *   back: () => void;
 *   forward: () => void;
 *   open: (url: string) => void;
 * }} Acts
 */

/**
 * @param {Lang} lang
 * @param {Acts} acts
 * @param {NodeJS.Platform} [platform]
 */
export function buildMenu(lang, acts, platform = process.platform) {
  const t = TEXTS[lang];
  const mac = platform === "darwin";
  /** @type {Electron.MenuItemConstructorOptions[]} */
  const template = [
    ...(mac
      ? /** @type {Electron.MenuItemConstructorOptions[]} */ ([
          {
            label: "Mback",
            submenu: [
              { role: "about", label: t.about },
              { type: "separator" },
              { role: "hide", label: t.hide },
              { role: "hideOthers", label: t.hideOthers },
              { role: "unhide", label: t.showAll },
              { type: "separator" },
              { role: "quit", label: t.quit },
            ],
          },
        ])
      : []),
    {
      label: t.file,
      submenu: [
        { label: t.newWindow, accelerator: "CmdOrCtrl+N", click: acts.newWindow },
        { type: "separator" },
        { role: "close", label: t.closeWindow },
        ...(mac ? [] : /** @type {Electron.MenuItemConstructorOptions[]} */ ([{ role: "quit", label: t.quit }])),
      ],
    },
    {
      label: t.edit,
      submenu: [
        { role: "undo", label: t.undo },
        { role: "redo", label: t.redo },
        { type: "separator" },
        { role: "cut", label: t.cut },
        { role: "copy", label: t.copy },
        { role: "paste", label: t.paste },
        { role: "selectAll", label: t.selectAll },
      ],
    },
    {
      label: t.view,
      submenu: [
        { role: "reload", label: t.reload },
        { type: "separator" },
        { role: "resetZoom", label: t.actualSize },
        { role: "zoomIn", label: t.zoomIn },
        { role: "zoomOut", label: t.zoomOut },
        { type: "separator" },
        { role: "togglefullscreen", label: t.fullScreen },
      ],
    },
    {
      label: t.go,
      submenu: [
        { label: "Mback View", click: () => acts.go("/view") },
        { label: "Mback Cashback", click: () => acts.go("/") },
        { type: "separator" },
        { label: t.back, accelerator: mac ? "Cmd+[" : "Alt+Left", click: acts.back },
        { label: t.forward, accelerator: mac ? "Cmd+]" : "Alt+Right", click: acts.forward },
      ],
    },
    {
      label: t.window,
      submenu: mac
        ? [{ role: "minimize", label: t.minimize }, { role: "zoom", label: t.zoom }, { type: "separator" }, { role: "front", label: t.front }]
        : [{ role: "minimize", label: t.minimize }],
    },
    {
      role: "help",
      label: t.help,
      submenu: [
        { label: t.site, click: () => acts.open(LINKS.site) },
        { label: t.channel, click: () => acts.open(LINKS.channel) },
        { label: t.support, click: () => acts.open(LINKS.support) },
      ],
    },
  ];
  return Menu.buildFromTemplate(template);
}
