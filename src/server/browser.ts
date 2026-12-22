import { spawn } from 'node:child_process';
import { istWsl } from './wlan.ts';

const VON_WINDOWS = '/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';

/** Öffnet eine Adresse im normalen Browser. In der WSL ist das der von Windows. */
export function oeffne(url: string): void {
  const ps = ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, '%27')}'`];
  const wege: [string, string[]][] = process.platform === 'darwin' ? [['open', [url]]]
    : process.platform === 'win32' ? [['cmd', ['/c', 'start', '', url.replace(/&/g, '^&')]]]
      : istWsl() ? [['powershell.exe', ps], [VON_WINDOWS, ps], ['wslview', [url]]] : [['xdg-open', [url]]];
  const naechster = () => { const w = wege.shift(); if (w) spawn(w[0], w[1], { stdio: 'ignore', detached: true }).on('error', naechster).unref(); };
  naechster();
}
