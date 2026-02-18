// =============================================
//   BUS JAM - GAME ENGINE
//   Full PWA Game Logic
// =============================================

'use strict';

// ===== CONSTANTS =====
const GRID_COLS = 12;
const GRID_ROWS = 12;
const CELL_SIZE_BASE = 44; // will be recalculated
let CELL_SIZE = CELL_SIZE_BASE;
let CANVAS_OFFSET_X = 0;
let CANVAS_OFFSET_Y = 0;

// ===== GAME STATE =====
let state = {
  currentLevel: 1,
  coins: 0,
  completedLevels: {},

  // Game play state
  grid: [],           // 12x12, 0=empty, -1=obstacle, vehicleId=occupied
  vehicles: [],       // Array of vehicle objects
  passengerQueue: [], // Array of color strings
  dockingStation: [], // Array of {vehicle, remainingCapacity}
  maxDockSlots: 4,
  moves: 0,
  gameActive: false,
  paused: false,
  towMode: false,
  vipActive: false,

  // Animation state
  animating: false,
};

// ===== CANVAS SETUP =====
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// ===== STORAGE =====
const STORAGE_KEY = 'busjam_save';

function saveProgress() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      coins: state.coins,
      completedLevels: state.completedLevels,
    }));
  } catch(e) {}
}

function loadProgress() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    state.coins = saved.coins || 0;
    state.completedLevels = saved.completedLevels || {};
  } catch(e) {}
}

// ===== GRID FUNCTIONS =====
function createGrid() {
  return Array.from({length: GRID_ROWS}, () => new Array(GRID_COLS).fill(0));
}

function placeVehicleOnGrid(vehicle) {
  for (let i = 0; i < vehicle.size; i++) {
    const cx = vehicle.orientation === 'h' ? vehicle.x + i : vehicle.x;
    const cy = vehicle.orientation === 'v' ? vehicle.y + i : vehicle.y;
    if (cx >= 0 && cx < GRID_COLS && cy >= 0 && cy < GRID_ROWS) {
      state.grid[cy][cx] = vehicle.id;
    }
  }
}

function removeVehicleFromGrid(vehicle) {
  for (let i = 0; i < vehicle.size; i++) {
    const cx = vehicle.orientation === 'h' ? vehicle.x + i : vehicle.x;
    const cy = vehicle.orientation === 'v' ? vehicle.y + i : vehicle.y;
    if (cx >= 0 && cx < GRID_COLS && cy >= 0 && cy < GRID_ROWS) {
      state.grid[cy][cx] = 0;
    }
  }
}

// ===== PATHFINDING - Check if vehicle can exit =====
function canVehicleExit(vehicle) {
  const dir = vehicle.direction;

  // Front cell of vehicle based on direction
  let frontX, frontY, dx, dy;

  switch(dir) {
    case 'right':
      frontX = vehicle.x + vehicle.size; // cell just ahead
      frontY = vehicle.y;
      dx = 1; dy = 0;
      break;
    case 'left':
      frontX = vehicle.x - 1;
      frontY = vehicle.y;
      dx = -1; dy = 0;
      break;
    case 'down':
      frontX = vehicle.x;
      frontY = vehicle.y + vehicle.size;
      dx = 0; dy = 1;
      break;
    case 'up':
      frontX = vehicle.x;
      frontY = vehicle.y - 1;
      dx = 0; dy = -1;
      break;
  }

  // Raycast from front to board edge
  let cx = frontX, cy = frontY;
  while (cx >= 0 && cx < GRID_COLS && cy >= 0 && cy < GRID_ROWS) {
    const cell = state.grid[cy][cx];
    if (cell !== 0) return false; // blocked by obstacle or other vehicle
    cx += dx; cy += dy;
  }
  return true;
}

// ===== LEVEL INITIALIZATION =====
function initLevel(levelId) {
  const level = getLevelById(levelId);
  if (!level) return;

  state.currentLevel = levelId;
  state.grid = createGrid();
  state.vehicles = [];
  state.passengerQueue = [...level.passengers];
  state.dockingStation = [];
  state.maxDockSlots = state.vipActive ? level.dockSize + 1 : level.dockSize;
  state.moves = 0;
  state.gameActive = true;
  state.paused = false;
  state.towMode = false;
  state.vipActive = false;

  // Place obstacles
  if (level.obstacles) {
    level.obstacles.forEach(o => {
      if (o.x < GRID_COLS && o.y < GRID_ROWS) {
        state.grid[o.y][o.x] = -1; // obstacle
      }
    });
  }

  // Create vehicle objects
  level.vehicles.forEach(vDef => {
    const vType = VEHICLE_TYPES[vDef.type];
    const vehicle = {
      id: vDef.id,
      type: vDef.type,
      color: vDef.color,
      colorHex: COLOR_MAP[vDef.color],
      x: vDef.x,
      y: vDef.y,
      orientation: vDef.orientation,
      direction: vDef.direction,
      size: vType.size,
      capacity: vType.capacity,
      emoji: vType.emoji,
      // Animation
      drawX: vDef.x * CELL_SIZE,
      drawY: vDef.y * CELL_SIZE,
      shaking: false,
      exiting: false,
      exitProgress: 0,
    };
    state.vehicles.push(vehicle);
    placeVehicleOnGrid(vehicle);
  });

  resizeCanvas();
  updateUI();
  renderQueue();
  renderDockingStation();
  render();

  document.getElementById('hud-level-num').textContent = levelId;
  document.getElementById('hud-moves').textContent = '0';
}

// ===== CANVAS RESIZE =====
function resizeCanvas() {
  const gameArea = document.querySelector('.game-area');
  const areaW = gameArea.clientWidth;
  const areaH = gameArea.clientHeight;

  CELL_SIZE = Math.floor(Math.min(areaW / GRID_COLS, areaH / GRID_ROWS));
  CELL_SIZE = Math.max(26, Math.min(CELL_SIZE, 52));

  const totalW = CELL_SIZE * GRID_COLS;
  const totalH = CELL_SIZE * GRID_ROWS;

  canvas.width = totalW;
  canvas.height = totalH;

  CANVAS_OFFSET_X = (areaW - totalW) / 2;
  CANVAS_OFFSET_Y = (areaH - totalH) / 2;

  canvas.style.marginLeft = CANVAS_OFFSET_X + 'px';
  canvas.style.marginTop  = CANVAS_OFFSET_Y + 'px';

  // Update vehicle draw positions
  state.vehicles.forEach(v => {
    v.drawX = v.x * CELL_SIZE;
    v.drawY = v.y * CELL_SIZE;
  });
}

// ===== RENDERING =====
function render() {
  if (!ctx) return;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Background grid
  drawGrid();

  // Obstacles
  drawObstacles();

  // Vehicles
  state.vehicles.forEach(v => drawVehicle(v));

  // Direction arrows for exit paths
  drawExitHints();
}

function drawGrid() {
  ctx.save();
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const x = c * CELL_SIZE;
      const y = r * CELL_SIZE;

      // Cell background
      ctx.fillStyle = (r + c) % 2 === 0 ? '#1e2d40' : '#1a2635';
      ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

      // Grid lines
      ctx.strokeStyle = 'rgba(255,255,255,0.04)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE - 1, CELL_SIZE - 1);
    }
  }
  ctx.restore();
}

function drawObstacles() {
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      if (state.grid[r][c] === -1) {
        const x = c * CELL_SIZE;
        const y = r * CELL_SIZE;

        ctx.save();
        ctx.fillStyle = '#3d2b1f';
        ctx.fillRect(x, y, CELL_SIZE, CELL_SIZE);

        // Brick pattern
        ctx.strokeStyle = '#5a3d2b';
        ctx.lineWidth = 1;
        ctx.strokeRect(x+2, y+2, CELL_SIZE-4, CELL_SIZE-4);

        ctx.fillStyle = '#6b4c3b';
        ctx.font = `${Math.floor(CELL_SIZE * 0.55)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧱', x + CELL_SIZE/2, y + CELL_SIZE/2);
        ctx.restore();
      }
    }
  }
}

function drawVehicle(v) {
  if (v.exiting && v.exitProgress >= 1) return;

  const isH = v.orientation === 'h';
  const vW = isH ? v.size * CELL_SIZE : CELL_SIZE;
  const vH = isH ? CELL_SIZE : v.size * CELL_SIZE;

  let drawX = v.drawX;
  let drawY = v.drawY;

  // Exit animation
  if (v.exiting) {
    const dist = CELL_SIZE * (GRID_COLS + 2);
    const prog = v.exitProgress;
    switch(v.direction) {
      case 'right': drawX += dist * prog; break;
      case 'left':  drawX -= dist * prog; break;
      case 'down':  drawY += dist * prog; break;
      case 'up':    drawY -= dist * prog; break;
    }
  }

  // Shake animation
  if (v.shaking) {
    const t = Date.now() / 50;
    drawX += Math.sin(t * 4) * 3;
  }

  ctx.save();

  // Shadow
  ctx.shadowColor = v.colorHex + '66';
  ctx.shadowBlur = CELL_SIZE * 0.4;

  // Main body
  const radius = CELL_SIZE * 0.25;
  roundedRect(ctx, drawX + 2, drawY + 2, vW - 4, vH - 4, radius);

  // Gradient fill
  const grad = isH
    ? ctx.createLinearGradient(drawX, drawY, drawX, drawY + vH)
    : ctx.createLinearGradient(drawX, drawY, drawX + vW, drawY);
  grad.addColorStop(0, lightenColor(v.colorHex, 40));
  grad.addColorStop(1, v.colorHex);
  ctx.fillStyle = grad;
  ctx.fill();

  // Border
  ctx.strokeStyle = lightenColor(v.colorHex, 60);
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.shadowBlur = 0;
  ctx.shadowColor = 'transparent';

  // TOW mode highlight
  if (state.towMode) {
    ctx.strokeStyle = '#FFE66D';
    ctx.lineWidth = 3;
    roundedRect(ctx, drawX + 1, drawY + 1, vW - 2, vH - 2, radius + 2);
    ctx.stroke();
  }

  // Emoji icon
  const fontSize = CELL_SIZE * 0.65;
  ctx.font = `${fontSize}px serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.shadowColor = 'transparent';

  const cx = drawX + vW/2;
  const cy = drawY + vH/2;
  ctx.fillText(v.emoji, cx, cy);

  // Direction arrow
  drawDirectionArrow(ctx, v, drawX, drawY, vW, vH);

  ctx.restore();
}

function drawDirectionArrow(ctx, v, x, y, w, h) {
  const arrowSize = CELL_SIZE * 0.22;
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.font = `bold ${arrowSize * 1.4}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  let ax = x + w/2, ay = y + h/2;
  let arrow = '→';

  switch(v.direction) {
    case 'right': ax = x + w - arrowSize * 0.6; ay = y + h/2; arrow = '▶'; break;
    case 'left':  ax = x + arrowSize * 0.6;     ay = y + h/2; arrow = '◀'; break;
    case 'down':  ax = x + w/2; ay = y + h - arrowSize * 0.6; arrow = '▼'; break;
    case 'up':    ax = x + w/2; ay = y + arrowSize * 0.6;     arrow = '▲'; break;
  }

  ctx.fillText(arrow, ax, ay);
  ctx.restore();
}

function drawExitHints() {
  // Show dim path for top vehicle (tutorial hint disabled for now for cleanliness)
}

// ===== TOUCH / CLICK HANDLER =====
function getVehicleAtCell(col, row) {
  const cellVal = state.grid[row]?.[col];
  if (!cellVal || cellVal <= 0) return null;
  return state.vehicles.find(v => v.id === cellVal) || null;
}

canvas.addEventListener('click', onCanvasTap);
canvas.addEventListener('touchend', (e) => {
  e.preventDefault();
  const touch = e.changedTouches[0];
  const rect = canvas.getBoundingClientRect();
  const x = touch.clientX - rect.left;
  const y = touch.clientY - rect.top;
  handleTap(x, y);
});

function onCanvasTap(e) {
  const rect = canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  handleTap(x, y);
}

function handleTap(x, y) {
  if (!state.gameActive || state.paused || state.animating) return;

  const col = Math.floor(x / CELL_SIZE);
  const row = Math.floor(y / CELL_SIZE);

  if (col < 0 || col >= GRID_COLS || row < 0 || row >= GRID_ROWS) return;

  const vehicle = getVehicleAtCell(col, row);
  if (!vehicle) return;

  if (state.towMode) {
    // Tow truck: force exit any vehicle
    useTowOnVehicle(vehicle);
    return;
  }

  tryExitVehicle(vehicle);
}

// ===== VEHICLE EXIT LOGIC =====
function tryExitVehicle(vehicle) {
  // Check dock availability
  if (state.dockingStation.length >= state.maxDockSlots) {
    showToast('🚧 התחנה מלאה!');
    shakeVehicle(vehicle);
    return;
  }

  if (!canVehicleExit(vehicle)) {
    showToast('🚫 הדרך חסומה!');
    shakeVehicle(vehicle);
    return;
  }

  // Exit the vehicle
  state.moves++;
  document.getElementById('hud-moves').textContent = state.moves;

  removeVehicleFromGrid(vehicle);

  // Start exit animation
  vehicle.exiting = true;
  vehicle.exitProgress = 0;

  animateExit(vehicle, () => {
    // Send to docking station
    const dockEntry = {
      vehicleId: vehicle.id,
      color: vehicle.color,
      colorHex: vehicle.colorHex,
      emoji: vehicle.emoji,
      type: vehicle.type,
      capacity: VEHICLE_TYPES[vehicle.type].capacity,
      remaining: VEHICLE_TYPES[vehicle.type].capacity,
    };
    state.dockingStation.push(dockEntry);

    // Remove from vehicles array for rendering
    state.vehicles = state.vehicles.filter(v => v.id !== vehicle.id);

    renderDockingStation();
    processBoarding();
  });
}

function animateExit(vehicle, callback) {
  state.animating = true;
  const duration = 400;
  const start = Date.now();

  function tick() {
    const elapsed = Date.now() - start;
    vehicle.exitProgress = Math.min(elapsed / duration, 1);
    render();

    if (vehicle.exitProgress < 1) {
      requestAnimationFrame(tick);
    } else {
      state.animating = false;
      callback();
    }
  }
  requestAnimationFrame(tick);
}

function shakeVehicle(vehicle) {
  vehicle.shaking = true;
  setTimeout(() => {
    vehicle.shaking = false;
    render();
  }, 400);

  const start = Date.now();
  function tick() {
    const elapsed = Date.now() - start;
    render();
    if (elapsed < 400) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

// ===== BOARDING LOGIC =====
function processBoarding() {
  if (state.animating) return;
  if (state.passengerQueue.length === 0) {
    // Check all dock vehicles departed
    if (state.dockingStation.length === 0) {
      triggerWin();
    }
    return;
  }

  let boardingOccurred = false;

  for (let di = 0; di < state.dockingStation.length; di++) {
    const dock = state.dockingStation[di];
    while (
      state.passengerQueue.length > 0 &&
      state.passengerQueue[0] === dock.color &&
      dock.remaining > 0
    ) {
      // Board one passenger
      dock.remaining--;
      state.passengerQueue.shift();
      boardingOccurred = true;

      // Depart if full
      if (dock.remaining <= 0) {
        departDockVehicle(di);
        di--; // adjust index
        break;
      }
    }
  }

  renderQueue();
  renderDockingStation();

  if (boardingOccurred) {
    checkWin();
    checkDeadlock();
  } else {
    checkDeadlock();
  }
}

function departDockVehicle(dockIndex) {
  state.coins += 5;
  updateHudCoins();
  state.dockingStation.splice(dockIndex, 1);
  saveProgress();

  // Continue boarding on next frame
  setTimeout(processBoarding, 300);
}

// ===== WIN CONDITION =====
function checkWin() {
  if (state.passengerQueue.length === 0 && state.dockingStation.length === 0 && state.vehicles.length === 0) {
    triggerWin();
  }
  // Also check if docking processing needed
  if (state.passengerQueue.length === 0 && state.vehicles.length === 0) {
    setTimeout(() => {
      if (state.dockingStation.every(d => d.remaining <= 0)) {
        // Process remaining dock passengers
        state.dockingStation = [];
        renderDockingStation();
        triggerWin();
      }
    }, 500);
  }
}

function triggerWin() {
  if (!state.gameActive) return;
  state.gameActive = false;

  const stars = calculateStars();
  const earnedCoins = 20 + (stars * 10);
  state.coins += earnedCoins;
  state.completedLevels[state.currentLevel] = { stars, moves: state.moves };
  saveProgress();

  document.getElementById('win-moves').textContent = state.moves;
  document.getElementById('win-coins').textContent = earnedCoins;
  document.getElementById('win-stars').textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
  showModal('win-modal');
  spawnConfetti();
}

function calculateStars() {
  const level = getLevelById(state.currentLevel);
  const expected = level.vehicles.length;
  if (state.moves <= expected) return 3;
  if (state.moves <= expected * 1.5) return 2;
  return 1;
}

// ===== DEADLOCK CHECK =====
function checkDeadlock() {
  if (state.dockingStation.length < state.maxDockSlots) return;
  if (state.passengerQueue.length === 0) return;

  const firstColor = state.passengerQueue[0];
  const hasMatch = state.dockingStation.some(d => d.color === firstColor);

  if (!hasMatch && state.dockingStation.length >= state.maxDockSlots) {
    // Check if any vehicles can still exit
    const canAnyExit = state.vehicles.some(v => canVehicleExit(v));
    if (!canAnyExit) {
      setTimeout(() => showModal('gameover-modal'), 300);
    }
  }
}

// ===== UI RENDERING =====
function renderQueue() {
  const container = document.getElementById('passenger-queue');
  container.innerHTML = '';

  const maxVisible = 20;
  const toShow = state.passengerQueue.slice(0, maxVisible);

  toShow.forEach((color, i) => {
    const token = document.createElement('div');
    token.className = 'pax-token' + (i === 0 ? ' first' : '');
    token.style.backgroundColor = COLOR_MAP[color] || '#888';
    token.style.boxShadow = `0 0 8px ${COLOR_MAP[color] || '#888'}`;
    token.textContent = '👤';
    container.appendChild(token);
  });

  if (state.passengerQueue.length > maxVisible) {
    const more = document.createElement('div');
    more.style.cssText = 'color:rgba(255,255,255,0.5);font-size:13px;font-weight:700;align-self:center;white-space:nowrap;';
    more.textContent = `+${state.passengerQueue.length - maxVisible}`;
    container.appendChild(more);
  }
}

function renderDockingStation() {
  const container = document.getElementById('docking-station');
  container.innerHTML = '';

  for (let i = 0; i < state.maxDockSlots; i++) {
    const slot = document.createElement('div');
    slot.className = 'dock-slot';

    if (state.dockingStation[i]) {
      const dock = state.dockingStation[i];
      slot.classList.add('occupied');
      slot.style.borderColor = dock.colorHex;

      const vDiv = document.createElement('div');
      vDiv.className = 'dock-vehicle';
      vDiv.style.backgroundColor = dock.colorHex + '44';
      vDiv.setAttribute('data-capacity', `${dock.remaining}/${dock.capacity}`);
      vDiv.textContent = dock.emoji;

      // Fill bar
      const fillBar = document.createElement('div');
      const fillPct = ((dock.capacity - dock.remaining) / dock.capacity) * 100;
      fillBar.style.cssText = `
        position:absolute; bottom:0; left:0;
        height:4px; width:${fillPct}%;
        background:${dock.colorHex};
        border-radius:0 0 0 8px;
        transition: width 0.3s;
      `;
      vDiv.appendChild(fillBar);

      slot.appendChild(vDiv);
    } else {
      slot.style.opacity = '0.5';
    }

    container.appendChild(slot);
  }
}

function updateUI() {
  updateHudCoins();
  document.getElementById('hud-level-num').textContent = state.currentLevel;
}

function updateHudCoins() {
  const hc = document.getElementById('hud-coins');
  if (hc) hc.textContent = state.coins;
  const sc = document.getElementById('header-coins');
  if (sc) sc.textContent = state.coins;
  document.querySelectorAll('#total-coins').forEach(el => el.textContent = `🪙 ${state.coins}`);
  document.querySelectorAll('#total-stars').forEach(el => {
    const totalStars = Object.values(state.completedLevels).reduce((a,b) => a + (b.stars || 0), 0);
    el.textContent = `⭐ ${totalStars}`;
  });
}

// ===== POWER-UPS =====
function usePowerUp(type) {
  switch(type) {
    case 'vip':
      if (state.coins < 30) { showToast('❌ אין מספיק מטבעות!'); return; }
      state.coins -= 30;
      state.maxDockSlots++;
      state.vipActive = true;
      renderDockingStation();
      updateHudCoins();
      saveProgress();
      showToast('🅿️ VIP! חניה נוספת זמינה');
      processBoarding();
      break;

    case 'shuffle':
      if (state.coins < 20) { showToast('❌ אין מספיק מטבעות!'); return; }
      state.coins -= 20;
      shufflePassengers();
      updateHudCoins();
      saveProgress();
      showToast('🔀 הנוסעים עורבבו!');
      renderQueue();
      processBoarding();
      break;

    case 'tow':
      if (state.coins < 50) { showToast('❌ אין מספיק מטבעות!'); return; }
      activateTowMode();
      break;
  }
}

function shufflePassengers() {
  for (let i = state.passengerQueue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [state.passengerQueue[i], state.passengerQueue[j]] = [state.passengerQueue[j], state.passengerQueue[i]];
  }
}

function activateTowMode() {
  if (state.coins < 50) { showToast('❌ אין מספיק מטבעות!'); return; }
  state.towMode = true;
  document.getElementById('tow-indicator').classList.remove('hidden');
  document.getElementById('btn-tow').classList.add('active');
  render();
}

function cancelTowMode() {
  state.towMode = false;
  document.getElementById('tow-indicator').classList.add('hidden');
  document.getElementById('btn-tow').classList.remove('active');
  render();
}

function useTowOnVehicle(vehicle) {
  if (state.dockingStation.length >= state.maxDockSlots) {
    showToast('🚧 התחנה מלאה!');
    cancelTowMode();
    return;
  }

  state.coins -= 50;
  updateHudCoins();
  saveProgress();
  cancelTowMode();

  removeVehicleFromGrid(vehicle);
  vehicle.exiting = true;
  vehicle.exitProgress = 0;

  animateExit(vehicle, () => {
    const dockEntry = {
      vehicleId: vehicle.id,
      color: vehicle.color,
      colorHex: vehicle.colorHex,
      emoji: vehicle.emoji,
      type: vehicle.type,
      capacity: VEHICLE_TYPES[vehicle.type].capacity,
      remaining: VEHICLE_TYPES[vehicle.type].capacity,
    };
    state.dockingStation.push(dockEntry);
    state.vehicles = state.vehicles.filter(v => v.id !== vehicle.id);

    renderDockingStation();
    showToast('🚛 הרכב נגרר!');
    processBoarding();
  });
}

// ===== MODAL MANAGEMENT =====
function showModal(id) {
  document.getElementById(id).classList.remove('hidden');
}

function closeModal(id) {
  document.getElementById(id).classList.add('hidden');
}

function pauseGame() {
  if (!state.gameActive) return;
  state.paused = true;
  showModal('pause-modal');
}

function resumeGame() {
  state.paused = false;
  closeModal('pause-modal');
}

function restartLevel() {
  closeModal('pause-modal');
  closeModal('win-modal');
  closeModal('gameover-modal');
  cancelTowMode();
  initLevel(state.currentLevel);
}

function nextLevel() {
  closeModal('win-modal');
  const nextId = state.currentLevel + 1;
  if (nextId <= LEVELS.length) {
    showGameScreen(nextId);
  } else {
    showToast('🎊 השלמת את כל השלבים!');
    showLevels();
  }
}

// ===== SCREEN NAVIGATION =====
function showSplash() {
  document.getElementById('splash-screen').classList.remove('hidden');
  document.getElementById('level-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.add('hidden');
  updateSplashStats();
}

function showLevels() {
  document.getElementById('splash-screen').classList.add('hidden');
  document.getElementById('level-screen').classList.remove('hidden');
  document.getElementById('game-screen').classList.add('hidden');
  closeModal('pause-modal');
  renderLevelGrid();
  updateHudCoins();
}

function showGameScreen(levelId) {
  document.getElementById('splash-screen').classList.add('hidden');
  document.getElementById('level-screen').classList.add('hidden');
  document.getElementById('game-screen').classList.remove('hidden');
  closeModal('win-modal');
  closeModal('gameover-modal');

  setTimeout(() => {
    initLevel(levelId);
  }, 50);
}

function updateSplashStats() {
  const totalStars = Object.values(state.completedLevels).reduce((a,b) => a + (b.stars || 0), 0);
  document.getElementById('total-coins').textContent = `🪙 ${state.coins}`;
  document.getElementById('total-stars').textContent = `⭐ ${totalStars}`;
}

function renderLevelGrid() {
  const grid = document.getElementById('level-grid');
  grid.innerHTML = '';

  LEVELS.forEach((level, i) => {
    const levelId = level.id;
    const isCompleted = !!state.completedLevels[levelId];
    const isUnlocked = levelId === 1 || !!state.completedLevels[levelId - 1];
    const stars = state.completedLevels[levelId]?.stars || 0;

    const card = document.createElement('div');
    card.className = `level-card ${isCompleted ? 'completed' : ''} ${isUnlocked ? 'unlocked' : 'locked'}`;

    if (isUnlocked) {
      card.onclick = () => showGameScreen(levelId);
    }

    const num = document.createElement('div');
    num.className = 'level-num';
    num.textContent = levelId;

    const name = document.createElement('div');
    name.style.cssText = 'font-size:9px;color:rgba(255,255,255,0.5);margin-top:2px;font-weight:700;';
    name.textContent = level.name;

    const starsDiv = document.createElement('div');
    starsDiv.className = 'level-stars';
    if (isCompleted) {
      starsDiv.textContent = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
    } else if (!isUnlocked) {
      starsDiv.innerHTML = '<span class="level-lock">🔒</span>';
    } else {
      starsDiv.textContent = '○○○';
    }

    card.appendChild(num);
    card.appendChild(name);
    card.appendChild(starsDiv);
    grid.appendChild(card);
  });
}

// ===== CONFETTI =====
function spawnConfetti() {
  const colors = Object.values(COLOR_MAP);
  const overlay = document.getElementById('canvas-overlay');

  for (let i = 0; i < 40; i++) {
    setTimeout(() => {
      const p = document.createElement('div');
      p.className = 'particle';
      const size = 8 + Math.random() * 12;
      const startX = Math.random() * window.innerWidth;
      const tx = (Math.random() - 0.5) * 200;
      const ty = -(100 + Math.random() * 200);

      p.style.cssText = `
        left: ${startX}px;
        top: 50%;
        width: ${size}px;
        height: ${size}px;
        background: ${colors[Math.floor(Math.random() * colors.length)]};
        --tx: ${tx}px;
        --ty: ${ty}px;
      `;
      document.body.appendChild(p);
      setTimeout(() => p.remove(), 1200);
    }, i * 30);
  }
}

// ===== TOAST =====
function showToast(msg) {
  const existing = document.querySelector('.toast');
  if (existing) existing.remove();

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 2600);
}

// ===== HELPERS =====
function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function lightenColor(hex, amount) {
  const num = parseInt(hex.replace('#',''), 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0xff) + amount);
  const b = Math.min(255, (num & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
}

// ===== RESIZE HANDLER =====
window.addEventListener('resize', () => {
  if (state.gameActive) {
    resizeCanvas();
    render();
  }
});

// ===== RENDER LOOP (for animations) =====
let lastRenderTime = 0;
function gameLoop(timestamp) {
  if (state.gameActive && !state.paused) {
    if (state.vehicles.some(v => v.shaking)) {
      render();
    }
  }
  requestAnimationFrame(gameLoop);
}
requestAnimationFrame(gameLoop);

// ===== INIT =====
function init() {
  loadProgress();
  updateSplashStats();

  document.getElementById('btn-play').addEventListener('click', showLevels);
}

// Start when DOM ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
