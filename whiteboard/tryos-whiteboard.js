/*!
 * TR-YOS Zone · Черновик v1.0
 * Лист для рисования рядом с заданием пробника: ручка, маркер, ластик, фигуры, текст.
 * У каждого задания свой лист (setSheet), листы сохраняются в браузере.
 * Без зависимостей. Работает с мышью, пальцем и стилусом (Apple Pencil, S Pen и т.п.).
 */
(function (global) {
  'use strict';

  const INK = [
    { v: '#1F2937', n: 'Графит' },
    { v: '#2563EB', n: 'Синий' },
    { v: '#DC2626', n: 'Красный' },
    { v: '#15803D', n: 'Зелёный' },
    { v: '#EA580C', n: 'Оранжевый' }
  ];
  const MARK = [
    { v: '#FDE047', n: 'Жёлтый' },
    { v: '#86EFAC', n: 'Зелёный' },
    { v: '#F9A8D4', n: 'Розовый' },
    { v: '#93C5FD', n: 'Голубой' },
    { v: '#FDBA74', n: 'Оранжевый' }
  ];
  // Три размера: тонко / средне / толсто
  const SIZES = { ink: [2, 3.5, 6], hl: [14, 22, 34], text: [20, 28, 40], eraser: [8, 16, 30] };
  const SIZE_NAMES = ['Тонко', 'Средне', 'Толсто'];
  const GRID = 25; // шаг клетки в единицах листа
  const MIN_S = 0.25;
  const MAX_S = 5;
  const HISTORY = 200;
  const PREFS_KEY = 'tryos-whiteboard:prefs';
  const TOOLS = ['hand', 'pen', 'hl', 'eraser', 'shape', 'text'];
  const SHAPES = [
    ['line', 'Линия', 'L'],
    ['arrow', 'Стрелка', 'A'],
    ['rect', 'Прямоугольник', 'R'],
    ['ellipse', 'Окружность', 'O'],
    ['tri', 'Треугольник', ''],
    ['rtri', 'Прямоугольный треугольник', ''],
    ['axes', 'Оси координат', '']
  ];
  const SHAPE_IDS = SHAPES.map(s => s[0]);
  const PAPERS = [['plain', 'Чистый лист'], ['grid', 'Клетка'], ['dots', 'Точки']];

  const svg = d => '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>';
  const ICON = {
    hand: svg('<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>'),
    pen: svg('<path d="M21.17 6.81a2.82 2.82 0 0 0-3.99-3.99L3.84 16.17a2 2 0 0 0-.5.83l-1.32 4.35a.5.5 0 0 0 .62.62l4.35-1.32a2 2 0 0 0 .83-.5z"/><path d="m15 5 4 4"/>'),
    hl: svg('<path d="m9 11-6 6v3h9l3-3"/><path d="m22 12-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4"/>'),
    eraser: svg('<path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/>'),
    text: svg('<path d="M4 7V4h16v3"/><path d="M9 20h6"/><path d="M12 4v16"/>'),
    line: svg('<path d="M5 19 19 5"/>'),
    arrow: svg('<path d="M5 19 19 5"/><path d="M10 5h9v9"/>'),
    rect: svg('<rect x="3.5" y="6" width="17" height="12" rx="1"/>'),
    ellipse: svg('<ellipse cx="12" cy="12" rx="9" ry="7"/>'),
    tri: svg('<path d="M12 4 21 20H3z"/>'),
    rtri: svg('<path d="M4 4v16h16z"/><path d="M4 15h5v5"/>'),
    axes: svg('<path d="M6 21V3"/><path d="M3 18h18"/><path d="m3 6 3-3 3 3"/><path d="m18 15 3 3-3 3"/><path d="M11 17v2M16 17v2M5 13h2M5 8h2" stroke-width="1.5"/>'),
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    trash: svg('<path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>'),
    plain: svg('<rect x="4" y="3" width="16" height="18" rx="2"/>'),
    grid: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M4 9h16M4 15h16M9.3 3v18M14.7 3v18" stroke-width="1.5"/>'),
    dots: svg('<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M9 8.5h.01M15 8.5h.01M9 15.5h.01M15 15.5h.01" stroke-width="3"/>')
  };

  const CSS = `
.twb-root{overflow:hidden;background:#fff;-webkit-tap-highlight-color:transparent}
.twb-canvas{position:absolute;inset:0;z-index:0;display:block;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline:none;cursor:crosshair}
.twb-canvas[data-tool="hand"],.twb-canvas.twb-space{cursor:grab}
.twb-canvas.twb-grabbing{cursor:grabbing}
.twb-canvas[data-tool="text"]{cursor:text}
.twb-canvas[data-tool="eraser"]{cursor:none}
.twb-bar{position:absolute;left:50%;bottom:calc(12px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:4px;box-sizing:border-box;max-width:calc(100% - 24px);padding:6px;overflow-x:auto;scrollbar-width:none;background:#fff;border:1px solid #DCE4EE;border-radius:16px;box-shadow:0 12px 32px -10px rgba(15,35,66,.32),0 2px 6px rgba(15,35,66,.07);font:500 13px/1.2 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1E293B;user-select:none;-webkit-user-select:none;touch-action:pan-x}
.twb-bar::-webkit-scrollbar{display:none}
.twb-group{display:flex;align-items:center;gap:2px;flex:none}
.twb-sep{flex:none;width:1px;align-self:stretch;margin:4px 3px;background:#E2E8F0}
.twb-btn{appearance:none;position:relative;flex:none;display:grid;place-items:center;width:40px;height:40px;padding:0;border:0;border-radius:11px;background:transparent;color:#334155;font:inherit;cursor:pointer}
.twb-btn:hover{background:#F1F5F9}
.twb-btn[aria-pressed="true"]{background:#0F2342;color:#fff}
.twb-btn:disabled{opacity:.32;cursor:default;background:transparent}
.twb-has-menu::after{content:"";position:absolute;right:5px;bottom:5px;border:3px solid transparent;border-right-color:currentColor;border-bottom-color:currentColor;opacity:.55}
.twb-chip{width:auto;padding:0 10px;font-weight:600;font-size:12.5px;white-space:nowrap;font-variant-numeric:tabular-nums}
.twb-danger.twb-confirm{width:auto;padding:0 12px;background:#DC2626;color:#fff;font-weight:600;white-space:nowrap}
.twb-swatch{appearance:none;flex:none;display:grid;place-items:center;width:30px;height:40px;padding:0;border:0;border-radius:10px;background:transparent;cursor:pointer}
.twb-swatch::before{content:"";width:20px;height:20px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(15,35,66,.16)}
.twb-swatch[aria-pressed="true"]::before{box-shadow:0 0 0 2px #fff,0 0 0 4px #0F2342}
.twb-size{width:32px}
.twb-size i{display:block;width:var(--d);height:var(--d);border-radius:50%;background:var(--c,#1F2937)}
.twb-size[aria-pressed="true"]{background:#E8EEF5;color:#334155}
.twb-btn:focus-visible,.twb-swatch:focus-visible,.twb-pop-item:focus-visible,.twb-toast button:focus-visible{outline:2px solid #38B2AC;outline-offset:2px}
.twb-pop{position:absolute;z-index:31;display:grid;gap:2px;min-width:230px;padding:6px;background:#fff;border:1px solid #DCE4EE;border-radius:14px;box-shadow:0 16px 36px -12px rgba(15,35,66,.35);font:500 14px/1.2 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1E293B}
.twb-pop-item{display:flex;align-items:center;gap:10px;padding:8px 10px;border:0;border-radius:9px;background:transparent;color:inherit;font:inherit;text-align:left;cursor:pointer}
.twb-pop-item:hover{background:#F1F5F9}
.twb-pop-item[aria-pressed="true"]{background:#E6FFFA;color:#134E4A}
.twb-pop-item kbd{margin-left:auto;padding:3px 6px;border:1px solid #E2E8F0;border-radius:5px;font:600 11px/1 ui-monospace,SFMono-Regular,Menlo,monospace;color:#64748B}
.twb-toast{position:absolute;left:50%;bottom:calc(74px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:32;display:flex;align-items:center;gap:14px;box-sizing:border-box;width:max-content;max-width:calc(100% - 32px);padding:10px 14px;border-radius:12px;background:#0F2342;color:#fff;font:500 13.5px/1.4 Inter,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 12px 30px -10px rgba(15,35,66,.5)}
.twb-toast button{flex:none;padding:4px 2px;border:0;background:transparent;color:#5EEAD4;font:inherit;font-weight:600;white-space:nowrap;cursor:pointer}
.twb-eraser{position:absolute;z-index:5;pointer-events:none;border:1.5px solid #0F2342;border-radius:50%;background:rgba(255,255,255,.45);transform:translate(-50%,-50%)}
.twb-text{position:absolute;z-index:20;box-sizing:content-box;margin:0;padding:0;border:0;border-radius:2px;outline:none;background:rgba(56,178,172,.07);box-shadow:0 0 0 1px rgba(56,178,172,.75);resize:none;overflow:hidden;white-space:pre;min-width:12px}
.twb-pop[hidden],.twb-toast[hidden],.twb-eraser[hidden],.twb-btn[hidden]{display:none!important}
`;

  function injectCSS() {
    if (document.getElementById('twb-style')) return;
    const s = document.createElement('style');
    s.id = 'twb-style';
    s.textContent = CSS;
    document.head.appendChild(s);
  }

  const localAdapter = {
    load(key) { try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : null; } catch (e) { return null; } },
    save(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); return true; } catch (e) { return false; } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* нет доступа к хранилищу */ } }
  };

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const r1 = v => Math.round(v * 10) / 10;
  const r2 = v => Math.round(v * 100) / 100;
  const pres = e => clamp(e.pressure || 0.5, 0.08, 1);
  const el = (tag, cls) => { const n = document.createElement(tag); if (cls) n.className = cls; return n; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0;
    t = clamp(t, 0, 1);
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function snapShape(t, a, b, force) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (t === 'line' || t === 'arrow') {
      const len = Math.hypot(dx, dy), ang = Math.atan2(dy, dx);
      if (force) {
        const step = Math.PI / 12, s = Math.round(ang / step) * step;
        return [a[0] + Math.cos(s) * len, a[1] + Math.sin(s) * len];
      }
      // без Shift: почти горизонтальная/вертикальная линия выпрямляется сама
      const q = Math.round(ang / (Math.PI / 2)) * (Math.PI / 2);
      if (Math.abs(ang - q) < 0.06) return [a[0] + Math.cos(q) * len, a[1] + Math.sin(q) * len];
      return b;
    }
    if (!force) return b;
    const m = Math.max(Math.abs(dx), Math.abs(dy));
    return [a[0] + (dx < 0 ? -m : m), a[1] + (dy < 0 ? -m : m)];
  }

  function box(it) {
    return {
      x0: Math.min(it.a[0], it.b[0]), y0: Math.min(it.a[1], it.b[1]),
      x1: Math.max(it.a[0], it.b[0]), y1: Math.max(it.a[1], it.b[1])
    };
  }

  function axesOrigin(it) {
    const b = box(it);
    return {
      ox: clamp(Math.round((b.x0 + b.x1) / 2 / GRID) * GRID, b.x0, b.x1),
      oy: clamp(Math.round((b.y0 + b.y1) / 2 / GRID) * GRID, b.y0, b.y1)
    };
  }

  function validItems(d) {
    return d && Array.isArray(d.items) ? d.items.filter(it => it && typeof it.t === 'string') : [];
  }
  function validView(d) {
    const v = d && d.view;
    return v && isFinite(v.x) && isFinite(v.y) && v.s > 0 ? { x: +v.x, y: +v.y, s: clamp(+v.s, MIN_S, MAX_S) } : { x: 0, y: 0, s: 1 };
  }
  const isTyping = n => n && (n.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(n.tagName));

  class Whiteboard {
    constructor(opts) {
      opts = opts || {};
      if (!opts.container) throw new Error('TryosWhiteboard: нужен параметр container');
      injectCSS();
      this.root = opts.container;
      this.ns = opts.storageKey || 'tryos-whiteboard';
      this.store = opts.storage === false ? null : (opts.storage || localAdapter);
      this.onChange = typeof opts.onChange === 'function' ? opts.onChange : null;
      this.font = opts.textFont || 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      this.shortcuts = opts.shortcuts !== false;

      const saved = localAdapter.load(PREFS_KEY) || {};
      this.prefs = Object.assign({ tool: 'pen', shape: 'line', ink: 0, hl: 0, size: 1, paper: 'plain', finger: 'draw', fingerChosen: false }, saved);
      if (!TOOLS.includes(this.prefs.tool)) this.prefs.tool = 'pen';
      if (!SHAPE_IDS.includes(this.prefs.shape)) this.prefs.shape = 'line';
      if (!INK[this.prefs.ink]) this.prefs.ink = 0;
      if (!MARK[this.prefs.hl]) this.prefs.hl = 0;
      if (!SIZES.ink[this.prefs.size]) this.prefs.size = 1;
      if (!PAPERS.some(p => p[0] === this.prefs.paper)) this.prefs.paper = 'plain';

      this.sheets = new Map();
      this.pointers = new Map();
      this.saveTimers = new Map();
      this.bbox = new WeakMap();
      this.gesture = null;
      this.active = null;
      this.editing = null;
      this.dirty = true;
      this.raf = 0;
      this.w = this.h = 0;
      this.dpr = 1;

      this.sheet = this._getSheet(opts.sheet != null ? String(opts.sheet) : 'default');
      this._build();
      this._bind();
    }

    get view() { return this.sheet.view; }
    get sheetId() { return this.sheet.id; }

    /* ---------- публичное API ---------- */

    /** Переключиться на лист задания. Лист создаётся при первом обращении и сохраняется. */
    setSheet(id) {
      id = String(id);
      if (this.sheet && this.sheet.id === id) return this;
      if (this.editing) this._commitText();
      this._cancelGesture();
      this.pointers.clear();
      if (this.saveTimers.has(this.sheet.id)) this._save(this.sheet.id);
      this.sheet = this._getSheet(id);
      this.dirty = true;
      this._draw();
      this._syncHistory();
      this._syncView();
      return this;
    }

    setTool(t) {
      if (SHAPE_IDS.includes(t)) { this.prefs.shape = t; t = 'shape'; }
      if (!TOOLS.includes(t)) return this;
      if (this.editing && t !== 'text') this._commitText();
      this.prefs.tool = t;
      this.canvas.dataset.tool = t;
      if (t !== 'eraser') this.eraserEl.hidden = true;
      this._savePrefs();
      this._syncBar();
      return this;
    }

    undo() {
      if (this.editing) this._commitText();
      const sh = this.sheet;
      if (!sh.undo.length) return this;
      sh.redo.push(sh.items);
      sh.items = sh.undo.pop();
      this.dirty = true;
      this._afterChange();
      return this;
    }

    redo() {
      if (this.editing) this._commitText();
      const sh = this.sheet;
      if (!sh.redo.length) return this;
      sh.undo.push(sh.items);
      sh.items = sh.redo.pop();
      this.dirty = true;
      this._afterChange();
      return this;
    }

    /** Очистить лист (текущий или указанный). На текущем листе можно отменить. */
    clearSheet(id) {
      if (id == null || String(id) === this.sheet.id) {
        if (this.editing) this._commitText();
        if (this.sheet.items.length) this._change(sh => { sh.items = []; });
        return this;
      }
      const sh = this._getSheet(String(id));
      sh.items = []; sh.undo = []; sh.redo = [];
      this._save(sh.id);
      return this;
    }

    /** Удалить все листы этого пробника (например, при повторном прохождении). */
    clearAll() {
      if (this.editing) this._commitText();
      const ids = new Set(this._index().concat([...this.sheets.keys()]));
      for (const t of this.saveTimers.values()) clearTimeout(t);
      this.saveTimers.clear();
      if (this.store) {
        ids.forEach(id => this.store.remove(this._key(id)));
        this.store.remove(this.ns + '::sheets');
      }
      const cur = this.sheet.id;
      this.sheets.clear();
      this.sheet = this._getSheet(cur);
      this.dirty = true;
      this._draw();
      this._syncHistory();
      this._syncView();
      return this;
    }

    hasContent(id) {
      id = id == null ? this.sheet.id : String(id);
      const sh = this.sheets.get(id);
      if (sh) return sh.items.length > 0;
      const d = this.store ? this.store.load(this._key(id)) : null;
      return validItems(d).length > 0;
    }

    /** Данные листа (JSON) — например, чтобы сохранить на сервере. */
    exportData(id) {
      const sh = id == null ? this.sheet : this._getSheet(String(id));
      return JSON.parse(JSON.stringify({ v: 1, items: sh.items, view: sh.view }));
    }

    /** Загрузить данные в лист (например, с сервера). Заменяет содержимое листа. */
    importData(id, data) {
      id = String(id);
      if (this.editing && this.sheet.id === id) this._commitText();
      const sh = this._getSheet(id);
      sh.items = validItems(data).map(it => Object.assign({}, it));
      sh.view = validView(data);
      sh.undo = []; sh.redo = [];
      this._save(id);
      if (sh === this.sheet) { this.dirty = true; this._draw(); this._syncHistory(); this._syncView(); }
      return this;
    }

    /** PNG-картинка листа (только область с записями). Возвращает data URL или null для пустого листа. */
    exportPNG(id, opts) {
      opts = opts || {};
      const sh = id == null ? this.sheet : this._getSheet(String(id));
      if (!sh.items.length) return null;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const it of sh.items) {
        const b = this._bboxOf(it);
        x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]);
      }
      const pad = opts.padding != null ? opts.padding : 24, sc = opts.scale || 2;
      const c = el('canvas');
      c.width = Math.ceil((x1 - x0 + pad * 2) * sc);
      c.height = Math.ceil((y1 - y0 + pad * 2) * sc);
      const ctx = c.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.setTransform(sc, 0, 0, sc, (pad - x0) * sc, (pad - y0) * sc);
      for (const it of sh.items) this._drawItem(ctx, it);
      return c.toDataURL('image/png');
    }

    resetView() { this._setView(0, 0, 1); return this; }

    destroy() {
      this._flush();
      cancelAnimationFrame(this.raf);
      clearTimeout(this.toastTimer);
      clearTimeout(this.clearTimer);
      window.removeEventListener('keydown', this._onKeyDown);
      window.removeEventListener('keyup', this._onKeyUp);
      window.removeEventListener('pagehide', this._onHide);
      window.removeEventListener('blur', this._onBlur);
      document.removeEventListener('visibilitychange', this._onVis);
      document.removeEventListener('pointerdown', this._onDocDown, true);
      if (this.ro) this.ro.disconnect();
      if (this.editing) this.editing.ta.remove();
      [this.canvas, this.bar, this.pop, this.toastEl, this.eraserEl].forEach(n => n.remove());
      this.root.classList.remove('twb-root');
    }

    /* ---------- листы и сохранение ---------- */

    _key(id) { return this.ns + ':' + id; }

    _getSheet(id) {
      let sh = this.sheets.get(id);
      if (sh) return sh;
      const d = this.store ? this.store.load(this._key(id)) : null;
      sh = { id, items: validItems(d), view: validView(d), undo: [], redo: [] };
      this.sheets.set(id, sh);
      return sh;
    }

    _index() {
      const v = this.store ? this.store.load(this.ns + '::sheets') : null;
      return Array.isArray(v) ? v : [];
    }

    _scheduleSave(id) {
      id = id || this.sheet.id;
      clearTimeout(this.saveTimers.get(id));
      this.saveTimers.set(id, setTimeout(() => this._save(id), 400));
    }

    _save(id) {
      clearTimeout(this.saveTimers.get(id));
      this.saveTimers.delete(id);
      const sh = this.sheets.get(id);
      if (!sh) return;
      const data = { v: 1, items: sh.items, view: sh.view };
      if (this.store) {
        const ok = this.store.save(this._key(id), data);
        if (ok === false && !this._warned) {
          this._warned = true;
          this._toast('Браузер не сохранил лист: закончилось место. Очистите старые листы.');
        }
        const idx = this._index();
        if (!idx.includes(id)) { idx.push(id); this.store.save(this.ns + '::sheets', idx); }
      }
      if (this.onChange) {
        try { this.onChange(id, JSON.parse(JSON.stringify(data))); } catch (e) { console.error(e); }
      }
    }

    _flush() { [...this.saveTimers.keys()].forEach(id => this._save(id)); }

    _savePrefs() { localAdapter.save(PREFS_KEY, this.prefs); }

    _change(fn, appended) {
      const sh = this.sheet;
      sh.undo.push(sh.items.slice());
      if (sh.undo.length > HISTORY) sh.undo.shift();
      sh.redo.length = 0;
      fn(sh);
      if (appended && !this.dirty) { this._applyView(this.cctx); this._drawItem(this.cctx, appended); }
      else this.dirty = true;
      this._afterChange();
    }

    _afterChange() {
      this._requestDraw();
      this._scheduleSave();
      this._syncHistory();
    }

    /* ---------- интерфейс ---------- */

    _build() {
      const r = this.root;
      r.classList.add('twb-root');
      if (getComputedStyle(r).position === 'static') r.style.position = 'relative';

      this.canvas = el('canvas', 'twb-canvas');
      this.canvas.tabIndex = -1;
      this.canvas.dataset.tool = this.prefs.tool;
      this.canvas.setAttribute('aria-label', 'Лист для решения');
      this.ctx = this.canvas.getContext('2d');
      this.cache = el('canvas');
      this.cctx = this.cache.getContext('2d');
      this.mctx = el('canvas').getContext('2d');

      this.eraserEl = el('div', 'twb-eraser'); this.eraserEl.hidden = true;
      this.pop = el('div', 'twb-pop'); this.pop.hidden = true; this.pop.setAttribute('role', 'menu');
      this.toastEl = el('div', 'twb-toast'); this.toastEl.hidden = true; this.toastEl.setAttribute('role', 'status');
      this.bar = el('div', 'twb-bar');
      this.bar.setAttribute('role', 'toolbar');
      this.bar.setAttribute('aria-label', 'Инструменты черновика');

      const tb = (tool, label, key, extra) =>
        `<button type="button" class="twb-btn${extra ? ' ' + extra : ''}" data-tool="${tool}" title="${label} (${key})" aria-label="${label}">${ICON[tool === 'shape' ? this.prefs.shape : tool]}</button>`;
      const hasTouch = (navigator.maxTouchPoints || 0) > 0;
      this.bar.innerHTML =
        `<div class="twb-group">
          ${tb('hand', 'Двигать лист', 'H')}
          ${tb('pen', 'Ручка', 'P')}
          ${tb('hl', 'Маркер', 'M')}
          ${tb('eraser', 'Ластик', 'E')}
          ${tb('shape', 'Фигуры', 'S', 'twb-has-menu')}
          ${tb('text', 'Текст', 'T')}
        </div>
        <span class="twb-sep"></span>
        <div class="twb-group" data-role="swatches"></div>
        <div class="twb-group">
          ${[0, 1, 2].map(i => `<button type="button" class="twb-btn twb-size" data-size="${i}" title="${SIZE_NAMES[i]}" aria-label="Толщина: ${SIZE_NAMES[i]}"><i style="--d:${[5, 9, 14][i]}px"></i></button>`).join('')}
        </div>
        <span class="twb-sep"></span>
        <div class="twb-group">
          <button type="button" class="twb-btn" data-act="undo" title="Отменить (Ctrl+Z)" aria-label="Отменить">${ICON.undo}</button>
          <button type="button" class="twb-btn" data-act="redo" title="Повторить (Ctrl+Shift+Z)" aria-label="Повторить">${ICON.redo}</button>
          <button type="button" class="twb-btn" data-act="paper"></button>
          <button type="button" class="twb-btn twb-chip" data-act="finger"${hasTouch ? '' : ' hidden'}></button>
          <button type="button" class="twb-btn twb-chip" data-act="zoom" title="Вернуть масштаб 100% и начало листа" aria-label="Сбросить масштаб"></button>
          <button type="button" class="twb-btn twb-danger" data-act="clear" title="Очистить лист" aria-label="Очистить лист">${ICON.trash}</button>
        </div>`;
      this.swatches = this.bar.querySelector('[data-role="swatches"]');

      r.prepend(this.canvas);
      r.append(this.eraserEl, this.bar, this.pop, this.toastEl);
      this._syncBar();
    }

    _syncBar() {
      const p = this.prefs, hl = p.tool === 'hl';
      this.bar.querySelectorAll('[data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === p.tool)));
      const sb = this.bar.querySelector('[data-tool="shape"]');
      const sn = SHAPES.find(s => s[0] === p.shape);
      sb.innerHTML = ICON[p.shape];
      sb.title = 'Фигуры: ' + sn[1] + ' (S)';

      const pal = hl ? MARK : INK, sel = hl ? p.hl : p.ink;
      if (this._pal !== pal) {
        this._pal = pal;
        this.swatches.innerHTML = pal.map((c, i) =>
          `<button type="button" class="twb-swatch" data-color="${i}" style="--c:${c.v}" title="${c.n}" aria-label="Цвет: ${c.n}"></button>`).join('');
      }
      this.swatches.querySelectorAll('[data-color]').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.color === sel)));
      const col = hl ? MARK[p.hl].v : INK[p.ink].v;
      this.bar.querySelectorAll('[data-size]').forEach(b => {
        b.setAttribute('aria-pressed', String(+b.dataset.size === p.size));
        b.style.setProperty('--c', col);
      });

      const pi = PAPERS.findIndex(x => x[0] === p.paper);
      const pb = this.bar.querySelector('[data-act="paper"]');
      pb.innerHTML = ICON[p.paper];
      pb.title = 'Фон: ' + PAPERS[pi][1] + '. Нажмите, чтобы сменить';
      pb.setAttribute('aria-label', pb.title);

      const fb = this.bar.querySelector('[data-act="finger"]');
      fb.textContent = p.finger === 'pan' ? 'Палец: двигает' : 'Палец: рисует';
      fb.title = p.finger === 'pan'
        ? 'Сейчас пальцем двигается лист, а рисует только стилус. Нажмите, чтобы рисовать пальцем'
        : 'Сейчас пальцем можно рисовать. Нажмите, чтобы пальцем только двигать лист';
      if (this.sawPen) fb.hidden = false;

      this._syncHistory();
      this._syncView();
    }

    _syncHistory() {
      if (!this.bar) return;
      this.bar.querySelector('[data-act="undo"]').disabled = !this.sheet.undo.length;
      this.bar.querySelector('[data-act="redo"]').disabled = !this.sheet.redo.length;
    }

    _syncView() {
      if (!this.bar) return;
      this.bar.querySelector('[data-act="zoom"]').textContent = Math.round(this.view.s * 100) + '%';
    }

    _onBarClick(e) {
      const b = e.target.closest('button');
      if (!b || !this.bar.contains(b)) return;
      const p = this.prefs;
      if (b.dataset.tool) {
        this.setTool(b.dataset.tool);
        if (b.dataset.tool === 'shape') this._toggleShapes(b); else this._closePop();
        return;
      }
      this._closePop();
      if (b.dataset.color != null) {
        if (p.tool === 'hl') p.hl = +b.dataset.color;
        else {
          p.ink = +b.dataset.color;
          if (p.tool === 'hand' || p.tool === 'eraser') p.tool = 'pen';
          this.canvas.dataset.tool = p.tool;
        }
        if (this.editing) { this.editing.draft.c = INK[p.ink].v; this._placeTextarea(); }
        this._savePrefs(); this._syncBar();
        return;
      }
      if (b.dataset.size != null) {
        p.size = +b.dataset.size;
        if (this.editing) { this.editing.draft.size = SIZES.text[p.size]; this._placeTextarea(); }
        this._savePrefs(); this._syncBar();
        return;
      }
      switch (b.dataset.act) {
        case 'undo': this.undo(); break;
        case 'redo': this.redo(); break;
        case 'zoom': this.resetView(); break;
        case 'paper': {
          const i = PAPERS.findIndex(x => x[0] === p.paper);
          p.paper = PAPERS[(i + 1) % PAPERS.length][0];
          this._savePrefs(); this._syncBar();
          this.dirty = true; this._requestDraw();
          break;
        }
        case 'finger':
          p.finger = p.finger === 'pan' ? 'draw' : 'pan';
          p.fingerChosen = true;
          this._savePrefs(); this._syncBar();
          break;
        case 'clear':
          if (!this.sheet.items.length) { this._toast('Лист уже чистый.'); break; }
          if (!b.classList.contains('twb-confirm')) {
            b.classList.add('twb-confirm');
            b.textContent = 'Очистить?';
            clearTimeout(this.clearTimer);
            this.clearTimer = setTimeout(() => this._resetClearBtn(), 3000);
          } else {
            this._resetClearBtn();
            this.clearSheet();
            this._toast('Лист очищен.', 'Вернуть', () => this.undo());
          }
          break;
      }
    }

    _resetClearBtn() {
      clearTimeout(this.clearTimer);
      const b = this.bar.querySelector('[data-act="clear"]');
      b.classList.remove('twb-confirm');
      b.innerHTML = ICON.trash;
    }

    _toggleShapes(btn) {
      if (!this.pop.hidden) { this._closePop(); return; }
      this.pop.innerHTML = SHAPES.map(([id, name, key]) =>
        `<button type="button" role="menuitemradio" class="twb-pop-item" data-shape="${id}" aria-pressed="${id === this.prefs.shape}" aria-checked="${id === this.prefs.shape}">${ICON[id]}<span>${esc(name)}</span>${key ? '<kbd>' + key + '</kbd>' : ''}</button>`).join('');
      this.pop.hidden = false;
      const rr = this.root.getBoundingClientRect(), br = btn.getBoundingClientRect(), pr = this.pop.getBoundingClientRect();
      const left = clamp(br.left - rr.left + br.width / 2 - pr.width / 2, 8, Math.max(8, rr.width - pr.width - 8));
      this.pop.style.left = left + 'px';
      this.pop.style.top = Math.max(8, br.top - rr.top - pr.height - 10) + 'px';
      const cur = this.pop.querySelector('[aria-pressed="true"]');
      if (cur && btn.matches(':focus-visible')) cur.focus();
    }

    _closePop() { this.pop.hidden = true; }

    _toast(msg, label, fn) {
      clearTimeout(this.toastTimer);
      this.toastEl.textContent = '';
      const s = el('span'); s.textContent = msg;
      this.toastEl.appendChild(s);
      if (label) {
        const b = el('button'); b.type = 'button'; b.textContent = label;
        b.addEventListener('click', () => { this.toastEl.hidden = true; fn(); });
        this.toastEl.appendChild(b);
      }
      this.toastEl.hidden = false;
      this.toastTimer = setTimeout(() => { this.toastEl.hidden = true; }, label ? 6000 : 3500);
    }

    /* ---------- события ---------- */

    _bind() {
      const c = this.canvas;
      c.addEventListener('pointerdown', e => this._down(e));
      c.addEventListener('pointermove', e => this._move(e));
      c.addEventListener('pointerup', e => this._up(e, false));
      c.addEventListener('pointercancel', e => this._up(e, true));
      c.addEventListener('pointerleave', e => { if (!this.pointers.has(e.pointerId)) this.eraserEl.hidden = true; });
      c.addEventListener('wheel', e => this._wheel(e), { passive: false });
      c.addEventListener('contextmenu', e => e.preventDefault());
      this.bar.addEventListener('click', e => this._onBarClick(e));
      // во время ввода текста кнопки панели не забирают фокус, поэтому цвет/размер применяются к тексту
      this.bar.addEventListener('pointerdown', e => { if (this.editing) e.preventDefault(); });
      this.pop.addEventListener('click', e => {
        const b = e.target.closest('[data-shape]');
        if (!b) return;
        this.setTool(b.dataset.shape);
        this._closePop();
      });
      this._onDocDown = e => {
        if (!this.pop.hidden && !this.pop.contains(e.target) && !(e.target.closest && e.target.closest('[data-tool="shape"]'))) this._closePop();
      };
      document.addEventListener('pointerdown', this._onDocDown, true);
      this._onKeyDown = e => this._onKey(e, true);
      this._onKeyUp = e => this._onKey(e, false);
      window.addEventListener('keydown', this._onKeyDown);
      window.addEventListener('keyup', this._onKeyUp);
      this._onBlur = () => { this.space = false; this.canvas.classList.remove('twb-space'); };
      window.addEventListener('blur', this._onBlur);
      this._onHide = () => this._flush();
      this._onVis = () => { if (document.visibilityState === 'hidden') this._flush(); };
      window.addEventListener('pagehide', this._onHide);
      document.addEventListener('visibilitychange', this._onVis);
      if (typeof ResizeObserver === 'function') {
        this.ro = new ResizeObserver(() => this._resize());
        this.ro.observe(this.root);
      } else {
        window.addEventListener('resize', () => this._resize());
      }
      if (document.fonts && document.fonts.addEventListener) {
        const refresh = () => { this.bbox = new WeakMap(); this.dirty = true; this._requestDraw(); };
        document.fonts.addEventListener('loadingdone', refresh);
        if (document.fonts.ready) document.fonts.ready.then(refresh);
      }
      this._resize();
    }

    _pos(e) { return { x: e.clientX - this.rect.left, y: e.clientY - this.rect.top }; }
    _toWorld(p) { const v = this.view; return { x: (p.x - v.x) / v.s, y: (p.y - v.y) / v.s }; }

    _down(e) {
      e.preventDefault();
      this._closePop();
      if (this.editing) { this._commitText(); return; }
      try { this.canvas.focus({ preventScroll: true }); } catch (_) { /* старые браузеры */ }
      this.rect = this.canvas.getBoundingClientRect();
      const p = this._pos(e);
      if (e.pointerType === 'pen' && !this.sawPen) this._penDetected();
      this.pointers.set(e.pointerId, { x: p.x, y: p.y, type: e.pointerType });
      try { this.canvas.setPointerCapture(e.pointerId); } catch (_) { /* указатель уже отпущен */ }

      const g0 = this.gesture;
      if (e.pointerType === 'touch') {
        if (g0 && g0.ptype !== 'touch') return; // рисует стилус — касания ладони игнорируем
        if (this._touches().length >= 2) { this._cancelGesture(); this._startPinch(); return; }
      } else if (e.pointerType === 'pen' && g0 && g0.ptype === 'touch') {
        this._cancelGesture(); // стилус важнее пальца
      }
      if (this.gesture) return;

      const tool = this.prefs.tool;
      const pan = tool === 'hand' || e.button === 1 || e.button === 2 || this.space ||
        (e.pointerType === 'touch' && this.prefs.finger === 'pan');
      const g = { id: e.pointerId, ptype: e.pointerType };
      if (pan) {
        Object.assign(g, { type: 'pan', sx: p.x, sy: p.y, vx: this.view.x, vy: this.view.y });
        this.gesture = g;
        this.canvas.classList.add('twb-grabbing');
        return;
      }
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const w = this._toWorld(p), pr = this.prefs;

      if (tool === 'pen' || tool === 'hl') {
        const hl = tool === 'hl', usesPressure = !hl && e.pointerType === 'pen';
        const pp = usesPressure ? pres(e) : 0.5;
        this.active = {
          t: tool,
          c: hl ? MARK[pr.hl].v : INK[pr.ink].v,
          w: SIZES[hl ? 'hl' : 'ink'][pr.size],
          pts: [r1(w.x), r1(w.y), r2(pp)]
        };
        if (usesPressure) this.active.pr = 1;
        Object.assign(g, { type: 'draw', last: p, pp });
      } else if (tool === 'shape') {
        this.active = { t: pr.shape, c: INK[pr.ink].v, w: SIZES.ink[pr.size], a: [r1(w.x), r1(w.y)], b: [r1(w.x), r1(w.y)] };
        g.type = 'shape';
      } else if (tool === 'eraser') {
        Object.assign(g, { type: 'erase', last: w, pushed: false });
        this._showEraser(p);
        this._eraseAt(w, g);
      } else if (tool === 'text') {
        Object.assign(g, { type: 'text', sx: p.x, sy: p.y });
      }
      this.gesture = g;
      this._requestDraw();
    }

    _move(e) {
      if (!this.pointers.size) this.rect = this.canvas.getBoundingClientRect();
      else if (!this.rect) return;
      const p = this._pos(e);
      const q = this.pointers.get(e.pointerId);
      if (q) { q.x = p.x; q.y = p.y; }
      if (this.prefs.tool === 'eraser' && (q || e.pointerType !== 'touch')) this._showEraser(p);
      const g = this.gesture;
      if (!g) return;
      if (g.type === 'pinch') { if (g.ids.includes(e.pointerId)) this._pinchMove(); return; }
      if (g.id !== e.pointerId) return;

      switch (g.type) {
        case 'pan':
          this._setView(g.vx + p.x - g.sx, g.vy + p.y - g.sy, this.view.s);
          break;
        case 'draw': {
          const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
          (list && list.length ? list : [e]).forEach(ev => this._addPoint(g, this._pos(ev), ev));
          this._requestDraw();
          break;
        }
        case 'shape': {
          const w = this._toWorld(p), it = this.active;
          const b = snapShape(it.t, it.a, [w.x, w.y], e.shiftKey);
          it.b = [r1(b[0]), r1(b[1])];
          this._requestDraw();
          break;
        }
        case 'erase': {
          const w = this._toWorld(p);
          const step = Math.max(1, SIZES.eraser[this.prefs.size] / this.view.s / 2);
          const n = Math.ceil(Math.hypot(w.x - g.last.x, w.y - g.last.y) / step);
          for (let i = 1; i <= n; i++) {
            this._eraseAt({ x: g.last.x + (w.x - g.last.x) * i / n, y: g.last.y + (w.y - g.last.y) * i / n }, g);
          }
          g.last = w;
          break;
        }
      }
    }

    _up(e, cancelled) {
      this.pointers.delete(e.pointerId);
      const g = this.gesture;
      if (e.pointerType === 'touch' && this.prefs.tool === 'eraser') this.eraserEl.hidden = true;
      if (!g) return;
      if (g.type === 'pinch') { if (g.ids.includes(e.pointerId)) this.gesture = null; return; }
      if (g.id !== e.pointerId) return;
      this.gesture = null;
      this.canvas.classList.remove('twb-grabbing');

      switch (g.type) {
        case 'draw': {
          const it = this.active;
          this.active = null;
          if (it && !cancelled) this._change(sh => sh.items.push(it), it);
          else this._requestDraw();
          break;
        }
        case 'shape': {
          const it = this.active;
          this.active = null;
          const len = Math.hypot(it.b[0] - it.a[0], it.b[1] - it.a[1]) * this.view.s;
          if (!cancelled && len >= 4) this._change(sh => sh.items.push(it), it);
          else this._requestDraw();
          break;
        }
        case 'text': {
          if (cancelled) break;
          const p = this._pos(e);
          if (Math.hypot(p.x - g.sx, p.y - g.sy) > 12) break;
          const w = this._toWorld(p);
          this._startText(this._hitText(w), w);
          break;
        }
        case 'pan':
          this._scheduleSave();
          break;
      }
    }

    _touches() { return [...this.pointers.entries()].filter(([, q]) => q.type === 'touch'); }

    _startPinch() {
      const t = this._touches().slice(0, 2), a = t[0][1], b = t[1][1];
      this.gesture = {
        type: 'pinch', ptype: 'touch', ids: [t[0][0], t[1][0]],
        d0: Math.max(10, Math.hypot(a.x - b.x, a.y - b.y)),
        m0: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 },
        v0: Object.assign({}, this.view)
      };
    }

    _pinchMove() {
      const g = this.gesture, a = this.pointers.get(g.ids[0]), b = this.pointers.get(g.ids[1]);
      if (!a || !b) return;
      const s = clamp(g.v0.s * Math.hypot(a.x - b.x, a.y - b.y) / g.d0, MIN_S, MAX_S);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const wx = (g.m0.x - g.v0.x) / g.v0.s, wy = (g.m0.y - g.v0.y) / g.v0.s;
      this._setView(mx - wx * s, my - wy * s, s);
    }

    _cancelGesture() {
      const g = this.gesture;
      this.gesture = null;
      this.canvas.classList.remove('twb-grabbing');
      if (g && (g.type === 'draw' || g.type === 'shape')) { this.active = null; this._requestDraw(); }
    }

    _addPoint(g, p, ev) {
      if (Math.hypot(p.x - g.last.x, p.y - g.last.y) < 1.2) return;
      g.last = p;
      const w = this._toWorld(p), it = this.active;
      if (it.pr) g.pp = g.pp * 0.6 + pres(ev) * 0.4;
      it.pts.push(r1(w.x), r1(w.y), r2(g.pp));
    }

    _wheel(e) {
      e.preventDefault();
      if (this.editing) this._commitText();
      const rect = this.canvas.getBoundingClientRect();
      const p = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      let dx = e.deltaX, dy = e.deltaY;
      if (e.deltaMode === 1) { dx *= 16; dy *= 16; } else if (e.deltaMode === 2) { dx *= rect.width; dy *= rect.height; }
      const v = this.view;
      if (e.ctrlKey || e.metaKey) {
        const s = clamp(v.s * Math.exp(-dy * 0.01), MIN_S, MAX_S);
        const wx = (p.x - v.x) / v.s, wy = (p.y - v.y) / v.s;
        this._setView(p.x - wx * s, p.y - wy * s, s);
      } else {
        if (e.shiftKey && !dx) { dx = dy; dy = 0; }
        this._setView(v.x - dx, v.y - dy, v.s);
      }
    }

    _setView(x, y, s) {
      this.sheet.view = { x: r1(x), y: r1(y), s: Math.round(s * 1000) / 1000 };
      this.dirty = true;
      this._requestDraw();
      this._syncView();
      this._scheduleSave();
    }

    _onKey(e, down) {
      if (!this.shortcuts) return;
      const ae = document.activeElement;
      if (isTyping(e.target) || isTyping(ae)) return;
      if (ae && ae !== document.body && ae !== this.canvas && ae !== document.documentElement) {
        if (e.code === 'Space' || !this.root.contains(ae)) return;
      }
      if (e.code === 'Space') {
        e.preventDefault();
        this.space = down;
        this.canvas.classList.toggle('twb-space', down);
        return;
      }
      if (!down) return;
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.code === 'KeyZ') { e.preventDefault(); e.shiftKey ? this.redo() : this.undo(); return; }
      if (mod && e.code === 'KeyY') { e.preventDefault(); this.redo(); return; }
      if (e.key === 'Escape') { this._closePop(); return; }
      if (mod || e.altKey || e.repeat) return;
      const map = { KeyP: 'pen', KeyM: 'hl', KeyE: 'eraser', KeyH: 'hand', KeyV: 'hand', KeyT: 'text', KeyS: 'shape', KeyL: 'line', KeyA: 'arrow', KeyR: 'rect', KeyO: 'ellipse' };
      if (map[e.code]) { e.preventDefault(); this.setTool(map[e.code]); }
    }

    _penDetected() {
      this.sawPen = true;
      const fb = this.bar.querySelector('[data-act="finger"]');
      fb.hidden = false;
      if (this.prefs.finger === 'draw' && !this.prefs.fingerChosen) {
        this.prefs.finger = 'pan';
        this._savePrefs();
        this._syncBar();
        this._toast('Стилус подключён: рисует стилус, а пальцем двигается лист.', 'Рисовать пальцем', () => {
          this.prefs.finger = 'draw';
          this.prefs.fingerChosen = true;
          this._savePrefs();
          this._syncBar();
        });
      }
    }

    /* ---------- ластик ---------- */

    _showEraser(p) {
      const d = SIZES.eraser[this.prefs.size] * 2;
      Object.assign(this.eraserEl.style, { left: p.x + 'px', top: p.y + 'px', width: d + 'px', height: d + 'px' });
      this.eraserEl.hidden = false;
    }

    _eraseAt(w, g) {
      const sh = this.sheet, r = SIZES.eraser[this.prefs.size] / this.view.s;
      const hit = new Set(sh.items.filter(it => this._hit(it, w.x, w.y, r)));
      if (!hit.size) return;
      if (!g.pushed) {
        sh.undo.push(sh.items.slice());
        if (sh.undo.length > HISTORY) sh.undo.shift();
        sh.redo.length = 0;
        g.pushed = true;
      }
      sh.items = sh.items.filter(it => !hit.has(it));
      this.dirty = true;
      this._afterChange();
    }

    _bboxOf(it) {
      let b = this.bbox.get(it);
      if (b) return b;
      if (it.t === 'pen' || it.t === 'hl') {
        const p = it.pts, pad = it.w * (it.pr ? 0.9 : 0.5);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = 0; i < p.length; i += 3) {
          x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]);
          y0 = Math.min(y0, p[i + 1]); y1 = Math.max(y1, p[i + 1]);
        }
        b = [x0 - pad, y0 - pad, x1 + pad, y1 + pad];
      } else if (it.t === 'text') {
        this.mctx.font = it.size + 'px ' + this.font;
        const lines = it.text.split('\n');
        const tw = Math.max.apply(null, lines.map(l => this.mctx.measureText(l).width));
        b = [it.x, it.y, it.x + tw, it.y + lines.length * it.size * 1.25];
      } else {
        const bx = box(it), pad = it.w + (it.t === 'arrow' ? 12 + it.w * 4 : it.t === 'axes' ? 24 : 0);
        b = [bx.x0 - pad, bx.y0 - pad, bx.x1 + pad, bx.y1 + pad];
      }
      this.bbox.set(it, b);
      return b;
    }

    _outline(it) {
      const [ax, ay] = it.a, [bx, by] = it.b, b = box(it);
      switch (it.t) {
        case 'line':
        case 'arrow': return [[ax, ay, bx, by]];
        case 'rect': return [[b.x0, b.y0, b.x1, b.y0, b.x1, b.y1, b.x0, b.y1, b.x0, b.y0]];
        case 'tri': return [[b.x0, b.y1, b.x1, b.y1, (b.x0 + b.x1) / 2, b.y0, b.x0, b.y1]];
        case 'rtri': return [[b.x0, b.y0, b.x0, b.y1, b.x1, b.y1, b.x0, b.y0]];
        case 'axes': { const o = axesOrigin(it); return [[b.x0, o.oy, b.x1, o.oy], [o.ox, b.y0, o.ox, b.y1]]; }
        case 'ellipse': {
          const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, rx = (b.x1 - b.x0) / 2, ry = (b.y1 - b.y0) / 2, pts = [];
          for (let i = 0; i <= 48; i++) { const a = i / 48 * Math.PI * 2; pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry); }
          return [pts];
        }
      }
      return [];
    }

    _hit(it, x, y, r) {
      const bb = this._bboxOf(it);
      if (x < bb[0] - r || x > bb[2] + r || y < bb[1] - r || y > bb[3] + r) return false;
      if (it.t === 'text') return true;
      if (it.t === 'pen' || it.t === 'hl') {
        const p = it.pts, tol = r + it.w * (it.pr ? 0.9 : 0.5);
        if (p.length === 3) return Math.hypot(p[0] - x, p[1] - y) <= tol;
        for (let i = 3; i < p.length; i += 3) if (segDist(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= tol) return true;
        return false;
      }
      const tol = r + it.w / 2;
      for (const poly of this._outline(it)) {
        for (let i = 2; i < poly.length; i += 2) if (segDist(x, y, poly[i - 2], poly[i - 1], poly[i], poly[i + 1]) <= tol) return true;
      }
      return false;
    }

    /* ---------- текст ---------- */

    _hitText(w) {
      const items = this.sheet.items;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i];
        if (it.t !== 'text') continue;
        const b = this._bboxOf(it);
        if (w.x >= b[0] - 4 && w.x <= b[2] + 4 && w.y >= b[1] - 4 && w.y <= b[3] + 4) return it;
      }
      return null;
    }

    _startText(item, w) {
      const size = SIZES.text[this.prefs.size];
      const draft = item
        ? Object.assign({}, item)
        : { t: 'text', x: r1(w.x - 2), y: r1(w.y - size * 0.625), text: '', size, c: INK[this.prefs.ink].v };
      const ta = el('textarea', 'twb-text');
      ta.spellcheck = false;
      ta.setAttribute('aria-label', 'Текст на листе');
      ta.setAttribute('autocapitalize', 'off');
      ta.value = draft.text;
      this.editing = { item, draft, ta };
      this.root.appendChild(ta);
      this._placeTextarea();
      ta.focus({ preventScroll: true });
      if (item) ta.setSelectionRange(ta.value.length, ta.value.length);
      ta.addEventListener('input', () => this._placeTextarea());
      ta.addEventListener('blur', () => this._commitText());
      ta.addEventListener('keydown', e => {
        e.stopPropagation();
        if (e.key === 'Escape' || (e.key === 'Enter' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); this._commitText(); }
      });
      this.dirty = true;
      this._requestDraw();
    }

    _placeTextarea() {
      const ed = this.editing;
      if (!ed) return;
      const d = ed.draft, v = this.view, fs = d.size * v.s;
      const lines = ed.ta.value.split('\n');
      this.mctx.font = d.size + 'px ' + this.font;
      const tw = Math.max(d.size, ...lines.map(l => this.mctx.measureText(l).width)) * v.s;
      Object.assign(ed.ta.style, {
        left: d.x * v.s + v.x + 'px',
        top: d.y * v.s + v.y + 'px',
        width: tw + fs * 0.8 + 'px',
        height: lines.length * fs * 1.25 + 'px',
        fontSize: fs + 'px',
        lineHeight: '1.25',
        fontFamily: this.font,
        color: d.c
      });
    }

    _commitText() {
      const ed = this.editing;
      if (!ed) return;
      this.editing = null;
      const text = ed.ta.value.replace(/\s+$/, '');
      ed.ta.remove();
      const old = ed.item;
      if (!text.trim()) {
        if (old) this._change(sh => { sh.items = sh.items.filter(x => x !== old); });
        else { this.dirty = true; this._requestDraw(); }
        return;
      }
      const next = Object.assign({}, ed.draft, { text });
      if (!old) { this._change(sh => sh.items.push(next)); return; }
      if (old.text === next.text && old.c === next.c && old.size === next.size) { this.dirty = true; this._requestDraw(); return; }
      this._change(sh => {
        const i = sh.items.indexOf(old);
        if (i >= 0) sh.items[i] = next; else sh.items.push(next);
      });
    }

    /* ---------- отрисовка ---------- */

    _resize() {
      const w = this.root.clientWidth, h = this.root.clientHeight, dpr = Math.min(window.devicePixelRatio || 1, 3);
      if (w === this.w && h === this.h && dpr === this.dpr) return;
      this.w = w; this.h = h; this.dpr = dpr;
      [this.canvas, this.cache].forEach(c => {
        c.width = Math.max(1, Math.round(w * dpr));
        c.height = Math.max(1, Math.round(h * dpr));
      });
      this.canvas.style.width = w + 'px';
      this.canvas.style.height = h + 'px';
      this.rect = this.canvas.getBoundingClientRect();
      this.dirty = true;
      this._draw();
    }

    _requestDraw() {
      if (!this.raf) this.raf = requestAnimationFrame(() => this._draw());
    }

    _applyView(ctx) {
      const v = this.view, d = this.dpr;
      ctx.setTransform(d * v.s, 0, 0, d * v.s, d * v.x, d * v.y);
    }

    _draw() {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
      if (this.dirty) this._renderCache();
      const ctx = this.ctx;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      ctx.drawImage(this.cache, 0, 0);
      if (this.active) { this._applyView(ctx); this._drawItem(ctx, this.active); }
      if (this.editing) this._placeTextarea();
    }

    _renderCache() {
      this.dirty = false;
      const c = this.cctx;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = '#FFFFFF';
      c.fillRect(0, 0, this.cache.width, this.cache.height);
      this._drawPaper(c);
      this._applyView(c);
      const skip = this.editing && this.editing.item;
      for (const it of this.sheet.items) if (it !== skip) this._drawItem(c, it);
    }

    _drawPaper(c) {
      const mode = this.prefs.paper;
      if (mode === 'plain') return;
      const v = this.view, d = this.dpr;
      let step = GRID * v.s;
      while (step < 12) step *= 2;
      const ox = ((v.x % step) + step) % step, oy = ((v.y % step) + step) % step;
      c.save();
      c.setTransform(d, 0, 0, d, 0, 0);
      if (mode === 'grid') {
        c.strokeStyle = '#D3E0EB';
        c.lineWidth = 1 / d;
        c.beginPath();
        for (let x = ox; x < this.w; x += step) { const X = Math.round(x * d) / d; c.moveTo(X, 0); c.lineTo(X, this.h); }
        for (let y = oy; y < this.h; y += step) { const Y = Math.round(y * d) / d; c.moveTo(0, Y); c.lineTo(this.w, Y); }
        c.stroke();
      } else {
        c.fillStyle = '#AFC0D0';
        const r = 1.1;
        for (let x = ox; x < this.w; x += step) for (let y = oy; y < this.h; y += step) c.fillRect(x - r, y - r, r * 2, r * 2);
      }
      c.restore();
    }

    _drawItem(c, it) {
      c.save();
      c.strokeStyle = c.fillStyle = it.c;
      c.lineWidth = it.w;
      c.lineCap = 'round';
      c.lineJoin = 'round';
      const b = it.a ? box(it) : null;
      switch (it.t) {
        case 'pen': this._stroke(c, it); break;
        case 'hl': c.globalCompositeOperation = 'multiply'; this._stroke(c, it); break;
        case 'line':
          c.beginPath(); c.moveTo(it.a[0], it.a[1]); c.lineTo(it.b[0], it.b[1]); c.stroke();
          break;
        case 'arrow': this._arrow(c, it.a[0], it.a[1], it.b[0], it.b[1], Math.max(11, it.w * 4)); break;
        case 'rect':
          c.beginPath(); c.rect(b.x0, b.y0, b.x1 - b.x0, b.y1 - b.y0); c.stroke();
          break;
        case 'ellipse':
          c.beginPath();
          c.ellipse((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, (b.x1 - b.x0) / 2, (b.y1 - b.y0) / 2, 0, 0, Math.PI * 2);
          c.stroke();
          break;
        case 'tri':
          c.beginPath(); c.moveTo(b.x0, b.y1); c.lineTo(b.x1, b.y1); c.lineTo((b.x0 + b.x1) / 2, b.y0); c.closePath(); c.stroke();
          break;
        case 'rtri': {
          c.beginPath(); c.moveTo(b.x0, b.y0); c.lineTo(b.x0, b.y1); c.lineTo(b.x1, b.y1); c.closePath(); c.stroke();
          const k = Math.min(14, (b.x1 - b.x0) / 4, (b.y1 - b.y0) / 4);
          if (k > 3) {
            c.lineWidth = Math.max(1, it.w * 0.6);
            c.beginPath(); c.moveTo(b.x0 + k, b.y1); c.lineTo(b.x0 + k, b.y1 - k); c.lineTo(b.x0, b.y1 - k); c.stroke();
          }
          break;
        }
        case 'axes': this._axes(c, it, b); break;
        case 'text': {
          c.font = it.size + 'px ' + this.font;
          c.textBaseline = 'middle';
          const lh = it.size * 1.25;
          it.text.split('\n').forEach((l, i) => c.fillText(l, it.x, it.y + lh * (i + 0.5)));
          break;
        }
      }
      c.restore();
    }

    _stroke(c, it) {
      const p = it.pts, n = p.length / 3;
      const wOf = i => it.pr ? it.w * (0.35 + 1.3 * p[i * 3 + 2]) : it.w;
      if (n === 1) {
        c.beginPath(); c.arc(p[0], p[1], wOf(0) / 2, 0, Math.PI * 2); c.fill();
        return;
      }
      c.beginPath();
      c.moveTo(p[0], p[1]);
      if (n === 2) { c.lineTo(p[3], p[4]); c.lineWidth = wOf(1); c.stroke(); return; }
      // сглаживание: кривые через середины соседних точек;
      // при нажиме толщина меняется, поэтому путь режется на куски одинаковой толщины
      let cur = wOf(0), lx = p[0], ly = p[1];
      for (let i = 1; i < n - 1; i++) {
        const w = wOf(i);
        if (it.pr && Math.abs(w - cur) > 0.3) {
          c.lineWidth = cur; c.stroke();
          c.beginPath(); c.moveTo(lx, ly);
          cur = w;
        }
        const mx = (p[i * 3] + p[i * 3 + 3]) / 2, my = (p[i * 3 + 1] + p[i * 3 + 4]) / 2;
        c.quadraticCurveTo(p[i * 3], p[i * 3 + 1], mx, my);
        lx = mx; ly = my;
      }
      c.lineTo(p[(n - 1) * 3], p[(n - 1) * 3 + 1]);
      c.lineWidth = cur;
      c.stroke();
    }

    _arrow(c, ax, ay, bx, by, L) {
      const len = Math.hypot(bx - ax, by - ay), ang = Math.atan2(by - ay, bx - ax);
      const cut = len > L ? L * 0.6 : 0;
      c.beginPath();
      c.moveTo(ax, ay);
      c.lineTo(bx - Math.cos(ang) * cut, by - Math.sin(ang) * cut);
      c.stroke();
      if (len <= L) return;
      c.beginPath();
      c.moveTo(bx, by);
      c.lineTo(bx - L * Math.cos(ang - 0.42), by - L * Math.sin(ang - 0.42));
      c.lineTo(bx - L * Math.cos(ang + 0.42), by - L * Math.sin(ang + 0.42));
      c.closePath();
      c.fill();
    }

    _axes(c, it, b) {
      const { ox, oy } = axesOrigin(it);
      const lw = Math.min(it.w, 2.5), H = 10 + lw * 2, t = 4;
      c.lineWidth = lw;
      this._arrow(c, b.x0, oy, b.x1, oy, H);
      this._arrow(c, ox, b.y1, ox, b.y0, H);
      c.lineWidth = Math.max(1, lw * 0.7);
      c.beginPath();
      for (let x = ox + GRID; x < b.x1 - H; x += GRID) { c.moveTo(x, oy - t); c.lineTo(x, oy + t); }
      for (let x = ox - GRID; x > b.x0 + 2; x -= GRID) { c.moveTo(x, oy - t); c.lineTo(x, oy + t); }
      for (let y = oy - GRID; y > b.y0 + H; y -= GRID) { c.moveTo(ox - t, y); c.lineTo(ox + t, y); }
      for (let y = oy + GRID; y < b.y1 - 2; y += GRID) { c.moveTo(ox - t, y); c.lineTo(ox + t, y); }
      c.stroke();
      c.font = 'italic 16px ' + this.font;
      c.textBaseline = 'top';
      c.textAlign = 'right';
      c.fillText('x', b.x1 - 2, oy + 7);
      c.fillText('0', ox - 5, oy + 5);
      c.textAlign = 'left';
      c.fillText('y', ox + 8, b.y0);
    }
  }

  const api = {
    version: '1.0.0',
    /** Создать черновик внутри container. См. README.md */
    create: opts => new Whiteboard(opts)
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (global) global.TryosWhiteboard = api;
})(typeof window !== 'undefined' ? window : undefined);
