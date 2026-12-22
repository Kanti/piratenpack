import { spawn } from 'node:child_process';
import { isWsl } from './wifi.ts';

const WINDOWS_POWERSHELL = '/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe';

/** Opens an address in the default browser. In WSL this is the browser of Windows. */
export function openUrl(url: string): void {
  const ps = ['-NoProfile', '-Command', `Start-Process '${url.replace(/'/g, '%27')}'`];
  const ways: [string, string[]][] = process.platform === 'darwin' ? [['open', [url]]]
    : process.platform === 'win32' ? [['cmd', ['/c', 'start', '', url.replace(/&/g, '^&')]]]
      : isWsl() ? [['powershell.exe', ps], [WINDOWS_POWERSHELL, ps], ['wslview', [url]]] : [['xdg-open', [url]]];
  const tryNext = () => { const w = ways.shift(); if (w) spawn(w[0], w[1], { stdio: 'ignore', detached: true }).on('error', tryNext).unref(); };
  tryNext();
}
