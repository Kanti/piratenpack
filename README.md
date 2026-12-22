# Piratenpack: Die Möwe legt ab

Ein Partyspiel für einen großen Bildschirm und die Handys der Gäste. Der Laptop zeigt das Spiel auf dem Fernseher und ist zugleich der Server. Die Handys kommen per QR-Code dazu und sind die Steuer. Statt einer Quizshow gibt es eine durchgehende Piratengeschichte im Look eines Papiertheaters.

## Stand

| Teil | Wo | Stand |
|---|---|---|
| Server, TV-Ansicht, Handy-Ansicht | `src/` | läuft, mit echtem Handy getestet |
| Riff-Slalom | `src/games/reef-slalom/` | spielbar, wird noch überarbeitet |
| Übergang vom Film ins Riff und in den Sturm | `scenes/reef-crossing/` | spielbare Probeszene im 3D-Papierlook, noch ohne Handys |
| Die Wende | `scenes/the-turn/` | Probeszene, 50 Sekunden Film |

Als Nächstes kommt das Riff-Slalom im 3D-Papierlook mit den Handys zusammen.

## Starten

Du brauchst Node.js 20 oder neuer und Internet am Laptop.

| | Linux, macOS, WSL | Windows |
|---|---|---|
| Spiel mit beiden QR-Codes | `./start.sh` | `start.cmd` |
| dasselbe, hält sich selbst aktuell | `./start.sh live` | `live.cmd` |
| ohne Handys, nur auf diesem Rechner | `./start.sh local` | `without-phones.cmd` |
| Selbsttest durch den echten Tunnel | `./start.sh self-test` | `self-test.cmd` |

Beim ersten Mal lädt das Skript die Pakete, danach startet es sofort.

1. Der Browser öffnet die TV-Ansicht. Schieb das Fenster auf den Fernseher und drück `F` für Vollbild.
2. Auf dem Fernseher stehen zwei QR-Codes. Einen davon mit dem Handy scannen und auf „Anheuern“ tippen:

   | | Links: im WLAN | Rechts: übers Internet |
   |---|---|---|
   | Bereit | sofort | sobald Cloudflare die Adresse freigibt, zurzeit oft nach einigen Minuten |
   | Netz | Handy im selben WLAN wie der Laptop | jedes Netz, auch mobil |
   | Lenken | mit dem Finger | durch Neigen |

3. Wer zuerst angeheuert hat, startet mit „Los geht’s“. Am Laptop geht es auch mit der Eingabetaste.

„Übungsboot dazu“ setzt Computergegner ins Wasser. `M` blendet die Messung ein und aus.

## Live: neue Commits kommen von selbst

`./start.sh live` startest du einmal am Abend. Alle 15 Sekunden schaut es ins Repo. Gibt es einen neuen Commit auf dem Branch, holt es ihn und startet das Spiel neu, nie mitten in einem Rennen.

- Der Tunnel bleibt offen. Adresse, QR-Codes und Schlüssel bleiben gleich, Fernseher und Handys verbinden sich von selbst wieder.
- Hat sich die Handy-Seite geändert, lädt sie neu. Dann tippt jeder noch einmal auf „Anheuern“.
- Startet eine Fassung nicht, wartet es auf die nächste.
- Eigene Änderungen im Ordner fasst es nicht an. Passen sie nicht zu einem neuen Commit, meldet es das und holt nichts.
- Alles, was auf dem Branch landet, läuft damit ohne Rückfrage auf deinem Rechner.

`PARTYBOX_LIVE_SECONDS` ändert den Takt.

## WSL

Leg den Ordner in die WSL selbst, z. B. nach `~/piratenpack`, nicht nach `/mnt/c`. Das ist viel schneller, und die Pakete für Windows und Linux kommen sich nicht in die Quere. Der Fernseher-Tab öffnet sich im Browser von Windows.

Der QR-Code über Cloudflare geht sofort. **Der QR-Code fürs WLAN braucht eine Einstellung**, weil die WSL sonst hinter einer inneren Adresse steckt, die kein Handy sieht. Nötig ist Windows 11 ab 22H2:

1. In der Datei `%UserProfile%\.wslconfig`:

   ```ini
   [wsl2]
   networkingMode=mirrored
   ```

2. In einer PowerShell als Administrator den Port für das Spiel freigeben und die WSL neu starten. Das beendet alles, was gerade in der WSL läuft:

   ```powershell
   New-NetFirewallHyperVRule -Name Piratenpack -DisplayName Piratenpack -Direction Inbound -VMCreatorId '{40E0AC32-46A5-438A-A0B2-2B479E8F2E90}' -Protocol TCP -LocalPorts 8080
   wsl --shutdown
   ```

Quelle: [Netzwerk in der WSL](https://learn.microsoft.com/en-us/windows/wsl/networking) bei Microsoft.

## Szenen ansehen

```bash
npm install
npm run scenes
```

Danach liegt jede Szene als einzelne HTML-Datei in `scenes/out/`. Einfach im Browser öffnen, Internet ist für three.js und die Schriften nötig.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/server/` | Räume, Schlüssel, Tunnel, WLAN-Eingang |
| `src/tv/`, `src/phone/` | die beiden Ansichten |
| `src/games/reef-slalom/rules.ts` | die Spielregeln, ohne Grafik und ohne Netz |
| `src/shared/` | Protokoll, Messung und das, was jedes Spiel erfüllen muss |
| `src/paper/` | der flache Papier-Malkasten der jetzigen TV-Ansicht |
| `scenes/shared/` | der 3D-Malkasten: Pappe, Figuren, das Schiff |
| `scenes/<name>/` | eine Szene, dazu ihre Stimmen als MP3 |
| `tools/` | `voices.py` spricht Krakeels Sätze, `points.py` würfelt die Punkteverteilung durch |

`npm test` prüft Regeln, Neigung, Schlüssel, Grenzen, Tunnel und WLAN. `npm run types` prüft die Typen.

## Regeln für alles, was dazukommt

- **Keine Gameshow:** Film und Spiel gehen ohne Schnitt ineinander über. Es gibt keine Titelkarten, Rundenzähler oder Ergebnistafeln. Die jetzige TV-Ansicht hat davon noch einige, sie fallen mit der Überarbeitung weg.
- **Papiertheater:** Alles ist aus Pappe ausgeschnitten, mit Schnittkante, Dicke und Schatten. Im Film fährt die Kamera, im Spiel ruht sie.
- **Text verdeckt nie eine Figur.** Der Papagei Krakeel erklärt, was zu tun ist.
- **Regeln rechnet der Server.** Ein Spiel ist ein Modul ohne Grafik und ohne Netz, damit Bots und Tests es benutzen können.
- **Ein Handy genügt zum Testen.** Jedes Spiel braucht Übungsgegner.
- **Code auf Englisch:** Dateien, Namen und Kommentare. Texte, die jemand beim Spielen sieht oder hört, sind deutsch.

## Mit nur einem Handy testen

- **Testhandy dazu:** Der Laptop spielt selbst ein Handy. Es kommt über dieselbe Adresse wie ein echtes herein, also durch den Tunnel, lenkt von allein und misst mit. Es fehlen nur das Netz des Handys und sein Sensor.
- **Übungsboot dazu:** Ein Gegner ohne Netz. Er macht das Rennen voll, misst aber nichts.
- **Ganz ohne Handy:** `./start.sh self-test` oder `self-test.cmd` fährt zwei Rennen von allein.

Nach jedem Rennen schreibt das Programm die Zeiten in `measurements.txt`. Adressen, Schlüssel und Namen stehen nicht darin.

Beim ersten Start lädt das npm-Paket `cloudflared` das offizielle Tunnel-Programm von GitHub. Wer das nicht möchte, installiert es vorher selbst, z. B. mit `winget install Cloudflare.cloudflared` oder `brew install cloudflared`.

## Was die Messung bedeutet

Unten links steht für jedes Handy die Zeit vom Senden der Neigung bis zum gezeichneten Bild. Die erste Zahl ist der Median, unter der zweiten liegen 95 Prozent der Eingaben.

Nicht enthalten sind der Sensor im Handy und die Verzögerung des Fernsehers. Stell den Fernseher auf den **Spielmodus**, sonst kommen dort leicht spürbar Millisekunden dazu.

| Median | Einschätzung |
|---|---|
| unter 80 ms | fühlt sich direkt an |
| 80 bis 150 ms | spielbar, die Lenkung sollte etwas weicher werden |
| über 150 ms | zu träge für Riff-Slalom, dann brauchen wir den direkten Weg im WLAN |

Diese Grenzen sind eine Schätzung für den Anfang. Entscheidend ist, wie es sich für euch anfühlt.

## Ohne Handys ausprobieren

`./start.sh local` oder `without-phones.cmd` startet ohne Tunnel und ohne WLAN-Eingang. Öffne den Link aus dem QR-Code im selben Browser und lenke mit den Pfeiltasten.

## Schutz

- Der Server lauscht auf dem Laptop auf `127.0.0.1` für den Tunnel und auf der WLAN-Adresse für den linken QR-Code. Am Router ist nichts offen. Ohne WLAN-Eingang geht es mit `PARTYBOX_WIFI=off`.
- Der Weg über das WLAN ist nicht verschlüsselt. Wer im selben WLAN mitliest, kann den Party-Schlüssel sehen und mitspielen. Mehr bekommt er damit nicht. Der Weg über Cloudflare ist verschlüsselt.
- Der QR-Code enthält einen zufälligen Party-Schlüssel mit 128 Bit. Ohne ihn lehnt der Server jede Verbindung ab. Er steht hinter dem `#` in der Adresse und landet darum in keinem Zugriffsprotokoll.
- Eine Lobby startet nur mit dem Gastgeber-Passwort. Der Laptop selbst braucht keines, dort genügt `http://localhost:8080`.
- „Party beenden“ oder `Strg+C` schließt den Tunnel. Beim nächsten Start gibt es neue Schlüssel und eine neue Adresse.
- Grenzen: 10 Spieler, 90 Nachrichten pro Sekunde und Handy, 2 KB pro Nachricht, eine Minute Sperre nach 8 falschen Passwörtern.

## Auf einem eigenen Server

`compose.yaml` startet das Spiel hinter einem [nginx-proxy](https://github.com/nginx-proxy/nginx-proxy) im Docker-Netz `global`. Auf dem Server genügt diese eine Datei, bauen muss man nichts. Daneben gehört eine `.env`:

```ini
DOMAIN=party.example.de
PARTYBOX_PASSWORD=mindestens-12-Zeichen
```

Dann `docker compose up -d`. Der erste Start holt das Repo und die Pakete. Am Fernseher öffnest du `https://<DOMAIN>`, tippst auf „Lobby starten“ und gibst das Passwort ein. Jeder Klick darauf öffnet eine neue Lobby. `https://<DOMAIN>/tv` macht dagegen mit einer verlassenen Party weiter, wenn es noch eine gibt.

Danach aktualisiert sich der Server selbst:

- Alle 5 Sekunden schaut er nach `main`. Ein Push ist nach wenigen Sekunden live.
- Er wartet, bis kein Rennen läuft. Partys und QR-Codes bleiben, Fernseher und Handys verbinden sich von selbst wieder.
- Startet eine Fassung nicht, läuft die letzte gute weiter.
- Was auf `main` landet, läuft ohne Rückfrage auf dem Server.

`docker compose logs -f` zeigt, welche Fassung läuft. Ein anderer Reverse Proxy geht auch. Er braucht HTTPS, muss WebSockets durchreichen, den `Host`-Kopf unverändert lassen und `X-Forwarded-For` setzen.

Ohne Auto-Update geht es mit dem fertigen Image. Jeder Push auf `main`, der die Tests besteht, veröffentlicht es neu:

```bash
docker run -d -p 8080:8080 -e PARTYBOX_ADDRESS=https://party.example.de -e PARTYBOX_PASSWORD=mindestens-12-Zeichen ghcr.io/kanti/piratenpack:latest
```

| Variable | Standard | Bedeutung |
|---|---|---|
| `PARTYBOX_MODE` | `laptop` | `server` schaltet den Tunnel ab und verlangt Passwort und Adresse |
| `PARTYBOX_ADDRESS` | leer | öffentliche HTTPS-Adresse |
| `PARTYBOX_PASSWORD` | zufällig | Gastgeber-Passwort für `/tv` |
| `PARTYBOX_LIVE_SECONDS` | 15, in `compose.yaml` 5 | so oft schaut der Live-Start ins Repo |
| `PARTYBOX_MAX_ROOMS` | 1, auf dem Server 5 | gleichzeitige Partys |
| `PARTYBOX_MAX_PLAYERS` | 10 | Spieler pro Party |
| `PARTYBOX_MAX_MESSAGES` | 90 | pro Sekunde und Handy |
| `PARTYBOX_MAX_WRONG` | 8 | falsche Passwörter pro Minute |
| `PARTYBOX_IDLE_MINUTES` | 30 | danach verschwindet ein verlassener Raum |
| `TUNNEL_TOKEN` | leer | fester Cloudflare-Tunnel auf dem Laptop, dann auch `PARTYBOX_ADDRESS` setzen |
| `PARTYBOX_WIFI` | `find` | Eingang im WLAN: `off` schaltet ihn ab, eine IP-Adresse legt ihn fest |
| `PORT` | 8080 | Port |

## Wenn etwas klemmt

- **Kein QR-Code:** Der Tunnel steht nicht. Die Meldung im Terminal sagt, warum. Eine vorhandene `config.yml` im Ordner `~/.cloudflared` verhindert Quick Tunnels, benenn sie dann um.
- **„Cloudflare gibt die Adresse noch nicht frei“:** Warten und nicht neu starten, denn jeder Start bekommt eine neue Adresse. Seit Mitte Dezember 2026 trägt Cloudflare neue Gratis-Adressen oft erst nach Minuten ein ([Issue 1835](https://github.com/cloudflare/cloudflared/issues/1835)). Nach vier Minuten öffnet das Programm einen zweiten Tunnel, nach acht einen dritten, und der erste erreichbare gewinnt.
- **Ohne Wartezeit:** Ein fester Tunnel mit eigener Domain hat das Problem nicht. Dafür `TUNNEL_TOKEN` und `PARTYBOX_ADDRESS` setzen.
- **Der linke QR-Code lädt nicht:** Windows fragt beim ersten Start, ob Node.js ins Netz darf. Das muss erlaubt sein, auch für öffentliche Netzwerke, wenn Windows dein WLAN so führt. Hast du abgelehnt, ändere es unter „App durch die Windows-Firewall zulassen“. In Gast-WLANs sehen sich die Geräte oft nicht.
- **Neigen geht über den linken Code nicht:** Browser geben den Sensor nur auf verschlüsselten Seiten frei. Der rechte Code ist verschlüsselt.
- **Der rechte QR-Code lädt nicht:** Am Handy das WLAN ausschalten und noch einmal scannen. Manche Netze sperren `trycloudflare.com`.
- **iPhone lenkt nicht:** Die Bewegung wurde abgelehnt. Seite neu laden und beim Nachfragen erlauben.
- **Handy ohne Sensor:** Finger links oder rechts auf den Bildschirm halten.
