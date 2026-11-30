/**
 * Background music.
 *
 * The original soundtrack is Nexon's, so it is not bundled with this repo.
 * Instead each track is streamed from a public YouTube playlist through
 * YouTube's own embedded player:
 * https://www.youtube.com/playlist?list=PLtdWdFWSYZKVrphexN_zLzWSkLqiy8SRS
 *
 * YouTube requires the embedded player to stay visible and at least
 * 200 x 200 px, so it lives in a small dock in the corner rather than being
 * hidden. Turning music off pauses it and folds the dock away.
 */

export type TrackKey =
  | 'login'
  | 'lobby'
  | 'room'
  | 'pangLand'
  | 'pangLandFast'
  | 'bula'
  | 'camp'
  | 'cemetery'
  | 'baguyDesert'
  | 'bombFactory'
  | 'floopyForest'
  | 'icerionLand'
  | 'kart'
  | 'kartFast'
  | 'kfc'
  | 'zeroston'
  | 'boomSouthSea'
  | 'patrit'
  | 'tomb'
  | 'boomhill'
  | 'xmas';

/** Playlist order, with the YouTube video id of each track. */
export const TRACKS: Record<TrackKey, { id: string; title: string }> = {
  login: { id: '0aysffpX9c0', title: 'Log In' },
  lobby: { id: '_yrIKkfY_Uw', title: 'Lobby' },
  room: { id: 'xPfJ5aiU-NE', title: 'Room' },
  pangLand: { id: 't7N6xZQSVxw', title: 'Pang Land' },
  pangLandFast: { id: 'g7UedwjKVBk', title: 'Pang Land Fast' },
  bula: { id: 'e0GZjMBVrIs', title: 'Bula' },
  camp: { id: 'BYzknij4NsY', title: 'Camp' },
  cemetery: { id: 'oDsTem82iOc', title: 'Cemetery' },
  baguyDesert: { id: 'qfCtrXjjYKg', title: 'Baguy Desert' },
  bombFactory: { id: 'uH1oZXOF_ik', title: 'Bomb Factory' },
  floopyForest: { id: 'K7KvdBLIU7Y', title: 'Floopy Forest' },
  icerionLand: { id: 'pxl2RdeuVAM', title: 'Icerion Land' },
  kart: { id: 'I7X006KFZPc', title: 'Kart' },
  kartFast: { id: 'JBLZxLzJees', title: 'Kart Fast' },
  kfc: { id: '5k6QBl-ZtPk', title: 'KFC' },
  zeroston: { id: 'eaY_NurdaPo', title: 'Zeroston' },
  boomSouthSea: { id: 'blCDeVJFxro', title: 'Boom South Sea' },
  patrit: { id: 'R0utNEPBnJI', title: 'Patrit' },
  tomb: { id: 'Mw_YSXuagUg', title: 'Tomb' },
  boomhill: { id: 'P29Bn7NSwt8', title: 'Boomhill' },
  xmas: { id: 'yzrLXeMzfio', title: 'Xmas' },
};

/**
 * Which track plays on which map.
 *
 * Exact: the land and the track share a name (패트릿, 포레스트, 데저트, 아이스,
 * 캠프, 공동묘지, 팩토리). Best fit: the playlist has no track named for the
 * land, so these are a judgement call and easy to swap.
 */
export const MAP_BGM: Record<string, TrackKey> = {
  // exact
  patrit: 'patrit',
  forest: 'floopyForest',
  desert: 'baguyDesert',
  ice: 'icerionLand',
  camp: 'camp',
  graveyard: 'cemetery',
  factory: 'bombFactory',
  // best fit
  village: 'boomhill',
  sea: 'boomSouthSea',
  beach: 'bula',
  dungeon: 'tomb',
  candy: 'pangLand',
  space: 'zeroston',
  lodumani: 'kfc',
};

/** The setup screen is the original's 방 (room), where you pick map and character. */
export const MENU_TRACK: TrackKey = 'room';

export function trackForMap(mapId: string): TrackKey {
  return MAP_BGM[mapId] ?? 'patrit';
}

// ---------------------------------------------------------------------------
// Player
// ---------------------------------------------------------------------------

/* Minimal typings for the bits of the YouTube IFrame API used here. */
interface YTPlayer {
  loadVideoById(id: string): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  setVolume(v: number): void;
}
interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      width: number;
      height: number;
      videoId?: string;
      playerVars?: Record<string, number | string>;
      events?: {
        onReady?: () => void;
        onStateChange?: (e: { data: number }) => void;
      };
    },
  ) => YTPlayer;
  PlayerState: { ENDED: number };
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const STORAGE_KEY = 'bnb.music';
const VOLUME = 40;

function loadPref(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

function savePref(on: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, on ? 'on' : 'off');
  } catch {
    /* storage unavailable; the toggle still works for this visit */
  }
}

let apiPromise: Promise<YTNamespace> | null = null;

function loadApi(): Promise<YTNamespace> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => reject(new Error('YouTube player failed to load'));
    document.head.appendChild(s);
  });
  return apiPromise;
}

export class Bgm {
  private enabled = loadPref();
  private current: TrackKey | null = null;
  private player: YTPlayer | null = null;
  private ready = false;
  private starting = false;

  private readonly dock: HTMLElement;
  private readonly slot: HTMLElement;
  private readonly titleEl: HTMLElement;
  private readonly toggleBtn: HTMLButtonElement;

  constructor() {
    this.dock = document.createElement('div');
    this.dock.className = 'bgm-dock';
    this.dock.innerHTML = `
      <div class="bgm-bar">
        <span class="bgm-title"></span>
        <button class="bgm-toggle ghost" type="button"></button>
      </div>
      <div class="bgm-player"><div></div></div>`;
    document.body.appendChild(this.dock);
    this.slot = this.dock.querySelector('.bgm-player > div') as HTMLElement;
    this.titleEl = this.dock.querySelector('.bgm-title') as HTMLElement;
    this.toggleBtn = this.dock.querySelector('.bgm-toggle') as HTMLButtonElement;
    this.toggleBtn.addEventListener('click', () => this.setEnabled(!this.enabled));
    this.render();

    // Browsers only allow sound after the person interacts with the page, so
    // the player is created on the first click or key press.
    const unlock = () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      if (this.enabled) void this.ensurePlayer();
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  /** Switch to a track. Re-requesting the track already playing is a no-op. */
  play(key: TrackKey): void {
    if (key === this.current) return;
    this.current = key;
    this.render();
    if (this.enabled && this.ready) this.player!.loadVideoById(TRACKS[key].id);
  }

  setEnabled(on: boolean): void {
    this.enabled = on;
    savePref(on);
    this.render();
    if (!on) {
      if (this.ready) this.player!.pauseVideo();
      return;
    }
    if (this.ready) {
      if (this.current) this.player!.loadVideoById(TRACKS[this.current].id);
    } else {
      void this.ensurePlayer();
    }
  }

  private async ensurePlayer(): Promise<void> {
    if (this.player || this.starting) return;
    this.starting = true;
    let YT: YTNamespace;
    try {
      YT = await loadApi();
    } catch {
      // Offline or blocked: the game simply runs without music.
      this.starting = false;
      this.titleEl.textContent = 'Music unavailable';
      return;
    }
    this.player = new YT.Player(this.slot, {
      width: 200,
      height: 200,
      videoId: this.current ? TRACKS[this.current].id : undefined,
      playerVars: { autoplay: 1, controls: 1, playsinline: 1, rel: 0 },
      events: {
        onReady: () => {
          this.ready = true;
          this.player!.setVolume(VOLUME);
          if (this.enabled && this.current) this.player!.playVideo();
          else this.player!.pauseVideo();
        },
        onStateChange: (e) => {
          // Loop: every track in the original repeats until the scene changes.
          if (e.data === YT.PlayerState.ENDED && this.enabled) {
            this.player!.seekTo(0, true);
            this.player!.playVideo();
          }
        },
      },
    });
  }

  private render(): void {
    this.dock.classList.toggle('off', !this.enabled);
    this.toggleBtn.textContent = this.enabled ? 'Music: on' : 'Music: off';
    this.titleEl.textContent = this.current ? `♪ ${TRACKS[this.current].title}` : '♪';
  }
}
