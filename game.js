(() => {
  'use strict';

  const GRID_COLS = 16;
  const GRID_ROWS = 10;
  const SOL_DURATION = 24; // seconds at 1x speed

  const TERRAIN = {
    REGOLITH: 'regolith',
    ICE: 'ice',
    MINERAL: 'mineral',
    CRATER: 'crater'
  };

  const BUILDINGS = [
    {
      id: 'habitat',
      key: '1',
      name: 'Habitat Dome',
      icon: '🏠',
      cost: 30,
      power: -2,
      oxygen: -1,
      water: 0,
      food: 0,
      ore: 0,
      popCap: 4,
      color: '#38bdf8',
      desc: 'Houses 4 colonists. Requires Power & O₂.'
    },
    {
      id: 'solar',
      key: '2',
      name: 'Solar Array',
      icon: '☀',
      cost: 20,
      power: 5,
      oxygen: 0,
      water: 0,
      food: 0,
      ore: 0,
      popCap: 0,
      color: '#facc15',
      desc: 'Generates +5 Power. Reduced during dust storms.'
    },
    {
      id: 'oxygenator',
      key: '3',
      name: 'Oxygenator',
      icon: '🫧',
      cost: 25,
      power: -2,
      oxygen: 4,
      water: -1,
      food: 0,
      ore: 0,
      popCap: 0,
      color: '#67e8f9',
      desc: 'Converts Water into +4 Oxygen/s.'
    },
    {
      id: 'hydroponics',
      key: '4',
      name: 'Hydroponics',
      icon: '🌱',
      cost: 35,
      power: -2,
      oxygen: 1,
      water: -1,
      food: 3,
      ore: 0,
      popCap: 0,
      color: '#4ade80',
      desc: 'Produces +3 Food/s & +1 O₂/s.'
    },
    {
      id: 'extractor',
      key: '5',
      name: 'Ice Extractor',
      icon: '💧',
      cost: 30,
      power: -2,
      oxygen: 0,
      water: 3,
      food: 0,
      ore: 0,
      popCap: 0,
      color: '#60a5fa',
      requiresTerrain: TERRAIN.ICE,
      desc: 'Must be built on Ice Deposits. +3 Water/s.'
    },
    {
      id: 'mine',
      key: '6',
      name: 'Ore Mine',
      icon: '⛏',
      cost: 35,
      power: -3,
      oxygen: 0,
      water: 0,
      food: 0,
      ore: 3,
      popCap: 0,
      color: '#fb923c',
      requiresTerrain: TERRAIN.MINERAL,
      desc: 'Must be built on Mineral Veins. +3 Ore/s.'
    },
    {
      id: 'lab',
      key: '7',
      name: 'Research Lab',
      icon: '🔬',
      cost: 45,
      power: -3,
      oxygen: 0,
      water: 0,
      food: 0,
      ore: 0,
      popCap: 0,
      color: '#a78bfa',
      desc: 'Boosts Colony Morale & efficiency.'
    },
    {
      id: 'turret',
      key: '8',
      name: 'Defence Turret',
      icon: '🛡',
      cost: 40,
      power: -2,
      oxygen: 0,
      water: 0,
      food: 0,
      ore: 0,
      popCap: 0,
      color: '#f87171',
      desc: 'Intercepts incoming meteors in 4-tile radius.'
    }
  ];

  const SECTORS = {
    alpha: { name: 'Sector Alpha', ore: 120, dustChance: 0.18, meteorChance: 0.1 },
    beta: { name: 'Sector Beta', ore: 100, dustChance: 0.35, meteorChance: 0.12 },
    gamma: { name: 'Sector Gamma', ore: 90, dustChance: 0.2, meteorChance: 0.28 }
  };

  class MenuBackground {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.stars = Array.from({ length: 130 }, () => ({
        x: Math.random(),
        y: Math.random(),
        z: Math.random() * 0.8 + 0.2,
        r: Math.random() * 1.6 + 0.3
      }));
      this.t = 0;
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    resize() {
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = window.innerWidth * dpr;
      this.canvas.height = window.innerHeight * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    render(dt) {
      this.t += dt;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const ctx = this.ctx;
      ctx.clearRect(0, 0, w, h);

      // Nebula glow
      const g1 = ctx.createRadialGradient(w * 0.25, h * 0.3, 20, w * 0.25, h * 0.3, w * 0.45);
      g1.addColorStop(0, 'rgba(56, 189, 248, 0.12)');
      g1.addColorStop(1, 'transparent');
      ctx.fillStyle = g1;
      ctx.fillRect(0, 0, w, h);

      const g2 = ctx.createRadialGradient(w * 0.78, h * 0.72, 20, w * 0.78, h * 0.72, w * 0.4);
      g2.addColorStop(0, 'rgba(167, 139, 250, 0.1)');
      g2.addColorStop(1, 'transparent');
      ctx.fillStyle = g2;
      ctx.fillRect(0, 0, w, h);

      // Drifting stars
      for (const s of this.stars) {
        s.x -= dt * 0.012 * s.z;
        if (s.x < 0) s.x = 1;
        const alpha = 0.3 + 0.5 * Math.sin(this.t * 2 + s.x * 10);
        ctx.fillStyle = `rgba(226, 232, 240, ${Math.max(0.15, alpha)})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  class ColonyGame {
    constructor() {
      this.canvas = document.getElementById('colonyCanvas');
      this.ctx = this.canvas.getContext('2d');
      this.canvasWrap = document.getElementById('canvasWrap');

      this.grid = [];
      this.rovers = [];
      this.particles = [];
      this.meteors = [];
      this.lasers = [];
      this.stars = [];

      this.selectedBuildId = null;
      this.demolishMode = false;
      this.selectedTile = null;
      this.hoverTile = null;

      this.speed = 1;
      this.running = false;
      this.gameOver = false;
      this.currentSector = 'alpha';
      this.settings = {
        showGrid: true,
        particles: true
      };
      this.menuBg = new MenuBackground(document.getElementById('menuBgCanvas'));

      this.sol = 1;
      this.solTimer = 0;
      this.simAccum = 0;
      this.weather = null; // { type: 'dust' | 'flare', timer: number }

      this.resources = {
        powerNet: 0,
        oxygen: 100,
        water: 60,
        food: 60,
        ore: 120,
        pop: 4,
        popCap: 6,
        morale: 85
      };

      this.layout = { tileSize: 48, offsetX: 0, offsetY: 0 };

      this.initStars();
      this.buildPaletteUI();
      this.bindEvents();
      this.resize();
      this.resetColony();
      this.loop(performance.now());
    }

    initStars() {
      this.stars = Array.from({ length: 90 }, () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.4 + 0.4,
        a: Math.random() * 0.6 + 0.25
      }));
    }

    resetColony() {
      this.grid = [];
      for (let r = 0; r < GRID_ROWS; r++) {
        const row = [];
        for (let c = 0; c < GRID_COLS; c++) {
          let terrain = TERRAIN.REGOLITH;
          const roll = Math.random();
          if (roll < 0.11) terrain = TERRAIN.ICE;
          else if (roll < 0.22) terrain = TERRAIN.MINERAL;
          else if (roll < 0.27) terrain = TERRAIN.CRATER;

          row.push({
            r,
            c,
            terrain,
            building: null
          });
        }
        this.grid.push(row);
      }

      // Starter Command Core area (clear center-left)
      const startR = 4;
      const startC = 4;
      this.grid[startR][startC].terrain = TERRAIN.REGOLITH;
      this.grid[startR][startC + 1].terrain = TERRAIN.REGOLITH;
      this.grid[startR + 1][startC].terrain = TERRAIN.REGOLITH;
      this.grid[startR][startC + 2].terrain = TERRAIN.ICE;
      this.grid[startR + 1][startC + 2].terrain = TERRAIN.MINERAL;

      this.placeBuilding(startR, startC, 'habitat', true);
      this.placeBuilding(startR, startC + 1, 'solar', true);
      this.placeBuilding(startR + 1, startC, 'oxygenator', true);

      const sector = SECTORS[this.currentSector] || SECTORS.alpha;
      this.resources = {
        powerNet: 1,
        oxygen: 100,
        water: 60,
        food: 60,
        ore: sector.ore,
        pop: 4,
        popCap: 6,
        morale: 85
      };

      this.sol = 1;
      this.solTimer = 0;
      this.weather = null;
      this.rovers = [];
      this.particles = [];
      this.meteors = [];
      this.lasers = [];
      this.selectedTile = null;
      this.gameOver = false;

      for (let i = 0; i < 4; i++) this.spawnRover();

      document.getElementById('eventList').innerHTML = '';
      this.logEvent('Outpost G0287 initialized. Systems nominal.', 'good');
      this.updateHUD();
      this.updateInspector();
      this.updateWeatherBanner();
    }

    spawnRover() {
      this.rovers.push({
        x: 4 + Math.random() * 2,
        y: 4 + Math.random() * 2,
        tx: Math.floor(Math.random() * GRID_COLS),
        ty: Math.floor(Math.random() * GRID_ROWS),
        speed: 0.7 + Math.random() * 0.5
      });
    }

    buildPaletteUI() {
      const palette = document.getElementById('buildPalette');
      palette.innerHTML = '';
      BUILDINGS.forEach((b) => {
        const btn = document.createElement('button');
        btn.className = 'build-btn';
        btn.dataset.id = b.id;
        btn.title = `${b.name} (${b.cost} Ore) — ${b.desc}`;
        btn.innerHTML = `
          <span class="tool-key">${b.key}</span>
          <span class="tool-icon">${b.icon}</span>
          <span class="tool-name">${b.name}</span>
          <span class="tool-cost">${b.cost} Ore</span>
        `;
        btn.addEventListener('click', () => this.selectBuild(b.id));
        palette.appendChild(btn);
      });
    }

    bindEvents() {
      window.addEventListener('resize', () => this.resize());

      this.canvas.addEventListener('mousemove', (e) => {
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        this.hoverTile = this.screenToTile(x, y);
      });

      this.canvas.addEventListener('mouseleave', () => {
        this.hoverTile = null;
      });

      this.canvas.addEventListener('click', (e) => {
        if (!this.running || this.gameOver) return;
        const rect = this.canvas.getBoundingClientRect();
        const tile = this.screenToTile(e.clientX - rect.left, e.clientY - rect.top);
        if (!tile) return;

        if (this.demolishMode) {
          this.demolishTile(tile.r, tile.c);
        } else if (this.selectedBuildId) {
          this.placeBuilding(tile.r, tile.c, this.selectedBuildId, false);
        } else {
          this.selectedTile = tile;
          this.updateInspector();
        }
      });

      this.canvas.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this.clearTool();
      });

      document.getElementById('btnDemolish').addEventListener('click', () => {
        this.demolishMode = !this.demolishMode;
        this.selectedBuildId = null;
        this.syncToolButtons();
      });

      document.querySelectorAll('.speed-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.setSpeed(Number(btn.dataset.speed));
        });
      });

      document.getElementById('btnReset').addEventListener('click', () => {
        this.resetColony();
      });

      document.getElementById('btnModalStart').addEventListener('click', () => {
        document.getElementById('modalOverlay').classList.add('hidden');
        if (this.gameOver) this.resetColony();
        this.running = true;
      });

      document.getElementById('btnModalMenu').addEventListener('click', () => {
        document.getElementById('modalOverlay').classList.add('hidden');
        document.getElementById('mainMenu').classList.remove('hidden');
        this.running = false;
      });

      // Main Menu Navigation
      const showMenuView = (viewId) => {
        ['menuHome', 'menuLevels', 'menuSettings', 'menuInstructions'].forEach((id) => {
          document.getElementById(id).classList.toggle('hidden', id !== viewId);
        });
      };

      const launchGame = () => {
        document.getElementById('mainMenu').classList.add('hidden');
        this.resetColony();
        this.running = true;
      };

      document.getElementById('btnMenuPlay').addEventListener('click', launchGame);
      document.getElementById('btnLaunchSelected').addEventListener('click', launchGame);
      document.getElementById('btnMenuLevels').addEventListener('click', () => showMenuView('menuLevels'));
      document.getElementById('btnMenuSettings').addEventListener('click', () => showMenuView('menuSettings'));
      document.getElementById('btnMenuInstructions').addEventListener('click', () => showMenuView('menuInstructions'));
      document.querySelectorAll('[data-back]').forEach((btn) => {
        btn.addEventListener('click', () => showMenuView('menuHome'));
      });

      document.querySelectorAll('.level-card').forEach((card) => {
        card.addEventListener('click', () => {
          document.querySelectorAll('.level-card').forEach((c) => c.classList.remove('selected'));
          card.classList.add('selected');
          this.currentSector = card.dataset.level;
        });
      });

      document.getElementById('setDefaultSpeed').addEventListener('change', (e) => {
        this.setSpeed(Number(e.target.value));
      });
      document.getElementById('setShowGrid').addEventListener('change', (e) => {
        this.settings.showGrid = e.target.checked;
      });
      document.getElementById('setParticles').addEventListener('change', (e) => {
        this.settings.particles = e.target.checked;
      });

      window.addEventListener('keydown', (e) => {
        if (e.key === ' ') {
          e.preventDefault();
          this.setSpeed(this.speed === 0 ? 1 : 0);
        } else if (e.key === 'Escape') {
          this.clearTool();
        } else if (e.key.toLowerCase() === 'x') {
          this.demolishMode = !this.demolishMode;
          this.selectedBuildId = null;
          this.syncToolButtons();
        } else {
          const b = BUILDINGS.find((item) => item.key === e.key);
          if (b) this.selectBuild(b.id);
        }
      });
    }

    setSpeed(s) {
      this.speed = s;
      document.querySelectorAll('.speed-btn').forEach((b) => {
        b.classList.toggle('active', Number(b.dataset.speed) === s);
      });
    }

    selectBuild(id) {
      this.selectedBuildId = this.selectedBuildId === id ? null : id;
      this.demolishMode = false;
      this.syncToolButtons();
    }

    clearTool() {
      this.selectedBuildId = null;
      this.demolishMode = false;
      this.syncToolButtons();
    }

    syncToolButtons() {
      document.querySelectorAll('.build-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.id === this.selectedBuildId);
      });
      document.getElementById('btnDemolish').classList.toggle('active', this.demolishMode);
    }

    resize() {
      const rect = this.canvasWrap.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      this.canvas.width = rect.width * dpr;
      this.canvas.height = rect.height * dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const pad = 24;
      const tileW = Math.floor((rect.width - pad * 2) / GRID_COLS);
      const tileH = Math.floor((rect.height - pad * 2) / GRID_ROWS);
      const tileSize = Math.max(28, Math.min(tileW, tileH));

      this.layout = {
        tileSize,
        offsetX: Math.floor((rect.width - tileSize * GRID_COLS) / 2),
        offsetY: Math.floor((rect.height - tileSize * GRID_ROWS) / 2)
      };
    }

    screenToTile(x, y) {
      const { tileSize, offsetX, offsetY } = this.layout;
      const c = Math.floor((x - offsetX) / tileSize);
      const r = Math.floor((y - offsetY) / tileSize);
      if (r < 0 || r >= GRID_ROWS || c < 0 || c >= GRID_COLS) return null;
      return this.grid[r][c];
    }

    canPlace(tile, def) {
      if (!tile || tile.building) return false;
      if (tile.terrain === TERRAIN.CRATER) return false;
      if (def.requiresTerrain && tile.terrain !== def.requiresTerrain) return false;
      return this.resources.ore >= def.cost;
    }

    placeBuilding(r, c, id, free = false) {
      const tile = this.grid[r][c];
      const def = BUILDINGS.find((b) => b.id === id);
      if (!def || tile.building) return false;
      if (tile.terrain === TERRAIN.CRATER) {
        this.logEvent('Cannot build inside a crater.', 'warn');
        return false;
      }
      if (def.requiresTerrain && tile.terrain !== def.requiresTerrain) {
        this.logEvent(`${def.name} requires ${def.requiresTerrain} terrain.`, 'warn');
        return false;
      }
      if (!free && this.resources.ore < def.cost) {
        this.logEvent(`Not enough Ore for ${def.name} (${def.cost} needed).`, 'warn');
        return false;
      }

      if (!free) this.resources.ore -= def.cost;
      tile.building = {
        id: def.id,
        level: 1,
        enabled: true,
        hp: 100
      };

      this.spawnBurst(c + 0.5, r + 0.5, def.color);
      this.selectedTile = tile;
      this.updateHUD();
      this.updateInspector();
      return true;
    }

    demolishTile(r, c) {
      const tile = this.grid[r][c];
      if (!tile.building) return;
      const def = BUILDINGS.find((b) => b.id === tile.building.id);
      const refund = Math.floor(def.cost * 0.5);
      this.resources.ore += refund;
      tile.building = null;
      this.spawnBurst(c + 0.5, r + 0.5, '#f87171');
      this.logEvent(`Demolished ${def.name} (+${refund} Ore).`);
      this.updateHUD();
      this.updateInspector();
    }

    spawnBurst(gx, gy, color) {
      for (let i = 0; i < 12; i++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 0.6 + Math.random() * 1.8;
        this.particles.push({
          x: gx,
          y: gy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.6,
          color
        });
      }
    }

    logEvent(msg, type = 'info') {
      const list = document.getElementById('eventList');
      const li = document.createElement('li');
      li.className = type;
      li.textContent = `[Sol ${this.sol}] ${msg}`;
      list.prepend(li);
      while (list.children.length > 25) list.removeChild(list.lastChild);
    }

    simulateTick() {
      let powerProd = 0;
      let powerUse = 0;
      let oxyNet = 0;
      let waterNet = 0;
      let foodNet = 0;
      let oreNet = 0;
      let popCap = 2; // base landing pod
      let labs = 0;

      const solarMult = this.weather?.type === 'dust' ? 0.45 : this.weather?.type === 'flare' ? 1.5 : 1;

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const b = this.grid[r][c].building;
          if (!b || !b.enabled) continue;
          const def = BUILDINGS.find((d) => d.id === b.id);
          const mult = b.level;

          if (def.power > 0) {
            powerProd += def.id === 'solar' ? def.power * mult * solarMult : def.power * mult;
          } else {
            powerUse += Math.abs(def.power) * mult;
          }

          popCap += def.popCap * mult;
          if (def.id === 'lab') labs += mult;
        }
      }

      const powerNet = Math.round(powerProd - powerUse);
      const powered = powerNet >= 0;

      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const b = this.grid[r][c].building;
          if (!b || !b.enabled) continue;
          const def = BUILDINGS.find((d) => d.id === b.id);
          const mult = b.level * (powered ? 1 : 0.35);

          oxyNet += def.oxygen * mult;
          waterNet += def.water * mult;
          foodNet += def.food * mult;
          oreNet += def.ore * mult;
        }
      }

      // Crew consumption
      oxyNet -= this.resources.pop * 0.25;
      waterNet -= this.resources.pop * 0.2;
      foodNet -= this.resources.pop * 0.2;

      this.resources.powerNet = powerNet;
      this.resources.popCap = popCap;
      this.resources.oxygen = Math.max(0, Math.min(100, this.resources.oxygen + oxyNet * 0.5));
      this.resources.water = Math.max(0, this.resources.water + waterNet * 0.5);
      this.resources.food = Math.max(0, this.resources.food + foodNet * 0.5);
      this.resources.ore = Math.max(0, this.resources.ore + oreNet * 0.5);

      // Morale
      let moraleTarget = 75 + labs * 6 + (powered ? 10 : -20);
      if (this.resources.oxygen < 30 || this.resources.food < 15 || this.resources.water < 15) {
        moraleTarget -= 25;
      }
      moraleTarget = Math.max(0, Math.min(100, moraleTarget));
      this.resources.morale += (moraleTarget - this.resources.morale) * 0.1;

      if (this.resources.oxygen <= 0) {
        this.endGame('OXYGEN DEPLETED', 'Life support failed on Outpost G0287.');
      }

      this.updateHUD();
    }

    advanceSol() {
      this.sol += 1;

      // Population growth
      if (this.resources.pop < this.resources.popCap && this.resources.food > 20 && this.resources.oxygen > 50) {
        this.resources.pop += 1;
        this.spawnRover();
        this.logEvent(`New colonist arrived! Crew: ${this.resources.pop}/${this.resources.popCap}`, 'good');
      }

      // Random events
      const roll = Math.random();
      if (roll < 0.22) {
        this.weather = { type: 'dust', timer: 12 };
        this.logEvent('Dust storm! Solar output reduced to 45%.', 'warn');
      } else if (roll < 0.36) {
        this.weather = { type: 'flare', timer: 10 };
        this.logEvent('Solar flare! Solar arrays boosted to 150%.', 'good');
      } else if (roll < 0.52) {
        this.spawnMeteor();
      } else if (roll < 0.65) {
        const bonus = 25 + Math.floor(Math.random() * 20);
        this.resources.ore += bonus;
        this.logEvent(`Orbital supply pod landed (+${bonus} Ore).`, 'good');
      }

      this.updateWeatherBanner();
    }

    spawnMeteor() {
      const targetR = Math.floor(Math.random() * GRID_ROWS);
      const targetC = Math.floor(Math.random() * GRID_COLS);
      this.meteors.push({
        x: targetC + 4,
        y: -2,
        tx: targetC + 0.5,
        ty: targetR + 0.5,
        r: targetR,
        c: targetC,
        progress: 0
      });
      this.logEvent('Meteoroid detected on collision course!', 'danger');
    }

    updateWeatherBanner() {
      const banner = document.getElementById('weatherBanner');
      if (!this.weather) {
        banner.classList.add('hidden');
        return;
      }
      banner.classList.remove('hidden');
      banner.textContent =
        this.weather.type === 'dust'
          ? '⚠ DUST STORM — SOLAR OUTPUT 45%'
          : '☀ SOLAR FLARE — SOLAR OUTPUT 150%';
    }

    endGame(title, desc) {
      this.gameOver = true;
      this.running = false;
      document.getElementById('modalTitle').textContent = title;
      document.getElementById('modalDesc').textContent = `${desc} Survived ${this.sol} Sols with ${this.resources.pop} crew.`;
      document.getElementById('btnModalStart').textContent = 'PLAY AGAIN';
      document.getElementById('modalOverlay').classList.remove('hidden');
    }

    updateHUD() {
      const pEl = document.getElementById('valPower');
      pEl.textContent = (this.resources.powerNet >= 0 ? '+' : '') + this.resources.powerNet;
      pEl.className = 'res-val ' + (this.resources.powerNet < 0 ? 'low' : 'good');

      const oEl = document.getElementById('valOxygen');
      oEl.textContent = `${Math.round(this.resources.oxygen)}%`;
      oEl.className = 'res-val ' + (this.resources.oxygen < 30 ? 'low' : '');

      document.getElementById('valWater').textContent = Math.floor(this.resources.water);
      document.getElementById('valFood').textContent = Math.floor(this.resources.food);
      document.getElementById('valOre').textContent = Math.floor(this.resources.ore);
      document.getElementById('valPop').textContent = `${this.resources.pop}/${this.resources.popCap}`;
      document.getElementById('valMorale').textContent = `${Math.round(this.resources.morale)}%`;
      document.getElementById('valSol').textContent = this.sol;

      document.querySelectorAll('.build-btn').forEach((btn) => {
        const def = BUILDINGS.find((b) => b.id === btn.dataset.id);
        btn.classList.toggle('disabled', this.resources.ore < def.cost);
      });
    }

    updateInspector() {
      const box = document.getElementById('inspectorContent');
      const tile = this.selectedTile;
      if (!tile) {
        box.className = 'inspector-empty';
        box.textContent = 'Click any tile or structure to inspect, toggle power, or upgrade.';
        return;
      }

      box.className = '';
      if (!tile.building) {
        box.innerHTML = `
          <div class="insp-title">Sector (${tile.c + 1}, ${tile.r + 1})</div>
          <div class="insp-sub">Terrain: <strong>${tile.terrain.toUpperCase()}</strong></div>
          <div class="inspector-empty">Empty sector ready for construction.</div>
        `;
        return;
      }

      const b = tile.building;
      const def = BUILDINGS.find((d) => d.id === b.id);
      const upgCost = def.cost * b.level;

      box.innerHTML = `
        <div class="insp-title">
          <span>${def.icon} ${def.name}</span>
          <span>Lv.${b.level}</span>
        </div>
        <div class="insp-sub">${def.desc}</div>
        <div class="insp-stats">
          <div>Status: <strong>${b.enabled ? 'ONLINE' : 'OFFLINE'}</strong></div>
          <div>Integrity: <strong>${b.hp}%</strong></div>
        </div>
        <div class="insp-actions">
          <button class="insp-btn" id="btnTogglePower">${b.enabled ? 'Power Off' : 'Power On'}</button>
          <button class="insp-btn" id="btnUpgrade">Upgrade (${upgCost})</button>
          <button class="insp-btn danger" id="btnInspDemolish">Scrap</button>
        </div>
      `;

      document.getElementById('btnTogglePower').onclick = () => {
        b.enabled = !b.enabled;
        this.updateInspector();
      };
      document.getElementById('btnUpgrade').onclick = () => {
        if (this.resources.ore < upgCost) {
          this.logEvent(`Need ${upgCost} Ore to upgrade ${def.name}.`, 'warn');
          return;
        }
        this.resources.ore -= upgCost;
        b.level += 1;
        this.spawnBurst(tile.c + 0.5, tile.r + 0.5, '#38bdf8');
        this.updateHUD();
        this.updateInspector();
      };
      document.getElementById('btnInspDemolish').onclick = () => {
        this.demolishTile(tile.r, tile.c);
      };
    }

    update(dt) {
      if (!this.running || this.speed === 0 || this.gameOver) return;
      const scaledDt = dt * this.speed;

      this.simAccum += scaledDt;
      if (this.simAccum >= 1) {
        this.simAccum -= 1;
        this.simulateTick();
      }

      this.solTimer += scaledDt;
      if (this.solTimer >= SOL_DURATION) {
        this.solTimer -= SOL_DURATION;
        this.advanceSol();
      }

      if (this.weather) {
        this.weather.timer -= scaledDt;
        if (this.weather.timer <= 0) {
          this.weather = null;
          this.updateWeatherBanner();
        }
      }

      // Rovers
      for (const rv of this.rovers) {
        const dx = rv.tx - rv.x;
        const dy = rv.ty - rv.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 0.15) {
          rv.tx = Math.random() * (GRID_COLS - 1) + 0.5;
          rv.ty = Math.random() * (GRID_ROWS - 1) + 0.5;
        } else {
          rv.x += (dx / dist) * rv.speed * scaledDt;
          rv.y += (dy / dist) * rv.speed * scaledDt;
        }
      }

      // Meteors & Turret interception
      for (let i = this.meteors.length - 1; i >= 0; i--) {
        const m = this.meteors[i];
        m.progress += scaledDt * 0.45;

        // Check turret range
        let intercepted = false;
        if (m.progress > 0.45) {
          for (let r = 0; r < GRID_ROWS; r++) {
            for (let c = 0; c < GRID_COLS; c++) {
              const b = this.grid[r][c].building;
              if (b && b.id === 'turret' && b.enabled && Math.hypot(c - m.c, r - m.r) <= 4.5) {
                const mx = m.x + (m.tx - m.x) * m.progress;
                const my = m.y + (m.ty - m.y) * m.progress;
                this.lasers.push({ x1: c + 0.5, y1: r + 0.5, x2: mx, y2: my, life: 0.25 });
                this.spawnBurst(mx, my, '#f87171');
                this.logEvent('Defence Turret intercepted meteoroid!', 'good');
                this.meteors.splice(i, 1);
                intercepted = true;
                break;
              }
            }
            if (intercepted) break;
          }
        }
        if (intercepted) continue;

        if (m.progress >= 1) {
          const tile = this.grid[m.r][m.c];
          if (tile.building) {
            tile.building = null;
            this.logEvent(`Meteor impact destroyed structure at (${m.c + 1}, ${m.r + 1})!`, 'danger');
          } else {
            tile.terrain = TERRAIN.CRATER;
          }
          this.spawnBurst(m.tx, m.ty, '#fb923c');
          this.meteors.splice(i, 1);
          this.updateInspector();
        }
      }

      // Particles & Lasers
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const p = this.particles[i];
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.life -= dt;
        if (p.life <= 0) this.particles.splice(i, 1);
      }

      for (let i = this.lasers.length - 1; i >= 0; i--) {
        this.lasers[i].life -= dt;
        if (this.lasers[i].life <= 0) this.lasers.splice(i, 1);
      }
    }

    render() {
      const ctx = this.ctx;
      const w = this.canvas.clientWidth;
      const h = this.canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Stars
      for (const s of this.stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${s.a})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      const { tileSize, offsetX, offsetY } = this.layout;

      // Grid
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const tile = this.grid[r][c];
          const x = offsetX + c * tileSize;
          const y = offsetY + r * tileSize;

          if (tile.terrain === TERRAIN.ICE) ctx.fillStyle = '#0f294a';
          else if (tile.terrain === TERRAIN.MINERAL) ctx.fillStyle = '#291e14';
          else if (tile.terrain === TERRAIN.CRATER) ctx.fillStyle = '#080c17';
          else ctx.fillStyle = '#111a2e';

          ctx.fillRect(x + 1, y + 1, tileSize - 2, tileSize - 2);
          ctx.strokeStyle = 'rgba(78, 137, 204, 0.16)';
          ctx.strokeRect(x + 1, y + 1, tileSize - 2, tileSize - 2);

          if (tile.terrain === TERRAIN.ICE) {
            ctx.fillStyle = 'rgba(96, 165, 250, 0.35)';
            ctx.beginPath();
            ctx.arc(x + tileSize * 0.5, y + tileSize * 0.5, tileSize * 0.18, 0, Math.PI * 2);
            ctx.fill();
          } else if (tile.terrain === TERRAIN.MINERAL) {
            ctx.fillStyle = 'rgba(251, 146, 60, 0.4)';
            ctx.fillRect(x + tileSize * 0.35, y + tileSize * 0.35, tileSize * 0.3, tileSize * 0.3);
          }

          if (tile.building) {
            const def = BUILDINGS.find((d) => d.id === tile.building.id);
            ctx.fillStyle = tile.building.enabled ? def.color : '#475569';
            ctx.globalAlpha = 0.25;
            ctx.fillRect(x + 4, y + 4, tileSize - 8, tileSize - 8);
            ctx.globalAlpha = 1;

            ctx.strokeStyle = tile.building.enabled ? def.color : '#64748b';
            ctx.lineWidth = 2;
            ctx.strokeRect(x + 4, y + 4, tileSize - 8, tileSize - 8);
            ctx.lineWidth = 1;

            ctx.font = `${Math.floor(tileSize * 0.46)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(def.icon, x + tileSize / 2, y + tileSize / 2 + 1);
          }
        }
      }

      // Hover preview
      if (this.hoverTile) {
        const { r, c } = this.hoverTile;
        const x = offsetX + c * tileSize;
        const y = offsetY + r * tileSize;
        let stroke = 'rgba(255,255,255,0.45)';
        if (this.selectedBuildId) {
          const def = BUILDINGS.find((d) => d.id === this.selectedBuildId);
          stroke = this.canPlace(this.hoverTile, def) ? '#34d399' : '#f87171';
        } else if (this.demolishMode) {
          stroke = '#f87171';
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 2, y + 2, tileSize - 4, tileSize - 4);
        ctx.lineWidth = 1;
      }

      // Rovers
      ctx.fillStyle = '#e2e8f0';
      for (const rv of this.rovers) {
        ctx.beginPath();
        ctx.arc(offsetX + rv.x * tileSize, offsetY + rv.y * tileSize, 3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Meteors
      for (const m of this.meteors) {
        const mx = m.x + (m.tx - m.x) * m.progress;
        const my = m.y + (m.ty - m.y) * m.progress;
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(offsetX + mx * tileSize, offsetY + my * tileSize, 5, 0, Math.PI * 2);
        ctx.fill();
      }

      // Lasers
      ctx.strokeStyle = '#f87171';
      ctx.lineWidth = 2.5;
      for (const l of this.lasers) {
        ctx.beginPath();
        ctx.moveTo(offsetX + l.x1 * tileSize, offsetY + l.y1 * tileSize);
        ctx.lineTo(offsetX + l.x2 * tileSize, offsetY + l.y2 * tileSize);
        ctx.stroke();
      }
      ctx.lineWidth = 1;

      // Particles
      for (const p of this.particles) {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillRect(offsetX + p.x * tileSize - 2, offsetY + p.y * tileSize - 2, 4, 4);
      }
      ctx.globalAlpha = 1;
    }

    loop(now) {
      const dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
      this.lastTime = now;
      if (!document.getElementById('mainMenu').classList.contains('hidden')) {
        this.menuBg.render(dt);
      }
      this.update(dt);
      this.render();
      requestAnimationFrame((t) => this.loop(t));
    }
  }

  window.addEventListener('DOMContentLoaded', () => {
    new ColonyGame();
  });
})();
