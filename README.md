# MetroCraft Launcher 2.0 — Rust Edition

<div align="center">

**Глобальное обновление 2.0: нативный движок на Rust + Tauri v2, кардинально переработанный интерфейс Metro 2.0, 16 обновлённых тем оформления, палитра команд (`Ctrl+K`), живая телеметрия ПК и полная адаптация под 2K (2560×1440) / 4K HiDPI экраны.**

[![Version](https://img.shields.io/badge/version-2.0.0-F46623?style=for-the-badge)](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest)
[![Rust](https://img.shields.io/badge/Rust-Tauri%20v2-DE5A22?style=for-the-badge&logo=rust&logoColor=white)](https://tauri.app/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[**Скачать установщик (Setup.exe)**](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest) · [**Скачать портативную версию (Portable.exe)**](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest)

</div>

---

## Что нового в глобальном обновлении 2.0

- **Переписано на Rust (Tauri v2)** — отказ от тяжёлого Electron в пользу нативного асинхронного бэкенда на Rust (`tokio`, `reqwest`, `sysinfo`). Мгновенный запуск, минимальное потребление ОЗУ, нативный SLP 1.7+ пинг серверов, потоковая загрузка модов с прогресс-баром, автопоиск всех установленных JDK и потоковые логи JVM.
- **Кардинальный редизайн интерфейса Metro 2.0** — левая акриловая панель навигации (Navigation Rail) со сворачиванием (`Ctrl+B`), верхний **Hero Quick-Play Banner** с мгновенным запуском активной сборки, живой индикатор загрузки CPU/RAM от Rust `sysinfo`, подсветка курсора **Fluent Reveal** на плитках и быстрый переключатель тем в шапке.
- **Переработка всех 14 тем + 2 новые (итого 16 тем)** — каждая тема получила многослойный `Ambient Mesh` градиент, индивидуальные карточки, свечения и спецэффекты. Добавлены две новые фирменные темы: **Ржавый Металл · Rust** и **Северное Сияние (Nordic Aurora)**.
- **Корректная адаптация под 2K (2560×1440) и 4K HiDPI** — автоматическое определение разрешения и DPR, чёткое масштабирование без размытия, 4–5 рядов плиток на 2K/4K мониторах, профили плотности интерфейса (`Авто`, `Компактный`, `1080p`, `2K QHD`, `4K UHD`) и оптимальная ширина контента.
- **Расширенный Центр настроек (9 разделов, 65+ параметров)** — новые разделы **«Экран и 2K / HiDPI»** и **«Управление и автоматизация»**, профили производительности в 1 клик (*Киберспорт FPS*, *Баланс*, *Шейдеры 2K*, *Эконом*), сканер JDK, настройка скорости прокрутки колёсиком и Pre/Post-Launch хуки.
- **Палитра команд (`Ctrl+K`)** — мгновенный поиск и запуск сборок, переключение любой из 16 тем и вызов действий с клавиатуры.

---

## Сборка и запуск из исходников

Требования: **Node.js 22+**, **Rust (stable)** и системные зависимости Tauri v2.

```bash
git clone https://github.com/Arbuzyakaby/metrocraft-launcher.git
cd metrocraft-launcher
npm install

# Режим разработки (Rust + Tauri v2 + Vite)
npm run tauri:dev

# Проверка типов и юнит-тесты Rust
npm run typecheck
npm run rust:test

# Релизная сборка (NSIS Setup + Portable)
npm run tauri:build
```
