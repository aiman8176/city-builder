import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { CityService } from '../../services/city';
import { AuthService } from '../../services/auth';
import { HttpClient } from '@angular/common/http';

const GRID_SIZE = 50;
const TILE_SIZE = 48;

// ─── Asset paths ────────────────────────────────────────────────────
const T = 'assets/tiles/';

// Grass variants
const GRASS_TILES = [`${T}tile_0050.png`];

// Water tile
const WATER_TILE = `${T}tile_0042.png`;

// Beach/shore tiles (cardinal edges)
const BEACH_TILES = {
  center:       `${T}tile_0050.png`,
  topLeft:      `${T}tile_0037.png`,
  top:          `${T}tile_0038.png`,
  topRight:     `${T}tile_0039.png`,
  left:         `${T}tile_0049.png`,
  right:        `${T}tile_0051.png`,
  bottomLeft:   `${T}tile_0061.png`,
  bottom:       `${T}tile_0062.png`,
  bottomRight:  `${T}tile_0063.png`,
  islandSmall:  `${T}tile_0064.png`,
  islandTiny:   `${T}tile_0065.png`,
};

// Diagonal water corners (water only on diagonal)
const DIAG_WATER = {
  topLeft:     `${T}tile_0053.png`,
  topRight:    `${T}tile_0052.png`,
  bottomLeft:  `${T}tile_0041.png`,
  bottomRight: `${T}tile_0040.png`,
};

// Road tiles (neighbour‑aware)
const ROAD_TILES = {
  isolated:   `${T}tile_0111.png`,
  endN:       `${T}tile_0112.png`,
  endS:       `${T}tile_0100.png`,
  endW:       `${T}tile_0113.png`,
  endE:       `${T}tile_0101.png`,
  cornerES:   `${T}tile_0073.png`,
  cornerWS:   `${T}tile_0075.png`,
  cornerEN:   `${T}tile_0097.png`,
  cornerWN:   `${T}tile_0099.png`,
  tMissingW:  `${T}tile_0076.png`,
  tMissingE:  `${T}tile_0077.png`,
  tMissingN:  `${T}tile_0088.png`,
  tMissingS:  `${T}tile_0089.png`,
  cross:      `${T}tile_0086.png`,
  straightVa: `${T}tile_0085.png`,
  straightVb: `${T}tile_0087.png`,
  straightHa: `${T}tile_0074.png`,
  straightHb: `${T}tile_0098.png`,
};

// Building PNGs
const BUILDING_IMAGES = {
  'House':           `${T}house.png`,
  'Apartment Block': `${T}ablock.png`,
  'Farm':            `${T}farm.png`,
  'Factory':         `${T}factory.png`,
};

// ─── Road tile selector ─────────────────────────────────────────────
function getRoadTile(n: boolean, s: boolean, e: boolean, w: boolean, x: number, y: number): string {
  const count = [n, s, e, w].filter(Boolean).length;

  if (count === 0) return ROAD_TILES.isolated;

  if (count === 1) {
    if (n) return ROAD_TILES.endN;
    if (s) return ROAD_TILES.endS;
    if (w) return ROAD_TILES.endW;
    return ROAD_TILES.endE;
  }

  if (count === 2) {
    if (n && s) return (x + y) % 2 === 0 ? ROAD_TILES.straightVa : ROAD_TILES.straightVb;
    if (e && w) return (x + y) % 2 === 0 ? ROAD_TILES.straightHa : ROAD_TILES.straightHb;
    if (e && s) return ROAD_TILES.cornerES;
    if (w && s) return ROAD_TILES.cornerWS;
    if (e && n) return ROAD_TILES.cornerEN;
    return ROAD_TILES.cornerWN;
  }

  if (count === 3) {
    if (!w) return ROAD_TILES.tMissingW;
    if (!e) return ROAD_TILES.tMissingE;
    if (!n) return ROAD_TILES.tMissingN;
    return ROAD_TILES.tMissingS;
  }

  return ROAD_TILES.cross;
}

@Component({
  selector: 'app-game',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './game.html',
  styleUrl: './game.scss'
})
export class GameComponent implements OnInit, OnDestroy, AfterViewInit {
  @ViewChild('gameCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  Math = Math;

  city: any = null;
  buildings: any[] = [];
  stats: any = null;

  balance = 0;
  incomePerSec = 0;
  population = 0;

  selectedBuilding: any = null;
  selectedTool: 'build' | 'sell' | 'terraform' = 'build';
  selectedTerrain = 'River';
  activeTab: 'shop' | 'stats' | 'terraform' = 'shop';

  hoveredTile: { x: number, y: number } | null = null;
  selectedPlacedBuilding: any = null;

  errorMsg = '';
  successMsg = '';

  offsetX = 0;
  offsetY = 0;
  isDragging = false;
  dragStartX = 0;
  dragStartY = 0;
  lastMouseX = 0;
  lastMouseY = 0;
  scale = 1;

  placedMap: Map<string, any> = new Map();
  terrainMap: Map<string, string> = new Map();

  private imgCache: Map<string, HTMLImageElement> = new Map();
  private incomeInterval: any;
  private saveInterval: any;
  private animFrame: any;
  username = '';

  constructor(
    private cityService: CityService,
    private authService: AuthService,
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit() {
    this.preloadAllImages();
    this.authService.me().subscribe({
      next: (u: any) => { this.username = u.username; },
      error: () => this.router.navigate(['/login'])
    });
    this.loadCity();
    this.loadBuildings();
    // Poll for donations
    setInterval(() => {
      this.http.get<any[]>('http://localhost:5029/api/donation/received', { withCredentials: true })
        .subscribe(donations => {
          for (const d of donations) {
            this.showSuccess(`💝 ${d.from} donated €${d.amount} to your city!`);
            this.balance += d.amount;
          }
        });
    }, 30000);
  }

  ngAfterViewInit() {
    this.startRenderLoop();
  }

  ngOnDestroy() {
    clearInterval(this.incomeInterval);
    clearInterval(this.saveInterval);
    cancelAnimationFrame(this.animFrame);
  }

  preloadAllImages() {
    const allPaths = [
      ...GRASS_TILES,
      WATER_TILE,
      ...Object.values(BEACH_TILES),
      ...Object.values(DIAG_WATER),
      ...Object.values(ROAD_TILES),
      ...Object.values(BUILDING_IMAGES),
    ];
    for (const path of allPaths) {
      if (!this.imgCache.has(path)) {
        const img = new Image();
        img.src = path;
        img.onerror = () => console.warn(`Failed to load image: ${path}`);
        this.imgCache.set(path, img);
      }
    }
  }

  img(path: string): HTMLImageElement | undefined {
    return this.imgCache.get(path);
  }

  loadCity() {
    this.cityService.getMyCity().subscribe({
      next: (city: any) => {
        this.city = city;
        this.balance = city.balance;
        this.placedMap.clear();
        this.terrainMap.clear();
        for (const pb of city.placedBuildings) {
          this.placedMap.set(`${pb.x},${pb.y}`, pb);
        }
        for (const t of city.tiles ?? []) {
          this.terrainMap.set(`${t.x},${t.y}`, t.terrainType);
        }
        this.recalcIncome();
        this.startIncomeTick();
        this.startAutoSave();
        this.loadStats();
      },
      error: () => this.showError('Failed to load city.')
    });
  }

  loadBuildings() {
    this.cityService.getBuildings().subscribe({
      next: (b: any[]) => {
        this.buildings = b.filter(bld => bld.name !== 'Highway');
      },
      error: () => this.showError('Failed to load buildings.')
    });
  }

  loadStats() {
    this.cityService.getStats().subscribe({
      next: (s: any) => {
        this.stats = s;
        this.population = s.population;
        this.incomePerSec = s.incomePerSec;
      }
    });
  }

  recalcIncome() {
    this.incomePerSec = 0;
    for (const [, pb] of this.placedMap) {
      this.incomePerSec += pb.building?.incomePerSecond ?? 0;
    }
  }

  startIncomeTick() {
    clearInterval(this.incomeInterval);
    this.incomeInterval = setInterval(() => {
      this.balance += this.incomePerSec;
    }, 1000);
  }

  startAutoSave() {
    clearInterval(this.saveInterval);
    this.saveInterval = setInterval(() => {
      this.cityService.updateBalance(Math.floor(this.balance)).subscribe();
    }, 30000);
  }

  startRenderLoop() {
    const draw = () => { this.render(); this.animFrame = requestAnimationFrame(draw); };
    draw();
  }

  private hasRoad(x: number, y: number): boolean {
    const pb = this.placedMap.get(`${x},${y}`);
    return pb?.building?.name === 'Road';
  }

  private isWater(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return true;
    return (this.terrainMap.get(`${x},${y}`) ?? 'Grass') === 'River';
  }

  getGrassTile(x: number, y: number): string {
    // 8-direction water check
    const nw = this.isWater(x-1, y-1);
    const n  = this.isWater(x,   y-1);
    const ne = this.isWater(x+1, y-1);
    const w  = this.isWater(x-1, y);
    const e  = this.isWater(x+1, y);
    const sw = this.isWater(x-1, y+1);
    const s  = this.isWater(x,   y+1);
    const se = this.isWater(x+1, y+1);

    const cardinalWater = [n, s, e, w].filter(Boolean).length;

    // Fully surrounded by water (tiny island)
    if (cardinalWater === 4) return BEACH_TILES.islandTiny;
    if (cardinalWater === 3) return BEACH_TILES.islandSmall;

    // Cardinal edges (two sides or single side)
    if (n && w) return BEACH_TILES.topLeft;
    if (n && e) return BEACH_TILES.topRight;
    if (s && w) return BEACH_TILES.bottomLeft;
    if (s && e) return BEACH_TILES.bottomRight;
    if (n) return BEACH_TILES.top;
    if (s) return BEACH_TILES.bottom;
    if (w) return BEACH_TILES.left;
    if (e) return BEACH_TILES.right;

    // Diagonal‑only water (no cardinal water)
    if (nw && !n && !w) return DIAG_WATER.topLeft;
    if (ne && !n && !e) return DIAG_WATER.topRight;
    if (sw && !s && !w) return DIAG_WATER.bottomLeft;
    if (se && !s && !e) return DIAG_WATER.bottomRight;

    // Plain grass
    return GRASS_TILES[(x * 3 + y * 7) % GRASS_TILES.length];
  }

  render() {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = canvas.offsetWidth;
    canvas.height = canvas.offsetHeight;

    // Water background pattern
    const waterImg = this.img(WATER_TILE);
    if (waterImg?.complete && waterImg.naturalWidth > 0) {
      const pattern = ctx.createPattern(waterImg, 'repeat');
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
    } else {
      ctx.fillStyle = '#1a6fa8';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    ctx.save();
    ctx.translate(this.offsetX, this.offsetY);
    ctx.scale(this.scale, this.scale);

    const ts = TILE_SIZE;

    for (let y = 0; y < GRID_SIZE; y++) {
      for (let x = 0; x < GRID_SIZE; x++) {
        const px = x * ts;
        const py = y * ts;
        const key = `${x},${y}`;
        const terrain = this.terrainMap.get(key) ?? 'Grass';
        const placed = this.placedMap.get(key);

        // Choose terrain tile
        let terrainPath: string;
        if (terrain === 'River') {
          terrainPath = WATER_TILE;
        } else if (terrain === 'Beach') {
          terrainPath = BEACH_TILES.bottom; // sandy beach tile
        } else {
          terrainPath = this.getGrassTile(x, y);
        }

        const terrainImg = this.img(terrainPath);
        if (terrainImg?.complete && terrainImg.naturalWidth > 0) {
          ctx.drawImage(terrainImg, px, py, ts, ts);
        } else {
          ctx.fillStyle = terrain === 'River' ? '#1a6fa8' : terrain === 'Beach' ? '#d4a84b' : '#5a9e3a';
          ctx.fillRect(px, py, ts, ts);
        }

        // Roads (PNG based)
        if (placed?.building?.name === 'Road') {
          const roadPath = getRoadTile(
            this.hasRoad(x, y-1),
            this.hasRoad(x, y+1),
            this.hasRoad(x+1, y),
            this.hasRoad(x-1, y),
            x, y
          );
          const roadImg = this.img(roadPath);
          if (roadImg?.complete && roadImg.naturalWidth > 0) {
            ctx.drawImage(roadImg, px, py, ts, ts);
          }
        }
        // Other buildings (PNG based)
        else if (placed) {
          const buildingName = placed.building?.name;
          const imgPath = BUILDING_IMAGES[buildingName as keyof typeof BUILDING_IMAGES];
          if (imgPath) {
            const buildingImg = this.img(imgPath);
            if (buildingImg?.complete && buildingImg.naturalWidth > 0) {
              // Scale to fit tile while preserving aspect ratio
              const imgAspect = buildingImg.naturalWidth / buildingImg.naturalHeight;
              let drawW = ts, drawH = ts;
              let offX = 0, offY = 0;
              if (imgAspect > 1) {
                drawH = ts / imgAspect;
                offY = (ts - drawH) / 2;
              } else {
                drawW = ts * imgAspect;
                offX = (ts - drawW) / 2;
              }
              ctx.drawImage(buildingImg, px + offX, py + offY, drawW, drawH);
            } else {
              // Fallback rectangle
              ctx.fillStyle = '#888';
              ctx.fillRect(px, py, ts, ts);
              ctx.fillStyle = '#fff';
              ctx.font = 'bold 20px sans-serif';
              ctx.fillText('?', px + ts/2 - 8, py + ts/2 + 8);
            }
          } else {
            // Unknown building type
            ctx.fillStyle = '#aa88ff';
            ctx.fillRect(px, py, ts, ts);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 16px sans-serif';
            ctx.fillText(buildingName?.[0] || '?', px + ts/2 - 8, py + ts/2 + 8);
          }
        }

        // Hover highlight
        if (this.hoveredTile?.x === x && this.hoveredTile?.y === y) {
          ctx.fillStyle = 'rgba(255,255,255,0.2)';
          ctx.fillRect(px, py, ts, ts);
          ctx.strokeStyle = 'rgba(255,255,255,0.7)';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
        }
      }
    }

    ctx.restore();
  }

  onCanvasMouseDown(e: MouseEvent) {
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  }

  onCanvasMouseMove(e: MouseEvent) {
    this.hoveredTile = this.getTileFromMouse(e);
    if (this.isDragging && (e.buttons === 2 || e.buttons === 4)) {
      this.offsetX += e.clientX - this.lastMouseX;
      this.offsetY += e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  }

  onCanvasMouseUp(e: MouseEvent) {
    this.isDragging = false;
    if (e.button === 2) return;
    const dx = Math.abs(e.clientX - this.dragStartX);
    const dy = Math.abs(e.clientY - this.dragStartY);
    if (dx > 5 || dy > 5) return;
    const tile = this.getTileFromMouse(e);
    if (!tile) return;
    this.handleTileClick(tile.x, tile.y);
  }

  onCanvasWheel(e: WheelEvent) {
    e.preventDefault();
    this.scale = Math.min(3, Math.max(0.2, this.scale * (e.deltaY > 0 ? 0.9 : 1.1)));
  }

  onCanvasContextMenu(e: MouseEvent) { e.preventDefault(); }

  getTileFromMouse(e: MouseEvent): { x: number, y: number } | null {
    const canvas = this.canvasRef.nativeElement;
    const rect = canvas.getBoundingClientRect();
    const mx = (e.clientX - rect.left - this.offsetX) / this.scale;
    const my = (e.clientY - rect.top - this.offsetY) / this.scale;
    const x = Math.floor(mx / TILE_SIZE);
    const y = Math.floor(my / TILE_SIZE);
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return null;
    return { x, y };
  }

  handleTileClick(x: number, y: number) {
    const key = `${x},${y}`;
    if (this.selectedTool === 'terraform') { this.doTerraform(x, y); return; }
    if (this.selectedTool === 'sell') {
      const placed = this.placedMap.get(key);
      if (placed) this.sellBuilding(placed);
      else this.showError('No building on this tile.');
      return;
    }
    if (this.selectedBuilding) {
      this.doPlaceBuilding(x, y);
    } else {
      this.selectedPlacedBuilding = this.placedMap.get(key) ?? null;
    }
  }

  doPlaceBuilding(x: number, y: number) {
    const key = `${x},${y}`;
    if (this.placedMap.has(key)) { this.showError('Tile already occupied.'); return; }
    const terrain = this.terrainMap.get(key) ?? 'Grass';
    if (terrain === 'River' || terrain === 'Beach') {
      this.showError('Cannot build on water or beach.');
      return;
    }
    if (this.balance < this.selectedBuilding.cost) { this.showError('Not enough money.'); return; }
    this.cityService.placeBuilding(this.selectedBuilding.id, x, y).subscribe({
      next: (placed: any) => {
        placed.building = this.selectedBuilding;
        this.placedMap.set(key, placed);
        this.balance -= this.selectedBuilding.cost;
        this.recalcIncome();
        this.loadStats();
        this.showSuccess(`Placed ${this.selectedBuilding.name}!`);
      },
      error: (e: any) => this.showError(e.error ?? 'Could not place building.')
    });
  }

  sellBuilding(placed: any) {
    const refund = placed.building.cost * 0.5;
    this.cityService.removeBuilding(placed.id).subscribe({
      next: () => {
        this.placedMap.delete(`${placed.x},${placed.y}`);
        this.balance += refund;
        this.recalcIncome();
        this.loadStats();
        this.selectedPlacedBuilding = null;
        this.showSuccess(`Sold for €${refund.toFixed(0)}`);
      },
      error: (e: any) => this.showError(e.error ?? 'Could not sell.')
    });
  }

  doTerraform(x: number, y: number) {
    const costs: Record<string, number> = { River: 30, Grass: 10 };
    const cost = costs[this.selectedTerrain];
    if (!cost) {
      this.showError('Invalid terrain selection.');
      return;
    }
    if (this.balance < cost) { this.showError('Not enough money.'); return; }
    this.cityService.terraform(x, y, this.selectedTerrain).subscribe({
      next: () => {
        this.terrainMap.set(`${x},${y}`, this.selectedTerrain);
        this.balance -= cost;
        this.showSuccess(`Terraformed to ${this.selectedTerrain}!`);
      },
      error: (e: any) => this.showError(e.error ?? 'Could not terraform.')
    });
  }

  selectBuilding(b: any) {
    this.selectedBuilding = b;
    this.selectedTool = 'build';
    this.selectedPlacedBuilding = null;
  }

  setTool(tool: 'build' | 'sell' | 'terraform') {
    this.selectedTool = tool;
    if (tool !== 'build') this.selectedBuilding = null;
  }

  buildingType(b: any): string {
    return b.buildingType ?? 'Residential';
  }

  logout() {
    this.cityService.updateBalance(Math.floor(this.balance)).subscribe(() => {
      this.authService.logout().subscribe(() => this.router.navigate(['/login']));
    });
  }

  showError(msg: string) {
    this.errorMsg = msg; this.successMsg = '';
    setTimeout(() => this.errorMsg = '', 3000);
  }

  showSuccess(msg: string) {
    this.successMsg = msg; this.errorMsg = '';
    setTimeout(() => this.successMsg = '', 3000);
  }

  get formattedBalance(): string {
    return `€${Math.floor(this.balance).toLocaleString()}`;
  }

  goToLeaderboard() {
    this.http.get<any[]>('http://localhost:5029/api/leaderboard', { withCredentials: true })
      .subscribe((entries: any[]) => {
        this.router.navigate(['/leaderboard'], { state: { entries } });
      });
  }
}
