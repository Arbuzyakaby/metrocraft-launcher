# MetroCraft Launcher

<div align="center">

**Современный Minecraft-лаунчер в стиле Metro UI с живыми 3D-плитками, 14 темами оформления, мастером первоначальной настройки и расширенным центром настроек.**

[![Version](https://img.shields.io/badge/version-1.1.0-00ABA9?style=for-the-badge)](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest)
[![Electron](https://img.shields.io/badge/Electron-36-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

[**Скачать установщик (Setup.exe)**](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest) · [**Скачать портативную версию (Portable.exe)**](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest)

</div>

---

## Что нового в 1.1

- **Мастер первоначальной настройки (Onboarding)** — пошаговая настройка профиля, темы, папки `.minecraft`, сканирования сборок и ОЗУ при первом запуске.
- **Только реальные сборки** — убраны все моковые сборки; добавлен нативный сканер `.minecraft/versions` для автоматического обнаружения реальных установок (Vanilla, Fabric, Forge, NeoForge, Quilt).
- **Улучшенная читаемость и перенос строк** — адаптивный контрастный текст на ярких акцентах (включая *Киберпанк Неон*, *Frutiger Aero*, *Арт-Деко*), подложка-градиент для подписей плиток и аккуратный 2-строчный перенос без обрезки слов.
- **Установочная и портативная сборки** — готовые `MetroCraft-Launcher-1.1.0-Setup.exe` и `MetroCraft-Launcher-1.1.0-Portable.exe` в [Releases](https://github.com/Arbuzyakaby/metrocraft-launcher/releases/latest).

## Ключевые возможности

- **14 уникальных тем с векторными SVG-иконками** — классические Metro-темы и нестандартные стили (*Киберпанк Неон*, *Frutiger Aero*, *Инженерный Чертёж*, *Голограмма Призма*, *Арт-Деко Золото*, *Терминал ЭЛТ 1984*, *Матрица Фосфор*, *Синтвейв Закат*, *Обсидиан и Лава*, *Арктический Лёд*, *Сакура Вейпор*, *Глубинный Энд*).
- **Живые 3D-плитки с переворотом** — автоматический и ручной 3D-переворот по осям `Y` и `X`, слайд и шторка (`Peek`), настраиваемая обратная сторона каждой плитки.
- **Полная настраиваемость каждой плитки** — ПКМ по любой плитке открывает панель действий: переворот, размер (`1×1`, `2×1`, `1×2`, `2×2`), анимация, стиль поверхности (`solid`, `gradient`, `glass`, `neon`, `outline`), 20 цветов + свой HEX, прозрачность и заметка на обороте.
- **Центр настроек (7 разделов, 45+ параметров)** — темы и узоры, плитки, Java/RAM/GC и Aikar's Flags, графика, сеть и прокси, синтезированные звуки Metro UI, экспорт/импорт конфигурации в JSON.

---

## Скриншоты

### Новое в 1.1: Мастер настройки и чистый экран «Пуск»
| Первоначальная настройка (1.1) | Экран «Пуск» (только реальные сборки + перенос строк) |
| :---: | :---: |
| ![Первоначальная настройка](docs/screenshots/v1_1_onboarding.png) | ![Экран Пуск 1.1](docs/screenshots/v1_1_start.png) |

### Сравнение: До (Alpha 0.1) и После (Global Update)
| До (Alpha 0.1) | После (Global Update) |
| :---: | :---: |
| ![Настройки До](docs/screenshots/before_2_settings.png) | ![Центр настроек После](docs/screenshots/after_2_settings.png) |
| ![ПКМ по плитке До](docs/screenshots/before_3_tile_action.png) | ![3D-переворот и Киберпанк После](docs/screenshots/after_3_tile_action.png) |

---

## Сборка и запуск из исходников

```bash
git clone https://github.com/Arbuzyakaby/metrocraft-launcher.git
cd metrocraft-launcher
npm install

# Режим разработки (Electron + Vite)
npm run electron:dev

# Сборка установщика (Setup.exe) и портативной версии (Portable.exe)
npm run dist:all
```

Готовые сборки появятся в папке `release/`:
- `MetroCraft-Launcher-1.1.0-Setup.exe` — установочная версия (NSIS)
- `MetroCraft-Launcher-1.1.0-Portable.exe` — портативная версия (запуск без установки)
