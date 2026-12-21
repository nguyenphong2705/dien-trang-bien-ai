export type SpriteName =
  | 'house' | 'coop' | 'barn' | 'autumnTree' | 'pineTree' | 'peachTree'
  | 'sheep' | 'rooster' | 'farmer'
  | 'grass' | 'wetSoil' | 'drySoil' | 'fence' | 'pond' | 'lantern'
  | 'fire' | 'rice' | 'seedling';

type AtlasId = 'world' | 'terrain';
type AtlasEntry = { atlas: AtlasId; col: number; row: number };
export type DrawContext = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

const sources: Record<AtlasId, string> = {
  world: '/farm-autumn-sprites.png',
  terrain: '/farm-autumn-terrain.png',
};
const sprites: Record<SpriteName, AtlasEntry> = {
  house: { atlas:'world', col:0, row:0 }, coop: { atlas:'world', col:1, row:0 },
  barn: { atlas:'world', col:2, row:0 }, autumnTree: { atlas:'world', col:0, row:1 },
  pineTree: { atlas:'world', col:1, row:1 }, peachTree: { atlas:'world', col:2, row:1 },
  sheep: { atlas:'world', col:0, row:2 }, rooster: { atlas:'world', col:1, row:2 },
  farmer: { atlas:'world', col:2, row:2 },
  grass: { atlas:'terrain', col:0, row:0 }, wetSoil: { atlas:'terrain', col:1, row:0 },
  drySoil: { atlas:'terrain', col:2, row:0 }, fence: { atlas:'terrain', col:0, row:1 },
  pond: { atlas:'terrain', col:1, row:1 }, lantern: { atlas:'terrain', col:2, row:1 },
  fire: { atlas:'terrain', col:0, row:2 }, rice: { atlas:'terrain', col:1, row:2 },
  seedling: { atlas:'terrain', col:2, row:2 },
};

// Mỗi atlas chỉ được tải một lần, kể cả khi React chạy lại effect.
export class AssetManager {
  private images = new Map<AtlasId, HTMLImageElement>();
  private promise?: Promise<void>;
  preload(): Promise<void> {
    if (!this.promise) {
      this.promise = Promise.all((Object.keys(sources) as AtlasId[]).map(async id => {
        const image = new Image();
        image.src = sources[id];
        await new Promise<void>((resolve, reject) => {
          image.onload = () => resolve();
          image.onerror = () => reject(new Error('Không tải được tài nguyên: ' + sources[id]));
          if (image.complete && image.naturalWidth) resolve();
        });
        this.images.set(id, image);
      })).then(() => undefined).catch(error => { this.promise = undefined; throw error; });
    }
    return this.promise;
  }
  draw(c: DrawContext, name: SpriteName, x: number, y: number, width: number, height: number) {
    const spec = sprites[name], image = this.images.get(spec.atlas);
    if (!image) return;
    const sw = image.naturalWidth / 3, sh = image.naturalHeight / 3;
    const inset = spec.atlas === 'world' ? .025 : .02;
    const cropHeight = 1;
    // x/y là điểm neo chính giữa cạnh đáy, không phải góc trên của ảnh.
    c.drawImage(image, (spec.col + inset) * sw, spec.row * sh,
      sw * (1 - inset * 2), sh * cropHeight, x - width / 2, y - height, width, height);
  }
}
export const assets = new AssetManager();
