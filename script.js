const DRAG_THRESHOLD = 3;
const container = document.querySelector('#container');
const btnHoriz = document.querySelector('#btnHoriz');
const btnVert = document.querySelector('#btnVert');

const textBoxes = [
  { id: 0, text: '안녕하세요', x: 60, y: 80, fontSize: 24, vertical: false },
  { id: 1, text: 'Hello', x: 300, y: 200, fontSize: 36, vertical: false },
  { id: 2, text: '파피에디터', x: 180, y: 370, fontSize: 20, vertical: false },
];

const elementsById = new Map();

let selectedId = null;
const drag = {
  target: null,
  isDragging: false,
  originX: 0,
  originY: 0,
  startX: 0,
  startY: 0,
};

// ── 동기화 ───────────────────────────────────────────────
function syncTextBoxView(el) {
  const { text, x, y, fontSize, vertical } = el.textBox;

  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  el.style.fontSize = `${fontSize}px`;
  el.classList.toggle('vertical', vertical);
}

function updateTextBox(el, patch) {
  Object.assign(el.textBox, patch);
  syncTextBoxView(el);
}

function syncWritingModeBtns() {
  const el = getSelectedElement();
  const hasSelection = !!el;
  const vertical = el?.textBox.vertical ?? false;

  btnHoriz.classList.toggle('active', hasSelection && !vertical);
  btnVert.classList.toggle('active', hasSelection && vertical);
}

// ── 선택 ───────────────────────────────────────────
function getSelectedElement() {
  return selectedId !== null ? elementsById.get(selectedId) : null;
}

function setSelection(id) {
  if (selectedId === id) return;

  if (selectedId !== null) {
    elementsById.get(selectedId)?.classList.remove('selected');
  }

  selectedId = id;

  if (selectedId !== null) {
    elementsById.get(selectedId)?.classList.add('selected');
  }

  syncWritingModeBtns();
}

// ── 드래그 ─────────────────────────────────────────────
function startDrag(e, el) {
  drag.target = el;
  drag.isDragging = false;
  drag.originX = el.textBox.x;
  drag.originY = el.textBox.y;
  drag.startX = e.clientX;
  drag.startY = e.clientY;
}

function getClampedPosition(dx, dy, el) {
  const maxX = container.clientWidth - el.offsetWidth;
  const maxY = container.clientHeight - el.offsetHeight;
  const x = Math.max(0, Math.min(drag.originX + dx, maxX));
  const y = Math.max(0, Math.min(drag.originY + dy, maxY));

  return { x, y, dx: x - drag.originX, dy: y - drag.originY };
}

function setDragPreview(el, dx, dy) {
  el.style.transform = `translate(${dx}px, ${dy}px)`;
}

function commitDrag(el, x, y) {
  updateTextBox(el, { x, y });
  el.style.transform = '';
}

function onDragMove(e) {
  if (!drag.target) return;

  const dx = e.clientX - drag.startX;
  const dy = e.clientY - drag.startY;

  if (!drag.isDragging) {
    window.getSelection()?.removeAllRanges();

    if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return;

    drag.isDragging = true;
  }

  const { dx: clampedDx, dy: clampedDy } = getClampedPosition(dx, dy, drag.target);
  setDragPreview(drag.target, clampedDx, clampedDy);
}

function onDragEnd(e) {
  if (!drag.target) return;

  if (drag.isDragging) {
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const { x, y } = getClampedPosition(dx, dy, drag.target);

    commitDrag(drag.target, x, y);
  }

  resetDrag();
}

function resetDrag() {
  drag.target = null;
  drag.isDragging = false;
}

// ── 편집 ───────────────────────────────────────────────
function startEdit(el) {
  resetDrag();

  el.contentEditable = true;
  el.focus();
}

function commitEdit(el) {
  if (!el.isContentEditable) return;

  el.contentEditable = false;
  updateTextBox(el, { text: el.textContent.trim() || ' ' });
}

function onEditKeyDown(e, el) {
  if (!el.isContentEditable) return;

  if (e.key === 'Enter') {
    e.preventDefault();
    commitEdit(el);
  }

  if (e.key === 'Escape') {
    commitEdit(el);
  }
}

// ── 텍스트 박스 ─────────────────────────────────────────────
function createTextBox(textBox) {
  const el = document.createElement('div');

  el.textBox = textBox;
  el.classList.add('text-box');
  elementsById.set(textBox.id, el);

  syncTextBoxView(el);
  bindTextBoxEvents(el);

  return el;
}

function bindTextBoxEvents(el) {
  el.addEventListener('mousedown', (e) => {
    if (el.isContentEditable) return;

    setSelection(el.textBox.id);
    startDrag(e, el);
  });
  el.addEventListener('dblclick', () => startEdit(el));
  el.addEventListener('blur', () => commitEdit(el));
  el.addEventListener('keydown', (e) => onEditKeyDown(e, el));
}

// ── 툴바 ─────────────────────────────────────────────
function bindToolbar() {
  document.querySelector('#btnH').addEventListener('click', () => {
    const el = getSelectedElement();
    if (!el) return;

    const x = (container.clientWidth - el.offsetWidth) / 2;
    updateTextBox(el, { x });
  });

  document.querySelector('#btnV').addEventListener('click', () => {
    const el = getSelectedElement();
    if (!el) return;

    const y = (container.clientHeight - el.offsetHeight) / 2;
    updateTextBox(el, { y });
  });

  document.querySelector('#btnC').addEventListener('click', () => {
    const el = getSelectedElement();
    if (!el) return;

    const x = (container.clientWidth - el.offsetWidth) / 2;
    const y = (container.clientHeight - el.offsetHeight) / 2;
    updateTextBox(el, { x, y });
  });

  btnHoriz.addEventListener('click', () => {
    const el = getSelectedElement();
    if (!el) return;

    updateTextBox(el, { vertical: false });
    syncWritingModeBtns();
  });

  btnVert.addEventListener('click', () => {
    const el = getSelectedElement();
    if (!el) return;

    updateTextBox(el, { vertical: true });
    syncWritingModeBtns();
  });
}

// ── 렌더링 ─────────────────────────────────────────────
function render() {
  textBoxes.forEach((textBox) => {
    const el = createTextBox(textBox);
    container.appendChild(el);
  });
}

function onContainerMouseDown(e) {
  if (e.target === container) setSelection(null);
}

function bindContainer() {
  container.addEventListener('mousedown', onContainerMouseDown);
  container.addEventListener('mousemove', onDragMove);
  container.addEventListener('mouseup', onDragEnd);
  container.addEventListener('mouseleave', onDragEnd);
}

function init() {
  bindContainer();
  bindToolbar();
  render();
}

init();
