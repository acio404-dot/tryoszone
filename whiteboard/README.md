# Черновик для пробника TR-YOS Zone

Белый лист вокруг задания. Ученик пишет и чертит на нём пальцем, стилусом или мышью.
У каждого задания свой лист: при переходе к следующему заданию открывается чистый лист,
а при возврате назад появляется всё, что ученик уже записал.

- `tryos-whiteboard.js` — сам инструмент, без зависимостей (один файл, ≈ 57 КБ без сжатия).
- `demo.html` — пример экрана пробника: задание в карточке, вокруг лист.

## Что умеет

| Инструмент | Клавиша | Что делает |
|---|---|---|
| Рука | H или зажатый пробел | двигает лист |
| Ручка | P | пишет; у стилуса учитывается сила нажима |
| Маркер | M | полупрозрачное выделение (5 цветов маркера) |
| Ластик | E | стирает целый штрих или фигуру, которой коснулся |
| Фигуры | S, L, A, R, O | линия, стрелка, прямоугольник, окружность, треугольник, прямоугольный треугольник, оси координат |
| Текст | T | нажать на лист и печатать; нажать на готовый текст, чтобы исправить |

- 5 цветов, 3 толщины, отмена/повтор (Ctrl+Z / Ctrl+Shift+Z), очистка листа с подтверждением и кнопкой «Вернуть».
- Фон листа: чистый, клетка или точки.
- Масштаб двумя пальцами или Ctrl + колесо мыши. Лист бесконечный, кнопка «100%» возвращает к началу.
- С Shift линии идут под углом кратным 15°, а прямоугольник и окружность получаются ровными.
  Почти горизонтальные и вертикальные линии выпрямляются сами, даже без Shift.
- **Стилус и ладонь.** Когда инструмент замечает стилус (Apple Pencil и т.п.), рисует только стилус,
  а пальцем двигается лист, так что ладонь на экране не оставляет следов. Переключается кнопкой «Палец: …».
- Листы сохраняются в `localStorage` браузера и переживают перезагрузку страницы.

## Как вставить на сайт

```html
<div id="board" style="position:relative; height:100vh">
  <!-- сюда можно положить карточку с заданием: position:absolute; z-index:10 -->
</div>

<script src="/whiteboard/tryos-whiteboard.js"></script>
<script>
  const pad = TryosWhiteboard.create({
    container: document.getElementById('board'),
    storageKey: 'tryos-probnik-7',  // своё имя для каждого пробника
    sheet: 'q1'                      // лист первого задания
  });

  // при переключении задания:
  pad.setSheet('q' + number);
</script>
```

Контейнер должен иметь размер: лист заполняет его целиком. Панель инструментов появляется внизу контейнера.
Если карточка задания лежит внутри контейнера, дайте ей `position:absolute` (или `relative`) и `z-index` от 1 до 29.

### Next.js / React

```jsx
'use client';
import { useEffect, useRef } from 'react';
import Script from 'next/script';

export default function Probnik({ examId, index, children }) {
  const boxRef = useRef(null);
  const padRef = useRef(null);

  const init = () => {
    if (padRef.current || !window.TryosWhiteboard) return;
    padRef.current = window.TryosWhiteboard.create({
      container: boxRef.current,
      storageKey: `tryos-${examId}`,
      sheet: `q${index + 1}`,
    });
  };

  useEffect(() => {
    init();
    return () => { padRef.current?.destroy(); padRef.current = null; };
  }, [examId]);

  useEffect(() => { padRef.current?.setSheet(`q${index + 1}`); }, [index]);

  return (
    <>
      <Script src="/whiteboard/tryos-whiteboard.js" onReady={init} />
      <div ref={boxRef} style={{ position: 'relative', height: 'calc(100vh - 56px)' }}>
        {children /* карточка задания */}
      </div>
    </>
  );
}
```

Файл `tryos-whiteboard.js` положите в папку `public/whiteboard/`.

## Настройки `create()`

| Параметр | По умолчанию | Описание |
|---|---|---|
| `container` | — | элемент, который станет листом (обязательно) |
| `storageKey` | `'tryos-whiteboard'` | префикс для сохранения; разный для разных пробников |
| `sheet` | `'default'` | лист, который открыть сразу |
| `textFont` | системный шрифт | шрифт для инструмента «Текст», например `'"Caveat", cursive'` |
| `onChange(sheetId, data)` | — | вызывается через ~0,4 с после изменений; можно отправлять `data` на сервер |
| `storage` | `localStorage` | `false` — не сохранять в браузере; или свой объект `{ load(key), save(key, value), remove(key) }` |
| `shortcuts` | `true` | горячие клавиши |

## Методы

| Метод | Что делает |
|---|---|
| `setSheet(id)` | открыть лист задания (создаётся при первом открытии) |
| `hasContent(id)` | есть ли записи на листе, например чтобы отметить задание в навигации |
| `exportData(id?)` / `importData(id, data)` | получить или загрузить лист как JSON (для сохранения на сервере) |
| `exportPNG(id?)` | картинка листа (data URL), например чтобы учитель посмотрел решение |
| `clearSheet(id?)` | очистить лист |
| `clearAll()` | удалить все листы этого пробника (при повторном прохождении) |
| `undo()`, `redo()`, `setTool(name)`, `resetView()` | управление из своего кода |
| `destroy()` | убрать инструмент со страницы |
