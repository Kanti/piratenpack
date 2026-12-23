// The photos from the phones, as they come from the server.
import type * as THREE from 'three';
import { textureOf } from './cardboard.ts';

/** The small ones of this chapter: name of the photo, and its address with the whole picture in it. A stage turns them into round paper medals. */
export const photos = new Map<string, string>();
export function forgetPhotos(): void { photos.clear(); }

/** Who has taken a photo for the wanted poster. It stays until the evening is over. */
export const faces = new Map<string, THREE.Texture>();
export function keepFace(id: string, url: string | null): void {
  faces.get(id)?.dispose(); faces.delete(id); if (!url) return; const i = new Image();
  i.onload = () => { const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; c.getContext('2d')!.drawImage(i, 0, 0); faces.get(id)?.dispose(); faces.set(id, textureOf(c)); }; i.src = url;
}
