'use strict';

const STORAGE_KEY = 'training-wheel-state-v1';
const SVG_NS = 'http://www.w3.org/2000/svg';
const SPIN_DURATION_MS = 4400;
const SLICE_COLORS = [
  '#d9cfc2',
  '#c7d7cf',
  '#dbc8bf',
  '#c7c0d3',
  '#d6d9bf',
  '#c2cedd',
  '#d7c4cf',
  '#c6d2c2',
  '#dfd0b9',
  '#c7ccd7',
  '#d2c1b8',
  '#bec9c5'
];

const elements = {
  wheelTabs: document.querySelector('#wheelTabs'),
  addWheelBtn: document.querySelector('#addWheelBtn'),
  duplicateWheelBtn: document.querySelector('#duplicateWheelBtn'),
  deleteWheelBtn: document.querySelector('#deleteWheelBtn'),
  exportBtn: document.querySelector('#exportBtn'),
  importLabel: document.querySelector('#importLabel'),
  importInput: document.querySelector('#importInput'),
  wheelGraphic: document.querySelector('#wheelGraphic'),
  wheelFrame: document.querySelector('#wheelFrame'),
  wheelSvg: document.querySelector('#wheelSvg'),
  spinBtn: document.querySelector('#spinBtn'),
  resultPill: document.querySelector('#resultPill'),
  wheelNameInput: document.querySelector('#wheelNameInput'),
  resetWheelBtn: document.querySelector('#resetWheelBtn'),
  itemList: document.querySelector('#itemList'),
  addItemBtn: document.querySelector('#addItemBtn'),
  status: document.querySelector('#status')
};

const uiState = {
  rotations: Object.create(null),
  winners: Object.create(null),
  dragItemId: null,
  spinning: false,
  statusTimer: null
};

let appState = loadState();

persistState();
bindEvents();
render();

function bindEvents() {
  elements.wheelTabs.addEventListener('click', handleWheelTabClick);
  elements.addWheelBtn.addEventListener('click', handleAddWheel);
  elements.duplicateWheelBtn.addEventListener('click', handleDuplicateWheel);
  elements.deleteWheelBtn.addEventListener('click', handleDeleteWheel);
  elements.exportBtn.addEventListener('click', handleExport);
  elements.importInput.addEventListener('change', handleImport);
  elements.spinBtn.addEventListener('click', spinActiveWheel);
  elements.wheelNameInput.addEventListener('input', handleWheelNameInput);
  elements.wheelNameInput.addEventListener('blur', handleWheelNameBlur);
  elements.resetWheelBtn.addEventListener('click', handleResetWheel);
  elements.addItemBtn.addEventListener('click', () => addItem());
  elements.itemList.addEventListener('click', handleItemListClick);
  elements.itemList.addEventListener('input', handleItemListInput);
  elements.itemList.addEventListener('blur', handleItemListBlur, true);
  elements.itemList.addEventListener('keydown', handleItemListKeydown);
  elements.itemList.addEventListener('dragstart', handleItemDragStart);
  elements.itemList.addEventListener('dragover', handleItemDragOver);
  elements.itemList.addEventListener('dragleave', handleItemDragLeave);
  elements.itemList.addEventListener('drop', handleItemDrop);
  elements.itemList.addEventListener('dragend', handleItemDragEnd);
}

function createDefaultState() {
  return {
    wheels: [
      {
        id: 'keys',
        name: 'Keys',
        items: [{ id: 'c', label: 'C' }]
      }
    ],
    activeWheelId: 'keys'
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createDefaultState();
    }
    return hydrateState(JSON.parse(raw));
  } catch (error) {
    return createDefaultState();
  }
}

function hydrateState(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    return createDefaultState();
  }

  const sourceWheels = Array.isArray(candidate.wheels) ? candidate.wheels : [];
  if (!sourceWheels.length) {
    return createDefaultState();
  }

  const usedWheelIds = new Set();
  const wheels = sourceWheels
    .map((wheel, wheelIndex) => hydrateWheel(wheel, wheelIndex, usedWheelIds))
    .filter(Boolean);

  if (!wheels.length) {
    return createDefaultState();
  }

  let activeWheelId = safeTrim(candidate.activeWheelId);
  if (!wheels.some((wheel) => wheel.id === activeWheelId)) {
    activeWheelId = wheels[0].id;
  }

  return { wheels, activeWheelId };
}

function hydrateWheel(wheel, wheelIndex, usedWheelIds) {
  if (!wheel || typeof wheel !== 'object' || Array.isArray(wheel)) {
    return null;
  }

  const name = safeTrim(wheel.name) || `Wheel ${wheelIndex + 1}`;
  const id = makeUniqueId(safeTrim(wheel.id) || slugify(name, `wheel-${wheelIndex + 1}`), usedWheelIds);

  const sourceItems = Array.isArray(wheel.items) ? wheel.items : [];
  const usedItemIds = new Set();
  const items = sourceItems
    .map((item, itemIndex) => hydrateItem(item, itemIndex, usedItemIds))
    .filter(Boolean);

  return { id, name, items };
}

function hydrateItem(item, itemIndex, usedItemIds) {
  if (!item || typeof item !== 'object' || Array.isArray(item)) {
    return null;
  }

  const label = safeTrim(item.label) || `Item ${itemIndex + 1}`;
  const id = makeUniqueId(safeTrim(item.id) || slugify(label, `item-${itemIndex + 1}`), usedItemIds);
  return { id, label };
}

function validateImportedState(candidate) {
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw new Error('Import must be a JSON object.');
  }

  if (!Array.isArray(candidate.wheels)) {
    throw new Error('Import must include a "wheels" array.');
  }

  if (!candidate.wheels.length) {
    throw new Error('Import needs at least one wheel.');
  }

  const usedWheelIds = new Set();
  const wheels = candidate.wheels.map((wheel, wheelIndex) => {
    if (!wheel || typeof wheel !== 'object' || Array.isArray(wheel)) {
      throw new Error(`Wheel ${wheelIndex + 1} is invalid.`);
    }

    const name = safeTrim(wheel.name);
    if (!name) {
      throw new Error(`Wheel ${wheelIndex + 1} needs a name.`);
    }

    const id = makeUniqueId(safeTrim(wheel.id) || slugify(name, `wheel-${wheelIndex + 1}`), usedWheelIds);
    const sourceItems = Array.isArray(wheel.items) ? wheel.items : [];
    const usedItemIds = new Set();
    const items = sourceItems.map((item, itemIndex) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        throw new Error(`Item ${itemIndex + 1} in "${name}" is invalid.`);
      }

      const label = safeTrim(item.label);
      if (!label) {
        throw new Error(`Item ${itemIndex + 1} in "${name}" needs a label.`);
      }

      const itemId = makeUniqueId(
        safeTrim(item.id) || slugify(label, `item-${itemIndex + 1}`),
        usedItemIds
      );

      return { id: itemId, label };
    });

    return { id, name, items };
  });

  let activeWheelId = safeTrim(candidate.activeWheelId);
  if (!wheels.some((wheel) => wheel.id === activeWheelId)) {
    activeWheelId = wheels[0].id;
  }

  return { wheels, activeWheelId };
}

function persistState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeAppState(appState)));
}

function getActiveWheel() {
  return appState.wheels.find((wheel) => wheel.id === appState.activeWheelId) || appState.wheels[0];
}

function getRotation(wheelId) {
  return uiState.rotations[wheelId] || 0;
}

function render(options = {}) {
  pruneUiState();
  renderTabs();
  renderEditor();
  renderWheel();
  renderControls();
  applyFocus(options);
}

function renderTabs() {
  elements.wheelTabs.replaceChildren();

  appState.wheels.forEach((wheel, wheelIndex) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'wheel-tab';
    if (wheel.id === appState.activeWheelId) {
      button.classList.add('is-active');
    }
    button.dataset.wheelId = wheel.id;
    button.disabled = uiState.spinning;
    button.textContent = displayWheelName(wheel, wheelIndex);
    elements.wheelTabs.appendChild(button);
  });
}

function renderEditor() {
  const activeWheel = getActiveWheel();
  const wheelIndex = appState.wheels.findIndex((wheel) => wheel.id === activeWheel.id);
  elements.wheelNameInput.value = displayWheelName(activeWheel, wheelIndex);
  elements.wheelNameInput.disabled = uiState.spinning;
  elements.itemList.replaceChildren();

  activeWheel.items.forEach((item, itemIndex) => {
    const row = document.createElement('div');
    row.className = 'item-row';
    row.dataset.itemId = item.id;
    row.draggable = !uiState.spinning;

    const handle = document.createElement('span');
    handle.className = 'drag-handle';
    handle.setAttribute('aria-hidden', 'true');
    handle.textContent = '::';

    const input = document.createElement('input');
    input.className = 'item-input';
    input.type = 'text';
    input.value = item.label;
    input.placeholder = `Item ${itemIndex + 1}`;
    input.name = `practice-item-${item.id}`;
    input.autocomplete = 'new-password';
    input.autocapitalize = 'off';
    input.setAttribute('autocorrect', 'off');
    input.spellcheck = false;
    input.setAttribute('data-lpignore', 'true');
    input.setAttribute('data-1p-ignore', 'true');
    input.dataset.itemId = item.id;
    input.disabled = uiState.spinning;
    input.setAttribute('aria-label', `Item ${itemIndex + 1}`);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'ghost danger item-delete';
    deleteButton.dataset.action = 'delete-item';
    deleteButton.dataset.itemId = item.id;
    deleteButton.disabled = uiState.spinning;
    deleteButton.textContent = 'Delete';

    row.append(handle, input, deleteButton);
    elements.itemList.appendChild(row);
  });
}

function renderWheel() {
  const activeWheel = getActiveWheel();
  const items = activeWheel.items;
  const winnerId = uiState.winners[activeWheel.id];
  const currentRotation = getRotation(activeWheel.id);

  elements.wheelGraphic.style.transform = `rotate(${currentRotation}deg)`;
  elements.wheelSvg.replaceChildren();

  const outline = svgElement('circle', {
    cx: 0,
    cy: 0,
    r: 168,
    class: 'wheel-outline'
  });

  elements.wheelSvg.appendChild(outline);

  if (!items.length) {
    const emptyRing = svgElement('circle', {
      cx: 0,
      cy: 0,
      r: 160,
      class: 'wheel-empty-ring'
    });
    const center = svgElement('circle', {
      cx: 0,
      cy: 0,
      r: 42,
      class: 'wheel-center'
    });
    const dot = svgElement('circle', {
      cx: 0,
      cy: 0,
      r: 9,
      class: 'wheel-center-dot'
    });

    elements.wheelSvg.append(emptyRing, center, dot);
    return;
  }

  if (items.length === 1) {
    const onlyItem = items[0];
    const fill = sliceColor(0);
    const circle = svgElement('circle', {
      cx: 0,
      cy: 0,
      r: 160,
      class: winnerId === onlyItem.id ? 'wheel-slice is-winning' : 'wheel-slice',
      fill
    });
    const label = svgElement('text', {
      x: 0,
      y: -70,
      class: winnerId === onlyItem.id ? 'wheel-label is-winning' : 'wheel-label',
      'font-size': 28
    });
    label.textContent = fitLabel(displayItemLabel(onlyItem, 0), 1);

    elements.wheelSvg.append(circle, label);
  } else {
    const anglePerSlice = 360 / items.length;
    const sliceNodes = [];
    const labelNodes = [];

    items.forEach((item, itemIndex) => {
      const startAngle = itemIndex * anglePerSlice;
      const endAngle = startAngle + anglePerSlice;
      const centerAngle = startAngle + anglePerSlice / 2;
      const isWinning = winnerId === item.id;
      const path = svgElement('path', {
        d: describeSlice(startAngle, endAngle, 160),
        class: isWinning ? 'wheel-slice is-winning' : 'wheel-slice',
        fill: sliceColor(itemIndex)
      });

      const labelPoint = pointOnCircle(labelRadius(items.length), centerAngle);
      const label = svgElement('text', {
        x: labelPoint.x.toFixed(2),
        y: labelPoint.y.toFixed(2),
        class: isWinning ? 'wheel-label is-winning' : 'wheel-label',
        'font-size': labelFontSize(items.length)
      });
      label.textContent = fitLabel(displayItemLabel(item, itemIndex), items.length);
      sliceNodes.push({ isWinning, node: path });
      labelNodes.push({ isWinning, node: label });
    });

    sliceNodes
      .sort((left, right) => Number(left.isWinning) - Number(right.isWinning))
      .forEach((entry) => elements.wheelSvg.appendChild(entry.node));

    labelNodes
      .sort((left, right) => Number(left.isWinning) - Number(right.isWinning))
      .forEach((entry) => elements.wheelSvg.appendChild(entry.node));
  }

  const center = svgElement('circle', {
    cx: 0,
    cy: 0,
    r: 42,
    class: 'wheel-center'
  });
  const dot = svgElement('circle', {
    cx: 0,
    cy: 0,
    r: 9,
    class: 'wheel-center-dot'
  });

  elements.wheelSvg.append(center, dot);
}

function renderControls() {
  const activeWheel = getActiveWheel();
  const hasItems = activeWheel.items.length > 0;
  const winnerIndex = activeWheel.items.findIndex((item) => item.id === uiState.winners[activeWheel.id]);
  const winner = winnerIndex >= 0 ? activeWheel.items[winnerIndex] : null;
  const fallbackItem = activeWheel.items[0];

  elements.spinBtn.disabled = uiState.spinning || !hasItems;
  elements.spinBtn.textContent = winner ? 'Spin again' : 'Spin';
  elements.addWheelBtn.disabled = uiState.spinning;
  elements.duplicateWheelBtn.disabled = uiState.spinning || !appState.wheels.length;
  elements.deleteWheelBtn.disabled = uiState.spinning || !appState.wheels.length;
  elements.exportBtn.disabled = uiState.spinning;
  elements.addItemBtn.disabled = uiState.spinning;
  elements.resetWheelBtn.disabled = uiState.spinning;
  elements.importLabel.classList.toggle('is-disabled', uiState.spinning);

  const resultText = winner
    ? displayItemLabel(winner, winnerIndex)
    : fallbackItem
      ? displayItemLabel(fallbackItem, 0)
      : 'Add item';

  elements.resultPill.textContent = resultText;
  elements.resultPill.classList.toggle('is-empty', !hasItems);
}

function applyFocus(options) {
  if (options.focusWheelName) {
    requestAnimationFrame(() => {
      elements.wheelNameInput.focus();
      elements.wheelNameInput.select();
    });
    return;
  }

  if (options.focusItemId) {
    requestAnimationFrame(() => {
      const input = elements.itemList.querySelector(`.item-input[data-item-id="${options.focusItemId}"]`);
      if (!input) {
        return;
      }
      input.focus();
      input.select();
    });
  }
}

function handleWheelTabClick(event) {
  const button = event.target.closest('[data-wheel-id]');
  if (!button || uiState.spinning) {
    return;
  }

  appState.activeWheelId = button.dataset.wheelId;
  persistState();
  render();
}

function handleAddWheel() {
  if (uiState.spinning) {
    return;
  }

  const wheel = createWheel(nextWheelName());
  appState.wheels.push(wheel);
  appState.activeWheelId = wheel.id;
  persistState();
  setStatus('Wheel added.', 'success');
  render({ focusWheelName: true });
}

function handleDuplicateWheel() {
  if (uiState.spinning) {
    return;
  }

  const activeWheel = getActiveWheel();
  const duplicate = {
    id: makeId('wheel'),
    name: `${displayWheelName(activeWheel)} Copy`,
    items: activeWheel.items.map((item, itemIndex) => ({
      id: makeId('item'),
      label: displayItemLabel(item, itemIndex)
    }))
  };

  appState.wheels.push(duplicate);
  appState.activeWheelId = duplicate.id;
  persistState();
  setStatus('Wheel duplicated.', 'success');
  render({ focusWheelName: true });
}

function handleDeleteWheel() {
  if (uiState.spinning) {
    return;
  }

  const activeWheel = getActiveWheel();
  const confirmed = window.confirm(`Delete "${displayWheelName(activeWheel)}"?`);
  if (!confirmed) {
    return;
  }

  if (appState.wheels.length === 1) {
    const replacement = createWheel('Wheel 1');
    appState.wheels = [replacement];
    appState.activeWheelId = replacement.id;
  } else {
    appState.wheels = appState.wheels.filter((wheel) => wheel.id !== activeWheel.id);
    appState.activeWheelId = appState.wheels[0].id;
  }

  delete uiState.rotations[activeWheel.id];
  delete uiState.winners[activeWheel.id];
  persistState();
  setStatus('Wheel deleted.', 'success');
  render();
}

function handleResetWheel() {
  if (uiState.spinning) {
    return;
  }

  const activeWheel = getActiveWheel();
  const confirmed = window.confirm(`Reset "${displayWheelName(activeWheel)}"?`);
  if (!confirmed) {
    return;
  }

  activeWheel.items = [{ id: makeId('item'), label: defaultSeedLabel(displayWheelName(activeWheel)) }];
  uiState.rotations[activeWheel.id] = 0;
  delete uiState.winners[activeWheel.id];
  persistState();
  setStatus('Wheel reset.', 'success');
  render();
}

function handleWheelNameInput(event) {
  const activeWheel = getActiveWheel();
  activeWheel.name = event.target.value;
  persistState();
  renderTabs();
}

function handleWheelNameBlur(event) {
  const activeWheel = getActiveWheel();
  const activeWheelIndex = appState.wheels.findIndex((wheel) => wheel.id === activeWheel.id);
  const trimmed = safeTrim(event.target.value) || displayWheelName(activeWheel, activeWheelIndex);
  if (trimmed === activeWheel.name) {
    return;
  }
  activeWheel.name = trimmed;
  persistState();
  render();
}

function handleItemListClick(event) {
  const button = event.target.closest('[data-action="delete-item"]');
  if (!button || uiState.spinning) {
    return;
  }

  const activeWheel = getActiveWheel();
  activeWheel.items = activeWheel.items.filter((item) => item.id !== button.dataset.itemId);
  delete uiState.winners[activeWheel.id];
  persistState();
  render();
}

function handleItemListInput(event) {
  const input = event.target.closest('.item-input');
  if (!input) {
    return;
  }

  const activeWheel = getActiveWheel();
  const item = activeWheel.items.find((entry) => entry.id === input.dataset.itemId);
  if (!item) {
    return;
  }

  item.label = input.value;
  persistState();
  renderWheel();
  renderControls();
}

function handleItemListBlur(event) {
  const input = event.target.closest('.item-input');
  if (!input) {
    return;
  }

  const activeWheel = getActiveWheel();
  const itemIndex = activeWheel.items.findIndex((entry) => entry.id === input.dataset.itemId);
  if (itemIndex === -1) {
    return;
  }

  const item = activeWheel.items[itemIndex];
  const trimmed = safeTrim(item.label);
  const fallback = `Item ${itemIndex + 1}`;
  const nextLabel = trimmed || fallback;

  if (nextLabel === item.label) {
    return;
  }

  item.label = nextLabel;
  persistState();
  render();
}

function handleItemListKeydown(event) {
  const input = event.target.closest('.item-input');
  if (!input) {
    return;
  }

  if (event.key === 'Enter') {
    event.preventDefault();
    addItem(input.dataset.itemId);
    return;
  }

  if (!event.altKey) {
    return;
  }

  if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveItemByOffset(input.dataset.itemId, -1);
  }

  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveItemByOffset(input.dataset.itemId, 1);
  }
}

function handleItemDragStart(event) {
  const row = event.target.closest('.item-row');
  if (!row || uiState.spinning) {
    return;
  }

  uiState.dragItemId = row.dataset.itemId;
  row.classList.add('is-dragging');

  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', uiState.dragItemId);
  }
}

function handleItemDragOver(event) {
  if (!uiState.dragItemId) {
    return;
  }

  event.preventDefault();
  clearDragMarkers();

  const row = event.target.closest('.item-row');
  if (row && row.dataset.itemId !== uiState.dragItemId) {
    row.classList.add('drag-over');
  }
}

function handleItemDragLeave(event) {
  const row = event.target.closest('.item-row');
  if (!row) {
    return;
  }

  if (!row.contains(event.relatedTarget)) {
    row.classList.remove('drag-over');
  }
}

function handleItemDrop(event) {
  if (!uiState.dragItemId) {
    return;
  }

  event.preventDefault();

  const targetRow = event.target.closest('.item-row');
  const targetId = targetRow ? targetRow.dataset.itemId : null;
  reorderItems(uiState.dragItemId, targetId);
  handleItemDragEnd();
}

function handleItemDragEnd() {
  clearDragMarkers();
  elements.itemList.querySelectorAll('.is-dragging').forEach((row) => row.classList.remove('is-dragging'));
  uiState.dragItemId = null;
}

function addItem(afterItemId) {
  if (uiState.spinning) {
    return;
  }

  const activeWheel = getActiveWheel();
  const newItem = {
    id: makeId('item'),
    label: nextItemLabel(activeWheel)
  };

  if (!afterItemId) {
    activeWheel.items.push(newItem);
  } else {
    const afterIndex = activeWheel.items.findIndex((item) => item.id === afterItemId);
    if (afterIndex === -1) {
      activeWheel.items.push(newItem);
    } else {
      activeWheel.items.splice(afterIndex + 1, 0, newItem);
    }
  }

  persistState();
  render({ focusItemId: newItem.id });
}

function moveItemByOffset(itemId, offset) {
  const activeWheel = getActiveWheel();
  const currentIndex = activeWheel.items.findIndex((item) => item.id === itemId);
  if (currentIndex === -1) {
    return;
  }

  const nextIndex = clamp(currentIndex + offset, 0, activeWheel.items.length - 1);
  if (currentIndex === nextIndex) {
    return;
  }

  const [movedItem] = activeWheel.items.splice(currentIndex, 1);
  activeWheel.items.splice(nextIndex, 0, movedItem);
  persistState();
  render({ focusItemId: itemId });
}

function reorderItems(sourceId, targetId) {
  const activeWheel = getActiveWheel();
  const sourceIndex = activeWheel.items.findIndex((item) => item.id === sourceId);
  if (sourceIndex === -1) {
    return;
  }

  const nextItems = activeWheel.items.slice();
  const [movedItem] = nextItems.splice(sourceIndex, 1);

  if (!targetId) {
    nextItems.push(movedItem);
  } else {
    const targetIndex = nextItems.findIndex((item) => item.id === targetId);
    if (targetIndex === -1) {
      nextItems.push(movedItem);
    } else {
      nextItems.splice(targetIndex, 0, movedItem);
    }
  }

  activeWheel.items = nextItems;
  persistState();
  render({ focusItemId: sourceId });
}

function clearDragMarkers() {
  elements.itemList.querySelectorAll('.drag-over').forEach((row) => row.classList.remove('drag-over'));
}

function spinActiveWheel() {
  const activeWheel = getActiveWheel();
  if (uiState.spinning || !activeWheel.items.length) {
    return;
  }

  const itemCount = activeWheel.items.length;
  const winnerIndex = Math.floor(Math.random() * itemCount);
  const anglePerSlice = 360 / itemCount;
  const stopAt = itemCount === 1 ? 0 : 360 - anglePerSlice * (winnerIndex + 0.5);
  const currentRotation = getRotation(activeWheel.id);
  const currentNormalized = normalizeDegrees(currentRotation);
  const delta = normalizeDegrees(stopAt - currentNormalized);
  const fullTurns = 5 + Math.floor(Math.random() * 3);
  const finalRotation = currentRotation + fullTurns * 360 + delta;

  uiState.spinning = true;
  render();

  elements.wheelGraphic.style.transition = `transform ${SPIN_DURATION_MS}ms cubic-bezier(0.17, 0.89, 0.32, 1)`;

  requestAnimationFrame(() => {
    elements.wheelGraphic.style.transform = `rotate(${finalRotation}deg)`;
  });

  const finishSpin = () => {
    elements.wheelGraphic.removeEventListener('transitionend', finishSpin);
    elements.wheelGraphic.style.transition = 'none';
    uiState.spinning = false;
    uiState.rotations[activeWheel.id] = normalizeDegrees(finalRotation);
    uiState.winners[activeWheel.id] = activeWheel.items[winnerIndex].id;
    render();
    pulseWinner();
  };

  elements.wheelGraphic.addEventListener('transitionend', finishSpin, { once: true });
}

function pulseWinner() {
  pulseElement(elements.resultPill, 'flash');
  pulseElement(elements.wheelFrame, 'flash');
}

function handleExport() {
  const json = JSON.stringify(serializeAppState(appState), null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = `training-wheel-${dateStamp()}.json`;
  link.click();

  URL.revokeObjectURL(url);
  setStatus('JSON downloaded.', 'success');
}

async function handleImport(event) {
  const [file] = event.target.files || [];
  if (!file) {
    return;
  }

  try {
    const raw = await file.text();
    const parsed = JSON.parse(raw);
    appState = validateImportedState(parsed);
    uiState.rotations = Object.create(null);
    uiState.winners = Object.create(null);
    persistState();
    render();
    setStatus('Import complete.', 'success');
  } catch (error) {
    const message =
      error instanceof SyntaxError ? 'Invalid JSON file.' :
      error instanceof Error ? error.message :
      'Import failed.';
    setStatus(message, 'error');
  } finally {
    event.target.value = '';
  }
}

function setStatus(message, tone = '') {
  clearTimeout(uiState.statusTimer);
  elements.status.textContent = message;
  elements.status.className = 'status';

  if (tone === 'success') {
    elements.status.classList.add('is-success');
  }

  if (tone === 'error') {
    elements.status.classList.add('is-error');
  }

  if (!message) {
    return;
  }

  uiState.statusTimer = window.setTimeout(() => {
    elements.status.textContent = '';
    elements.status.className = 'status';
  }, 2600);
}

function displayWheelName(wheel, wheelIndex = 0) {
  return safeTrim(wheel.name) || `Wheel ${wheelIndex + 1}`;
}

function displayItemLabel(item, itemIndex = 0) {
  return safeTrim(item.label) || `Item ${itemIndex + 1}`;
}

function createWheel(name) {
  return {
    id: makeId('wheel'),
    name,
    items: [{ id: makeId('item'), label: defaultSeedLabel(name) }]
  };
}

function defaultSeedLabel(name) {
  return safeTrim(name).toLowerCase() === 'keys' ? 'C' : 'Item 1';
}

function nextWheelName(fallbackRoot = 'Wheel') {
  const usedNames = new Set(appState.wheels.map((wheel, wheelIndex) => displayWheelName(wheel, wheelIndex)));
  let counter = 1;
  let candidate = `${fallbackRoot} ${counter}`;

  while (usedNames.has(candidate)) {
    counter += 1;
    candidate = `${fallbackRoot} ${counter}`;
  }

  return candidate;
}

function nextItemLabel(wheel) {
  const used = new Set(wheel.items.map((item, itemIndex) => displayItemLabel(item, itemIndex)));
  let counter = wheel.items.length + 1;
  let candidate = `Item ${counter}`;

  while (used.has(candidate)) {
    counter += 1;
    candidate = `Item ${counter}`;
  }

  return candidate;
}

function serializeAppState(source) {
  const wheels = source.wheels.map((wheel, wheelIndex) => ({
    id: safeTrim(wheel.id) || slugify(displayWheelName(wheel, wheelIndex), `wheel-${wheelIndex + 1}`),
    name: displayWheelName(wheel, wheelIndex),
    items: wheel.items.map((item, itemIndex) => ({
      id: safeTrim(item.id) || slugify(displayItemLabel(item, itemIndex), `item-${itemIndex + 1}`),
      label: displayItemLabel(item, itemIndex)
    }))
  }));

  const activeWheelId = wheels.some((wheel) => wheel.id === source.activeWheelId)
    ? source.activeWheelId
    : wheels[0]?.id || 'keys';

  return { wheels, activeWheelId };
}

function pruneUiState() {
  const wheelsById = new Map(appState.wheels.map((wheel) => [wheel.id, wheel]));

  Object.keys(uiState.rotations).forEach((wheelId) => {
    if (!wheelsById.has(wheelId)) {
      delete uiState.rotations[wheelId];
    }
  });

  Object.keys(uiState.winners).forEach((wheelId) => {
    const wheel = wheelsById.get(wheelId);
    if (!wheel) {
      delete uiState.winners[wheelId];
      return;
    }

    if (!wheel.items.some((item) => item.id === uiState.winners[wheelId])) {
      delete uiState.winners[wheelId];
    }
  });
}

function describeSlice(startAngle, endAngle, radius) {
  const start = pointOnCircle(radius, startAngle);
  const end = pointOnCircle(radius, endAngle);
  const largeArcFlag = endAngle - startAngle > 180 ? 1 : 0;

  return [
    'M',
    '0',
    '0',
    'L',
    start.x.toFixed(2),
    start.y.toFixed(2),
    'A',
    radius,
    radius,
    0,
    largeArcFlag,
    1,
    end.x.toFixed(2),
    end.y.toFixed(2),
    'Z'
  ].join(' ');
}

function pointOnCircle(radius, angle) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    x: radius * Math.cos(radians),
    y: radius * Math.sin(radians)
  };
}

function labelRadius(itemCount) {
  if (itemCount >= 12) {
    return 108;
  }
  if (itemCount >= 8) {
    return 98;
  }
  if (itemCount >= 5) {
    return 90;
  }
  return 84;
}

function labelFontSize(itemCount) {
  if (itemCount >= 14) {
    return 9;
  }
  if (itemCount >= 11) {
    return 10;
  }
  if (itemCount >= 8) {
    return 11.5;
  }
  if (itemCount >= 5) {
    return 13;
  }
  return 15;
}

function fitLabel(label, itemCount) {
  const limit =
    itemCount >= 14 ? 9 :
    itemCount >= 11 ? 11 :
    itemCount >= 8 ? 14 :
    itemCount >= 5 ? 17 : 20;

  return label.length > limit ? `${label.slice(0, limit - 3)}...` : label;
}

function sliceColor(index) {
  return SLICE_COLORS[index % SLICE_COLORS.length];
}

function svgElement(tagName, attributes) {
  const node = document.createElementNS(SVG_NS, tagName);
  Object.entries(attributes).forEach(([key, value]) => {
    node.setAttribute(key, String(value));
  });
  return node;
}

function pulseElement(element, className) {
  element.classList.remove(className);
  void element.offsetWidth;
  element.classList.add(className);
  window.setTimeout(() => element.classList.remove(className), 750);
}

function dateStamp() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizeDegrees(degrees) {
  return ((degrees % 360) + 360) % 360;
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function safeTrim(value) {
  return typeof value === 'string' ? value.trim() : '';
}

function slugify(value, fallback) {
  const slug = safeTrim(value)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  return slug || fallback;
}

function makeId(prefix) {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID().slice(0, 8)}`;
  }

  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function makeUniqueId(baseId, usedIds) {
  let candidate = baseId || makeId('id');
  let counter = 2;

  while (usedIds.has(candidate)) {
    candidate = `${baseId}-${counter}`;
    counter += 1;
  }

  usedIds.add(candidate);
  return candidate;
}
