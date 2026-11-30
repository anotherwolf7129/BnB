import { ItemId } from '../sim/types.js';

/**
 * Item icons: small original SVG pictograms, one per item, used in the HUD
 * and on the ground. They are drawn for this project (simple symbols — a
 * shield, a needle, a spring), not copied from the original game's sprites.
 *
 * Every icon is on a 32 x 32 grid and sits on its own coloured tile.
 */

const S = 'stroke-linecap="round" stroke-linejoin="round"';
const W = '#ffffff';
const INK = '#263238';

function face(horns: string, skin: string): string {
  return `
    <path d="M9 11 L7 4 L13 9 Z M23 11 L25 4 L19 9 Z" fill="${horns}"/>
    <circle cx="16" cy="17" r="9" fill="${skin}"/>
    <circle cx="12.5" cy="15.5" r="1.6" fill="${INK}"/>
    <circle cx="19.5" cy="15.5" r="1.6" fill="${INK}"/>
    <path d="M11.5 20.5 Q16 24 20.5 20.5" fill="none" stroke="${INK}" stroke-width="1.6" ${S}/>`;
}

const SHAPES: Record<ItemId, string> = {
  [ItemId.BUBBLE]: `
    <circle cx="16" cy="14" r="10" fill="#e3f6ff"/>
    <circle cx="12.5" cy="10.5" r="3" fill="${W}"/>
    <path d="M14 24 L16 27 L18 24 Z" fill="#e3f6ff"/>`,
  [ItemId.FLUID]: `
    <path d="M16 5 C11 12 9 15 9 19 a7 7 0 0 0 14 0 C23 15 21 12 16 5 Z" fill="#e3f6ff"/>
    <path d="M13 19 a3 3 0 0 0 3 3" fill="none" stroke="#29b6f6" stroke-width="1.6" ${S}/>`,
  [ItemId.ULTRA]: `
    <path d="M16 5 C11 12 9 15 9 19 a7 7 0 0 0 14 0 C23 15 21 12 16 5 Z" fill="#f3e5f5"/>
    <path d="M16 23 V14 M12.5 17 L16 13.5 L19.5 17" fill="none" stroke="#8e44ad" stroke-width="2.2" ${S}/>`,
  [ItemId.ROLLER]: `
    <path d="M9 6 H17 V16 H24 a2 2 0 0 1 2 2 V21 H8 V8 a2 2 0 0 1 1-2 Z" fill="${W}"/>
    <circle cx="11" cy="25" r="2.6" fill="${INK}"/><circle cx="18" cy="25" r="2.6" fill="${INK}"/><circle cx="24" cy="25" r="2.6" fill="${INK}"/>`,
  [ItemId.RED_DEVIL]: face('#7f0000', '#ffcdd2'),
  [ItemId.SKATE]: `
    <path d="M10 5 H17 V15 H24 a2 2 0 0 1 2 2 V20 H9 V7 a2 2 0 0 1 1-2 Z" fill="${W}"/>
    <path d="M7 25 H26 a2 2 0 0 0 1-2" fill="none" stroke="${INK}" stroke-width="2" ${S}/>
    <path d="M12 20 V25 M22 20 V25" stroke="${INK}" stroke-width="1.6"/>`,
  [ItemId.GLOVE]: `
    <path d="M10 27 V15 a2 2 0 0 1 4 0 V9 a2 2 0 0 1 4 0 V8 a2 2 0 0 1 4 0 V16 l2-3 a2 2 0 0 1 3 2.5 L23 24 Q21 27 18 27 Z" fill="${W}"/>`,
  [ItemId.SHOES]: `
    <path d="M6 22 V16 Q6 12 10 12 L14 12 Q16 16 20 16 L24 17 Q27 18 27 21 V22 Z" fill="${W}"/>
    <rect x="5" y="22" width="23" height="3.5" rx="1.5" fill="${INK}"/>`,
  [ItemId.SUPERMAN]: `
    <path d="M16 4 L19.5 12 L28 12.5 L21.5 18 L23.5 26.5 L16 22 L8.5 26.5 L10.5 18 L4 12.5 L12.5 12 Z" fill="${W}"/>`,
  [ItemId.GREEN_DEVIL]: face('#1b5e20', '#c8e6c9'),
  [ItemId.DEVIL]: face('#311b92', '#e1bee7'),
  [ItemId.PUSHPIN]: `
    <circle cx="16" cy="11" r="6.5" fill="#ef5350"/>
    <circle cx="14" cy="9" r="1.8" fill="${W}"/>
    <path d="M16 17 V27" stroke="${INK}" stroke-width="2" ${S}/>`,
  [ItemId.BANANA]: `
    <path d="M7 10 Q8 25 25 23 Q14 22 11 9 Z" fill="#fff59d" stroke="#6d4c41" stroke-width="1.2"/>
    <path d="M7 10 L6 7" stroke="#6d4c41" stroke-width="2" ${S}/>`,
  [ItemId.TRAP]: `
    <path d="M5 20 Q16 30 27 20" fill="none" stroke="${W}" stroke-width="2.4" ${S}/>
    <path d="M5 12 Q16 2 27 12" fill="none" stroke="${W}" stroke-width="2.4" ${S}/>
    <path d="M8 14 L10 18 L12 14 L14 18 L16 14 L18 18 L20 14 L22 18 L24 14" fill="none" stroke="${W}" stroke-width="1.6" ${S}/>`,
  [ItemId.BOND]: `
    <path d="M9 8 H21 L23 24 a2 2 0 0 1-2 2 H11 a2 2 0 0 1-2-2 Z" fill="#8d6e63"/>
    <rect x="13" y="4" width="6" height="4" rx="1" fill="#5d4037"/>
    <path d="M12 14 H20" stroke="#f5f5dc" stroke-width="2" ${S}/>`,
  [ItemId.GHOST]: `
    <path d="M8 27 V15 a8 8 0 0 1 16 0 V27 L21 24 L18.5 27 L16 24 L13.5 27 L11 24 Z" fill="${W}"/>
    <circle cx="13" cy="15" r="1.7" fill="${INK}"/><circle cx="19" cy="15" r="1.7" fill="${INK}"/>`,
  [ItemId.DISGUISE]: `
    <path d="M4 13 Q16 9 28 13 Q27 22 20 21 Q16 18 12 21 Q5 22 4 13 Z" fill="${W}"/>
    <ellipse cx="11" cy="15" rx="2.6" ry="1.8" fill="${INK}"/><ellipse cx="21" cy="15" rx="2.6" ry="1.8" fill="${INK}"/>`,
  [ItemId.DRILL]: `
    <rect x="5" y="12" width="9" height="8" rx="2" fill="${W}"/>
    <path d="M14 11 L27 16 L14 21 Z" fill="#cfd8dc"/>
    <path d="M17 12.5 L19 19.5 M21 14 L22.5 18" stroke="${INK}" stroke-width="1.3"/>`,
  [ItemId.OXYGEN]: `
    <rect x="10" y="8" width="12" height="19" rx="5" fill="${W}"/>
    <rect x="14" y="4" width="4" height="4" fill="${INK}"/>
    <path d="M13 15 H19" stroke="#4dd0e1" stroke-width="2" ${S}/>`,
  [ItemId.MOONWALK]: `
    <path d="M24 16 a8 8 0 1 1-3-6.2" fill="none" stroke="${W}" stroke-width="2.6" ${S}/>
    <path d="M22 5 L22 11 L16 11" fill="none" stroke="${W}" stroke-width="2.6" ${S}/>`,
  [ItemId.GOLDEN_DEVIL]: face('#8d6e00', '#fff8e1'),
  [ItemId.NEEDLE]: `
    <path d="M7 26 L23 8" stroke="#546e7a" stroke-width="2.6" ${S}/>
    <ellipse cx="23.5" cy="7.5" rx="2.8" ry="1.5" transform="rotate(-48 23.5 7.5)" fill="none" stroke="#546e7a" stroke-width="1.4"/>`,
  [ItemId.SHIELD]: `
    <path d="M16 4 L26 8 V15 C26 21 22 25 16 28 C10 25 6 21 6 15 V8 Z" fill="${W}"/>
    <path d="M16 8 L22 10.5 V15.5 C22 19 20 21.5 16 23.5 Z" fill="#90caf9"/>`,
  [ItemId.POTION]: `
    <path d="M13 4 H19 V11 L25 22 a3 3 0 0 1-3 5 H10 a3 3 0 0 1-3-5 L13 11 Z" fill="${W}"/>
    <path d="M9.5 20 H22.5 L24 23 a2 2 0 0 1-2 2.6 H10 a2 2 0 0 1-2-2.6 Z" fill="#ce93d8"/>`,
  [ItemId.SPRING]: `
    <path d="M9 26 H23 M9 6 H23" stroke="${W}" stroke-width="2.4" ${S}/>
    <path d="M10 22 L22 19 L10 15.5 L22 12 L10 9" fill="none" stroke="${W}" stroke-width="2" ${S}/>`,
  [ItemId.SANSAM]: `
    <path d="M16 13 C13 18 13 22 11 27 M16 13 C17 18 19 22 21 27 M16 13 V24" fill="none" stroke="#ffe0b2" stroke-width="2.2" ${S}/>
    <path d="M16 13 C10 12 9 6 11 5 C14 6 16 9 16 13 C16 9 18 6 21 5 C23 6 22 12 16 13 Z" fill="#a5d6a7"/>`,
  [ItemId.SENSOR]: `
    <circle cx="16" cy="16" r="11" fill="none" stroke="${W}" stroke-width="1.8"/>
    <circle cx="16" cy="16" r="6" fill="none" stroke="${W}" stroke-width="1.8"/>
    <path d="M16 16 L24 9" stroke="${W}" stroke-width="2.2" ${S}/>
    <circle cx="16" cy="16" r="1.8" fill="${W}"/>`,
  [ItemId.DART]: `
    <path d="M6 26 L22 10" stroke="${W}" stroke-width="2.4" ${S}/>
    <path d="M20 6 L27 5 L26 12 Z" fill="${W}"/>
    <path d="M6 26 L5 21 M6 26 L11 27" stroke="${W}" stroke-width="2" ${S}/>`,
  [ItemId.REMOTE]: `
    <circle cx="14" cy="19" r="8" fill="${INK}"/>
    <circle cx="11.5" cy="16.5" r="2" fill="#90a4ae"/>
    <path d="M19 13 L23 6" stroke="${W}" stroke-width="2" ${S}/>
    <circle cx="23.5" cy="5.5" r="2" fill="#ffeb3b"/>`,
};

/** An SVG string for the item, on its own rounded coloured tile. */
export function itemIconSvg(id: ItemId, tile: string, size = 32): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32" aria-hidden="true"><rect x="0.5" y="0.5" width="31" height="31" rx="8" fill="${tile}"/>${SHAPES[id]}</svg>`;
}

const images = new Map<ItemId, HTMLImageElement>();

/** A cached image of the icon for drawing on the canvas. Null until loaded. */
export function itemIconImage(id: ItemId, tile: string): HTMLImageElement | null {
  let img = images.get(id);
  if (!img) {
    img = new Image();
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(itemIconSvg(id, tile, 64));
    images.set(id, img);
  }
  return img.complete && img.naturalWidth > 0 ? img : null;
}
