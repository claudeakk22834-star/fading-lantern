<img src="icon.png" width="96" alt="Угасающий Фонарь">

# Угасающий Фонарь

Пиксельная RPG о свете и тьме. Фонарь здесь — и обзор, и магия, и защита: Искра, Вспышка и Луч света тратят его масло, а когда свет кончается, из темноты приходят тени.

*Fading Lantern — a pixel-art action RPG about light and darkness, made with plain HTML5 Canvas and WebAudio: no engine, no libraries, no build step. The game text is in Russian. License: MIT ([LICENSE](LICENSE)).*

## Скриншоты

| | |
|:---:|:---:|
| <img src="screenshots/01-menu.png" width="420" alt="Главное меню"><br>Главное меню | <img src="screenshots/02-city.png" width="420" alt="Аркхольм"><br>Древний город Аркхольм |
| <img src="screenshots/03-forest.png" width="420" alt="Бой в лесу"><br>Искра против слизней в Шепчущем лесу | <img src="screenshots/04-cave.png" width="420" alt="Пещера"><br>Пещера: без света тени неуязвимы |
| <img src="screenshots/05-graveyard.png" width="420" alt="Кладбище"><br>Кладбище Блуждающих Огней | <img src="screenshots/06-inventory.png" width="420" alt="Сумка героя"><br>Сумка героя и снаряжение |

## Как играть

- **В браузере:** скачай репозиторий и открой `index.html`. Интернет не нужен, сохранения хранятся в браузере.
- **Android:** готовый `.apk` — в разделе [Releases](../../releases). Он подписан отладочным ключом: при установке разреши «неизвестные источники».
- **Управление:** WASD — ходьба, J — удар, K — Искра, L — Вспышка, Пробел — рывок, E — действие, I — сумка, M — карта, Esc — пауза. На телефоне — джойстик и кнопки на экране, держи телефон горизонтально.

## Что внутри

| Файл или папка | Что это |
|----------------|---------|
| `index.html` | Страница игры: холст и подключение скриптов |
| `js/` | Вся игра: ядро, мир и локации, бой, враги и боссы, интерфейс, музыка и звуки (синтезируются в коде) |
| `assets/` | Шрифт, иконки предметов, монстры и эффекты |
| `icon.png`, `favicon.png` | Иконка игры |
| `LICENSE`, `LICENSE.ru.md`, `THIRD_PARTY_NOTICES.md` | Лицензия MIT (английский текст и перевод) и лицензия шрифта |
| `screenshots/` | Скриншоты для этого описания |

Номер версии — `GAME_VERSION` в `js/core.js`.

## Лицензия

Код, графика, музыка и звуки — [MIT](LICENSE), © 2026 heavencas1le. Перевод лицензии на русский — [LICENSE.ru.md](LICENSE.ru.md) (юридическую силу имеет английский текст). Шрифт Press Start 2P — SIL Open Font License 1.1, см. [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). В самой игре лицензии открываются в Настройках → «Лицензии».
