// Textures of the drawings. Both ships, at the quay and on the sea, use the same picture of a part.
import type * as THREE from 'three';
import type { Drawing } from '../shared/drawing.ts';
import { textureOf } from './cardboard.ts';

const pictures = new WeakMap<Drawing, THREE.CanvasTexture>();
export function pictureOf(d: Drawing, paint: () => HTMLCanvasElement): THREE.CanvasTexture { let t = pictures.get(d); if (!t) pictures.set(d, t = textureOf(paint())); return t; }
