// Where the TV, the phone and the buttons are, when one screen shows them all.

export type Look = 'both' | 'tv' | 'phone';
/** w and h: the place on the screen. scale: the page in it is drawn so small. turned: a quarter turn to the right, then w goes down the screen. */
export interface Place { x: number; y: number; w: number; h: number; scale: number; turned?: boolean }
/** The phone page needs so many pixels. When its place is smaller, it gets them all the same and is drawn smaller. */
export const PHONE = { w: 360, h: 660 } as const; const BAR = 46, WIDE = 16 / 9;

/** typing: the keyboard of the device is open, so the phone page gets the complete screen. */
export function places(W: number, H: number, look: Look, typing = false): { tv: Place; phone: Place; bar: Place } {
  const phone = (x: number, y: number, w: number, h: number): Place => ({ x, y, w, h, scale: Math.min(1, w / PHONE.w, h / PHONE.h) }), whole = { x: 0, y: 0, w: W, h: H, scale: 1 }, room = H - BAR; let at: { tv: Place; phone: Place; bar: Place };
  if (W <= H) {
    const h = Math.min(W / WIDE, room * .5), small: Place = { x: 0, y: 0, w: W, h, scale: 1 }, bar = { x: 0, y: h, w: W, h: BAR, scale: 1 }, under = { ...bar, y: room };
    // Alone the TV is turned. Whoever turns the phone too sees it as large as possible.
    if (look === 'tv') { const long = Math.min(room, W * WIDE), high = long / WIDE; at = { tv: { x: (W - high) / 2, y: (room - long) / 2, w: long, h: high, scale: 1, turned: true }, phone: phone(0, 0, W, room), bar: under }; }
    else at = look === 'phone' ? { tv: small, phone: phone(0, 0, W, room), bar: under } : { tv: small, phone: phone(0, h + BAR, W, H - h - BAR), bar };
  } else {
    const side = look === 'both' ? Math.min(W * .4, Math.max(H * .6, W * .34)) : 0, left = W - side, h = Math.min(room, left / WIDE), w = Math.min(left, h * WIDE), tv = { x: (left - w) / 2, y: (room - h) / 2, w, h, scale: 1 }, bar = { x: 0, y: room, w: left, h: BAR, scale: 1 };
    at = { tv, phone: look === 'both' ? phone(left, 0, side, H) : phone(0, 0, W, room), bar };
  }
  return typing ? { ...at, phone: whole } : at;
}
