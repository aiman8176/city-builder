import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { LeaderboardService } from '../../services/leaderboard';

const GRID_SIZE = 50;
const TILE_SIZE = 48;

const T = 'assets/tiles/';

const GRASS_TILES = [`${T}tile_0050.png`];

const WATER_TILE = `${T}tile_0042.png`;

const BEACH_TILES = {
  center:      `${T}tile_0050.png`,
  topLeft:     `${T}tile_0037.png`,
  top:         `${T}tile_0038.png`,
  topRight:    `${T}tile_0039.png`,
  left:        `${T}tile_0049.png`,
  right:       `${T}tile_0051.png`,
  bottomLeft:  `${T}tile_0061.png`,
  bottom:      `${T}tile_0062.png`,
  bottomRight: `${T}tile_0063.png`,
  islandSmall: `${T}tile_0064.png`,
  islandTiny:  `${T}tile_0065.png`,
};

const DIAG_WATER = {
  topLeft:     `${T}tile_0053.png`,
  topRight:    `${T}tile_0052.png`,
  bottomLeft:  `${T}tile_0041.png`,
  bottomRight: `${T}tile_0040.png`,
};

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

const BUILDING_IMAGES: Record<string, string> = {
  'House':           `${T}house.png`,
  'Apartment Block': `${T}ablock.png`,
  'Farm':            `${T}farm.png`,
  'Factory':         `${T}factory.png`,
};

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
  selector: 'app-city-view',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './city-view.html',
  styleUrl: './city-view.scss'
})
export class CityViewComponent implements OnInit, AfterViewInit, OnDestroy {
  @ViewChild('viewCanvas') canvasRef!: ElementRef<HTMLCanvasElement>;

  Math = Math;

  city: any = null;
  placedMap: Map<string, any> = new Map();
  terrainMap: Map<string, string> = new Map();

  offsetX = 0;
  offsetY = 0;
  scale = 1;
  isDragging = false;
  dragStartX = 0;
  dragStartY = 0;
  lastMouseX = 0;
  lastMouseY = 0;

  private imgCache: Map<string, HTMLImageElement> = new Map();
  private animFrame: any;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private http: HttpClient,
    private lb: LeaderboardService
  ) {}

  ngOnInit() {
    const userId = Number(this.route.snapshot.paramMap.get('userId'));
    this.lb.getCityByUser(userId).subscribe({
      next: (city: any) => {
        this.city = city;
        for (const pb of city.placedBuildings ?? []) {
          this.placedMap.set(`${pb.x},${pb.y}`, pb);
        }
        for (const t of city.tiles ?? []) {
          this.terrainMap.set(`${t.x},${t.y}`, t.terrainType);
        }
      },
      error: () => this.router.navigate(['/leaderboard'])
    });
    this.preloadAllImages();
  }

  ngAfterViewInit() {
    const draw = () => { this.render(); this.animFrame = requestAnimationFrame(draw); };
    draw();
  }

  ngOnDestroy() {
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
        img.onerror = () => console.warn(`Failed to load: ${path}`);
        this.imgCache.set(path, img);
      }
    }
  }

  img(path: string): HTMLImageElement | undefined {
    return this.imgCache.get(path);
  }

  private hasRoad(x: number, y: number): boolean {
    return this.placedMap.get(`${x},${y}`)?.building?.name === 'Road';
  }

  private isWater(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x >= GRID_SIZE || y >= GRID_SIZE) return true;
    return (this.terrainMap.get(`${x},${y}`) ?? 'Grass') === 'River';
  }

  getGrassTile(x: number, y: number): string {
    const nw = this.isWater(x-1, y-1);
    const n  = this.isWater(x,   y-1);
    const ne = this.isWater(x+1, y-1);
    const w  = this.isWater(x-1, y);
    const e  = this.isWater(x+1, y);
    const sw = this.isWater(x-1, y+1);
    const s  = this.isWater(x,   y+1);
    const se = this.isWater(x+1, y+1);

    const cardinalWater = [n, s, e, w].filter(Boolean).length;

    if (cardinalWater === 4) return BEACH_TILES.islandTiny;
    if (cardinalWater === 3) return BEACH_TILES.islandSmall;
    if (n && w) return BEACH_TILES.topLeft;
    if (n && e) return BEACH_TILES.topRight;
    if (s && w) return BEACH_TILES.bottomLeft;
    if (s && e) return BEACH_TILES.bottomRight;
    if (n) return BEACH_TILES.top;
    if (s) return BEACH_TILES.bottom;
    if (w) return BEACH_TILES.left;
    if (e) return BEACH_TILES.right;
    if (nw && !n && !w) return DIAG_WATER.topLeft;
    if (ne && !n && !e) return DIAG_WATER.topRight;
    if (sw && !s && !w) return DIAG_WATER.bottomLeft;
    if (se && !s && !e) return DIAG_WATER.bottomRight;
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

        let terrainPath: string;
        if (terrain === 'River') terrainPath = WATER_TILE;
        else if (terrain === 'Beach') terrainPath = BEACH_TILES.bottom;
        else terrainPath = this.getGrassTile(x, y);

        const terrainImg = this.img(terrainPath);
        if (terrainImg?.complete && terrainImg.naturalWidth > 0) {
          ctx.drawImage(terrainImg, px, py, ts, ts);
        } else {
          ctx.fillStyle = terrain === 'River' ? '#1a6fa8' : terrain === 'Beach' ? '#d4a84b' : '#5a9e3a';
          ctx.fillRect(px, py, ts, ts);
        }

        // Roads
        if (placed?.building?.name === 'Road') {
          const roadPath = getRoadTile(
            this.hasRoad(x, y - 1),
            this.hasRoad(x, y + 1),
            this.hasRoad(x + 1, y),
            this.hasRoad(x - 1, y),
            x, y
          );
          const roadImg = this.img(roadPath);
          if (roadImg?.complete && roadImg.naturalWidth > 0) {
            ctx.drawImage(roadImg, px, py, ts, ts);
          }
        }
        // Other buildings
        else if (placed) {
          const buildingName = placed.building?.name;
          const imgPath = BUILDING_IMAGES[buildingName];
          if (imgPath) {
            const buildingImg = this.img(imgPath);
            if (buildingImg?.complete && buildingImg.naturalWidth > 0) {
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
              ctx.fillStyle = '#888';
              ctx.fillRect(px, py, ts, ts);
            }
          } else {
            ctx.fillStyle = '#aa88ff';
            ctx.fillRect(px, py, ts, ts);
            ctx.fillStyle = '#fff';
            ctx.font = 'bold 16px sans-serif';
            ctx.fillText(buildingName?.[0] || '?', px + ts / 2 - 8, py + ts / 2 + 8);
          }
        }
      }
    }

    ctx.restore();
  }

  onMouseDown(e: MouseEvent) {
    this.isDragging = true;
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.lastMouseX = e.clientX;
    this.lastMouseY = e.clientY;
  }

  onMouseMove(e: MouseEvent) {
    if (this.isDragging && (e.buttons === 2 || e.buttons === 1)) {
      this.offsetX += e.clientX - this.lastMouseX;
      this.offsetY += e.clientY - this.lastMouseY;
      this.lastMouseX = e.clientX;
      this.lastMouseY = e.clientY;
    }
  }

  onMouseUp() { this.isDragging = false; }

  onWheel(e: WheelEvent) {
    e.preventDefault();
    this.scale = Math.min(3, Math.max(0.2, this.scale * (e.deltaY > 0 ? 0.9 : 1.1)));
  }

  goToLeaderboard() {
    this.http.get<any[]>('http://localhost:5029/api/leaderboard', { withCredentials: true })
      .subscribe((entries: any[]) => {
        this.router.navigate(['/leaderboard'], { state: { entries } });
      });
  }
}
