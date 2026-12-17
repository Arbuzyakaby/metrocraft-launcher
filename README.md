# MetroCraft Launcher

<div align="center">

**Современный Minecraft-лаунчер в стиле Metro UI с живыми 3D-плитками, 14 темами оформления и расширенным центром настроек.**

[![Version](https://img.shields.io/badge/version-1.0.0-00ABA9?style=for-the-badge)](https://github.com/Arbuzyakaby/metrocraft-launcher)
[![Electron](https://img.shields.io/badge/Electron-36-47848F?style=for-the-badge&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)

</div>

---

## Возможности

- **14 уникальных тем с векторными SVG-иконками** — классические Metro-темы и нестандартные стили (*Киберпанк Неон*, *Frutiger Aero*, *Инженерный Чертёж*, *Голограмма Призма*, *Арт-Деко Золото*, *Терминал ЭЛТ 1984*, *Матрица Фосфор*, *Синтвейв Закат*, *Обсидиан и Лава*, *Арктический Лёд*, *Сакура Вейпор*, *Глубинный Энд*).
- **Живые 3D-плитки с переворотом** — автоматический и ручной 3D-переворот по горизонтальной (`Y`) и вертикальной (`X`) осям, режим слайда и шторки (`Peek`), а также настраиваемая обратная сторона каждой плитки.
- **Полная настраиваемость каждой плитки** — клик ПКМ по любой плитке открывает панель действий: переворот, размер (`1×1`, `2×1`, `1×2`, `2×2`), анимация, стиль поверхности (`solid`, `gradient`, `glass`, `neon`, `outline`), цвет (20 цветов + свой HEX), прозрачность, заметка на обороте и скрытие.
- **Центр настроек (7 разделов, 45+ параметров)** — темы и узоры, поведение плиток, Java/RAM/GC и флаги Aikar, графика и окно игры, сеть и прокси, синтезированные звуки интерфейса, экспорт и импорт конфигурации в JSON.
- **Интеграции** — манифест версий Mojang, Fabric Meta API, каталог Modrinth (моды, шейдеры, ресурспаки), мониторинг Minecraft-серверов и новости с `ru.minecraft.wiki`.

---

## Сравнение: До и После (Global Update 1.0)

### 1. Экран «Пуск»
| До (Alpha 0.1) | После (1.0 Global Update) |
| :---: | :---: |
| ![Экран Пуск До](docs/screenshots/before_1_start.png) | ![Экран Пуск После](docs/screenshots/after_1_start.png) |

### 2. Настройки и галерея тем
| До (Alpha 0.1) | После (1.0 Global Update) |
| :---: | :---: |
| ![Настройки До](docs/screenshots/before_2_settings.png) | ![Центр настроек После](docs/screenshots/after_2_settings.png) |

### 3. Настройка плиток, нестандартные темы и 3D-переворот
| До (Alpha 0.1) | После (Киберпанк Неон + 3D-переворот) |
| :---: | :---: |
| ![ПКМ по плитке До](docs/screenshots/before_3_tile_action.png) | ![3D-переворот и Киберпанк После](docs/screenshots/after_3_tile_action.png) |

---

## Быстрый старт

```bash
# 1. Клонируйте репозиторий
git clone https://github.com/Arbuzyakaby/metrocraft-launcher.git
cd metrocraft-launcher

# 2. Установите зависимости
npm install

# 3. Запустите в режиме разработки (Electron + Vite)
npm run electron:dev

# Или соберите и запустите продакшн-версию
npm run electron:start
```

## Стек технологий

- **Desktop:** Electron 36 (Context Isolation, Sandbox, IPC Bridge)
- **Frontend:** React 19, TypeScript 5.8, Vite 6
- **UI & Icons:** Pure CSS Metro Grid + 3D Transforms, Lucide React, кастомные SVG-иконки тем и блоков
- **Audio:** Web Audio API (синтезированные звуки без внешних аудиофайлов)
