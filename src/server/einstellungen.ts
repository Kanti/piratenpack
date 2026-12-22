// Alles, was sich zwischen Laptop und Server unterscheidet, steht hier und kommt aus der Umgebung.
import { randomBytes } from 'node:crypto';

export interface Einstellungen {
  modus: 'laptop' | 'server';
  port: number;
  bindung: string;
  /** Zweiter Eingang im WLAN: 'suchen' findet die Adresse selbst, sonst eine feste IP. */
  wlan: string | 'suchen' | null;
  /** Öffentliche HTTPS-Adresse. Leer heißt: Der Tunnel liefert sie. */
  adresse: string | null;
  tunnel: 'schnell' | 'fest' | 'aus';
  /** Öffnet die TV-Ansicht. Auf dem Laptop wird er bei jedem Start neu gewürfelt. */
  gastgeberSchluessel: string;
  /** Fester Raum, damit der QR-Code einen Neustart im Live-Start übersteht. */
  raum: { code: string; schluessel: string } | null;
  maxRaeume: number;
  maxSpieler: number;
  maxNachrichten: number;      // pro Sekunde und Handy
  maxFalsche: number;          // falsche Passwörter pro Minute und Adresse
  leerlaufMinuten: number;     // danach verschwindet ein verlassener Raum
}

export const schluessel = (n = 16) => randomBytes(n).toString('base64url');

export function einstellungen(env: NodeJS.ProcessEnv = process.env, args: string[] = process.argv.slice(2)): Einstellungen {
  const zahl = (name: string, sonst: number) => {
    const roh = env[name];
    if (roh === undefined || roh === '') return sonst;
    const v = Number(roh);
    if (!Number.isFinite(v) || v <= 0) throw new Error(`${name} muss eine Zahl größer als 0 sein, ist aber „${roh}“.`);
    return v;
  };
  const modus = env.PARTYBOX_MODUS === 'server' ? 'server' : 'laptop';
  const adresse = env.PARTYBOX_ADRESSE?.replace(/\/+$/, '') || null;
  const passwort = env.PARTYBOX_PASSWORT || '';
  const lokal = args.includes('--lokal');

  if (modus === 'server') {
    if (passwort.length < 12) throw new Error('Auf dem Server braucht PARTYBOX_PASSWORT mindestens 12 Zeichen.');
    if (!adresse?.startsWith('https://')) throw new Error('Auf dem Server muss PARTYBOX_ADRESSE gesetzt sein und mit https:// beginnen.');
  }
  if (env.TUNNEL_TOKEN && !adresse) throw new Error('Mit TUNNEL_TOKEN muss auch PARTYBOX_ADRESSE gesetzt sein, z. B. https://party.example.de.');

  return {
    modus,
    port: zahl('PORT', 8080),
    // Der Tunnel verbindet sich vom Laptop selbst aus. Für das WLAN gibt es einen eigenen Eingang, siehe wlan.
    bindung: modus === 'server' ? '0.0.0.0' : '127.0.0.1',
    wlan: modus === 'server' || lokal || env.PARTYBOX_WLAN === 'aus' ? null : env.PARTYBOX_WLAN || 'suchen',
    adresse: lokal ? null : adresse,
    tunnel: modus === 'server' || lokal ? 'aus' : env.TUNNEL_TOKEN ? 'fest' : 'schnell',
    gastgeberSchluessel: passwort || schluessel(),
    raum: modus === 'laptop' && /^[\w-]{4,}\.[\w-]{20,}$/.test(env.PARTYBOX_RAUM ?? '') ? { code: env.PARTYBOX_RAUM!.split('.')[0]!, schluessel: env.PARTYBOX_RAUM!.split('.')[1]! } : null,
    maxRaeume: zahl('PARTYBOX_MAX_RAEUME', modus === 'server' ? 5 : 1),
    maxSpieler: Math.min(10, zahl('PARTYBOX_MAX_SPIELER', 10)),
    maxNachrichten: zahl('PARTYBOX_MAX_NACHRICHTEN', 90),
    maxFalsche: zahl('PARTYBOX_MAX_FALSCHE', 8),
    leerlaufMinuten: zahl('PARTYBOX_LEERLAUF_MINUTEN', 30),
  };
}
