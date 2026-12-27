# Piratenpack: Die Möwe legt ab

Ein Partyspiel für einen großen Bildschirm und die Handys der Gäste. Der Laptop zeigt das Spiel auf dem Fernseher. Die Handys kommen per QR-Code dazu und sind die Steuer. Statt einer Quizshow gibt es eine durchgehende Piratengeschichte im Look einer Graphic Novel.

## Stand

| Teil | Wo | Stand |
|---|---|---|
| Server, TV-Ansicht, Handy-Ansicht | `src/` | läuft |
| Start in der Taverne | `src/games/harbor/` | anheuern, die eigene Figur anziehen, dann der Weg zum Schiff |
| Werft-Kritzelei | `src/games/shipyard/` | spielbar: Alle malen auf dem Handy dasselbe Teil des Schiffs, die Crew schlägt Nägel in den besten Entwurf, und der kommt ans Schiff. Je nach Spieldauer drei bis fünf Teile, dann der Stapellauf. Das Schiff bleibt den ganzen Abend so |
| Krämer-Auktion | `src/games/market/` | spielbar: Alle brüllen in ihr Handy, wer lauter ist, darf mehr bieten. Fünf Gegenstände kommen geheim unter den Hammer. Jedes Gebot ist weg, auch wenn man verliert |
| Seemannsgarn und Schätzrunde | `src/games/tavern/` | spielbar: Ein Gast erzählt eine wahre Geschichte und verschluckt das letzte Wort. Alle erfinden eins und suchen dann das echte. Wer aus Versehen das echte schreibt, hat die Punkte sicher und erfindet noch eine Lüge dazu. Zum Schluss schätzt die Crew Zahlen über die Leute im Raum. |
| Kampf ums Steuerrad | `src/games/wheel/` | spielbar: Alle kurbeln mit dem Finger. Wer am meisten schafft, trägt den Kapitänshut und wählt allein die Route: Nebel oder Riffe |
| Der Flug | `src/games/flight/` | läuft: Zwischen den Stationen schwenkt die Kamera in den Himmel. Krakeel fliegt voraus, sagt, wohin es geht, und zieht ein Banner: Wer hat gerade den meisten Ruhm? |
| Die Seekarte | `src/games/chart/` | läuft, wenn der Knopf „Seekarte“ in der Lobby am Fernseher auf „an“ steht. Dann ersetzt sie den Flug: Zwischen den Stationen fährt das Schiff der Crew über eine Karte, und der Nebel gibt frei, was es entdeckt. Davor hängen die Steckbriefe: Wer den meisten Ruhm hat, hängt vorne |
| Nebel | `src/games/fog/` | spielbar: Der Nebel reißt kurz auf, dann zeichnet jeder seinen Kurs aus dem Gedächtnis. Den besten rudert die Crew ab, halb links, halb rechts. Sie sitzt dabei an Deck, und die Kamera fährt hinter dem Schiff her |
| Alle Mann an Deck | `src/games/storm/` | spielbar: Einer sieht auf dem Handy, welches Werkzeug das Schiff braucht, und brüllt es. Wer dieses Werkzeug hat, drückt seinen Knopf, bevor die Welle da ist. Bei jeder Welle ruft ein anderer. Bei der Riesenwelle halten sich alle fest |
| Der Zoll | `src/games/customs/` | spielbar: Einer trägt die Zollmütze, die anderen haben drei geheime Kisten. Sie lügen, bestechen und betteln, und der Zoll stempelt: durch oder öffnen. Ab sieben Spielern gibt es zwei Beamte |
| Der Glitzer-Tribut | `src/games/glitter/` | spielbar: Das Handy ist eine Kamera. Alle suchen im Raum Dinge in den gezeigten Farben und machen Fotos. Wer zuerst alle Farben hat, gewinnt. Ohne Kamera wühlt man in einer Kiste voll Papier |
| Der Spitzel | `src/games/spy/` | spielbar: Einer arbeitet heimlich gegen die Crew, ab 8 Spielern sind es zwei. Alle packen geheim Kisten. Jede gute Kiste bringt allen Ruhm, faulen Fisch kann nur der Spitzel einpacken. Dann wird geredet und abgestimmt. Allein und zu zweit helfen Matrosen mit |
| Kanonen-Duell | `src/games/duel/` | spielbar: Alle kämpfen zusammen gegen ein anderes Schiff. Auf dem Handy: Kippen zielt, Tippen feuert, dann Kugel ins Rohr wischen und zweimal stopfen. Der Knopf „Ducken“ schützt vor seinen Kugeln |
| Das Orakel | `src/games/oracle/` | spielbar: ein Quiz mit Buzzer. Die Fragen sind Rätsel und Dinge, die an diesem Abend passiert sind. Wer richtig liegt, verflucht einen anderen, wer falsch liegt, sich selbst. Wer zu früh drückt, muss warten |
| Die Höhle | `src/games/cave/` | spielbar: ein kurzes Rollenspiel mit vier bis fünf Räumen. Jeder hat eine Fähigkeit und bekommt geheime Hinweise aufs Handy. Die Crew redet, stimmt ab, und dann würfelt einer durch Schütteln. Je besser der Weg, desto mehr Seiten des Würfels sind grün. Server, Fernseher und Handy rechnen denselben Wurf mit echter Physik (`src/shared/dice.ts`) |
| Die Schatz-Wette | `src/games/treasure/` | spielbar: Münzen fallen mit echter Physik in eine Truhe. Alle schätzen die Zahl, schauen am Handy noch einmal durchs Schlüsselloch und setzen etwas Ruhm als Pfand. Dann wächst der Münzturm an den Tipps vorbei. Der Schatz ist etwa so viel wert wie aller Ruhm und alle Dublonen der Crew zusammen. Danach zählt die Beute: Viele Dublonen bringen noch einmal Ruhm |
| Die Siegerehrung | `src/games/finale/` | spielbar: Sterne regnen auf die Steckbriefe, wer den meisten Ruhm hat, bekommt den Hut, alle anderen eine Medaille für etwas, das heute wirklich passiert ist. Die Crew entscheidet über ihr Schiff, und jeder kann seinen Steckbrief als Bild auf dem Handy sichern. Danach beginnt ein neuer Abend |
| Riff-Slalom | `src/games/reef-slalom/` | spielbar in 3D, von der Abfahrt bis in den Sturm. Man fährt nach links, rechts, vor und zurück. Wer übrig bleibt, muss noch durch das letzte Stück Riff, dann kommt die offene See. Auf echten Laptops noch nicht gemessen |
| Übergang vom Film ins Riff und in den Sturm | `scenes/reef-crossing/` | die Probeszene dazu, für einen Spieler ohne Handy |
| Die Wende | `scenes/the-turn/` | Probeszene, 50 Sekunden Film |

## Spielen

Am besten läuft das Spiel auf [einem eigenen Server](#auf-einem-eigenen-server): Handys kommen aus jedem Netz herein und lenken durch Neigen: links, rechts, vor und zurück.

1. Am Laptop, der am Fernseher hängt, die Adresse öffnen und auf „Lobby starten“ klicken. `F` schaltet auf Vollbild.
2. Alle scannen den QR-Code auf dem Fernseher und tippen auf „Anheuern“. Dann zieht jeder auf dem Handy seinen Piraten an. Danach kommt der eigene Steckbrief: Zuerst brüllt jeder sein „Arrr!“ ins Handy, dann macht er ein Foto. Den Schrei hören alle, wenn dieser Pirat eine Runde gewinnt, und das Foto hängt bei der Siegerehrung und auf der Seekarte. Wer „Später“ tippt, holt den Schrei jederzeit nach: Oben auf dem Handy steht dann „Schrei fehlt!“. Beides ist freiwillig und wird nach dem Abend gelöscht. Ohne Kamera geht es auch: auf der Startseite die vier Buchstaben eintippen, die unter dem QR-Code stehen.
3. Wer zuerst angeheuert hat, wählt die Spieldauer (kurz 50, mittel 60 oder lang 75 Minuten) und startet mit „Alle da? Los!“. Das Spiel verteilt die Zeit auf alle Stationen. Braucht ihr länger, bekommen die späteren Stationen weniger Runden. Am Laptop geht es auch mit der Eingabetaste. Der Film am Anfang dauert knapp eine Minute. Wer ihn schon kennt, tippt auf „Überspringen“, am Laptop erscheint der Knopf, sobald sich die Maus bewegt.
4. In der Werft malt jeder auf dem Handy: erst den Rumpf, dann das Segel und die Flagge, und wenn der Abend lang genug ist, auch die Galionsfigur und die Kanonen. Mit diesen Kanonen schießt ihr später im Duell. Eine Runde dauert so lange, wie die Kerze brennt, oder bis alle auf „Fertig“ tippen. Danach hängen die Entwürfe am Fernseher, und jeder stimmt auf dem Handy für das beste fremde Teil. Holz bekommt einen Nagel, alles andere eine Klammer. Bei Gleichstand zählt die Stimme des Kapitäns doppelt, sonst entscheidet eine Münze. Die ganze Werft überspringt nur der Laptop.
5. Auf dem Markt braucht das Handy das Mikrofon. Hier misst es nur, wie laut du brüllst, nimmt nichts auf und schickt nur eine Zahl. Ein Balken zeigt, wie laut du gerade bist. Ohne Mikrofon haust du stattdessen auf den Bildschirm. Beim Glitzer-Tribut braucht es die Kamera. Sie löst von allein aus, sobald sie die gesuchte Farbe sieht. Die Fotos sind winzig, gehen nur an den Fernseher eurer Runde und werden nirgends gespeichert.
6. Ihr sammelt zwei Dinge, und beide stehen oben rechts auf dem Handy. **Ruhm** (Stern) gibt es in fast jeder Station, und wer am Ende den meisten hat, gewinnt. **Dublonen** (Münze) gibt es nur für echte Beute, zum Beispiel beim Zoll und aus der Schatztruhe. Am Schluss bringt die Beute noch einmal Ruhm.
7. Alles Weitere sagt Krakeel. Während der Fernseher erzählt, zeigt das Handy vier Knöpfe: jubeln, buhen, Tomaten werfen, Rum hochhalten. Sie entscheiden nichts, aber manchmal antwortet eine Figur. Das Rennen beginnt, sobald alle einmal gelenkt haben, spätestens nach einer halben Minute. Nach der Siegerehrung beginnt in der Taverne ein neuer Abend. „Party beenden“ bringt den Fernseher und alle Handys zurück auf die Startseite.
8. Wer später kommt, heuert einfach mitten im Abend an: Bewegt am Laptop die Maus, dann erscheint der QR-Code unten links. Neue starten mit so viel Ruhm und so vielen Dublonen, wie die anderen im Schnitt haben. Wer sein Handy weglegt, schläft in der Hängematte, und die Spiele laufen ohne ihn. Kommt das Handy zurück, wacht die Figur auf und hat noch ihren ganzen Ruhm und alle Dublonen.
9. **Pause:** Auf jedem Handy ist oben links ein Pause-Knopf. Dann steht alles still, auch Stimmen, Musik und Kerze. Jedes Handy kann weitermachen, davor zählt das Spiel von drei herunter. Solange Pause ist, kann jeder seinen Steckbrief ändern: Aussehen, Namen, Schrei und Foto. Am Laptop geht es mit `P`.
10. Fällt das Spiel mitten im Abend aus, ist nichts verloren: Startet es wieder, trifft sich die Crew an Deck. „Weiter geht’s“ macht mit derselben Station weiter, mit allem Ruhm, allen Dublonen, dem gemalten Schiff und den Fotos. Die Station beginnt dabei von vorn, in der Werft bleiben sogar die halb fertigen Bilder. Genauso wartet der Abend, wenn am Ende einer Station alle Handys schlafen.

Allein geht es auch: Dann kommt nach einer Dreiviertelminute das offene Meer. Gegner ohne Handy gibt es nur auf Wunsch, mit „Übungspirat dazu“. Jedes Boot hat drei Planken, und jeder Treffer kostet eine. Wer am weitesten kommt, gewinnt. `M` blendet die Messung ein und aus, auch die Bilder pro Sekunde (FPS) unten links. Zu jedem Handy stehen dort auch FPS und JavaScript-Zeit pro Bild. Die Prozentzahl sagt, wie viel der Zeit das Handy rechnet, sie ist ein Maß für den Akku.

Hat der Browser keine 3D-Grafik, zeigt der Fernseher das Rennen flach von oben. Ist der Laptop zu langsam, zeichnet er sofort von selbst mit weniger Auflösung: Flüssig ist wichtiger als scharf. Läuft das Bild wieder ruhig, versucht er es nach einer Weile mit mehr. Die aktuelle Auflösung zeigt `M`.

## Auf dem Laptop starten

Zum Entwickeln, oder für eine Party ohne Internet. Du brauchst Node.js 20 oder neuer.

| | Linux, macOS, WSL | Windows |
|---|---|---|
| Spiel, Handys kommen über das WLAN | `./start.sh` | `start.cmd` |
| dasselbe, hält sich selbst aktuell | `./start.sh live` | `live.cmd` |
| ohne Handys, nur auf diesem Rechner | `./start.sh local` | `without-phones.cmd` |
| Selbsttest mit simulierten Handys | `./start.sh self-test` | `self-test.cmd` |

Beim ersten Mal lädt das Skript die Pakete, danach startet es sofort und der Browser öffnet die Lobby.

Im WLAN lenkt man **mit dem Finger statt durch Neigen**: nach links und rechts, nach oben für vorwärts. Browser geben den Sensor nur auf verschlüsselten Seiten frei, und die Adresse im WLAN ist nicht verschlüsselt.

## Live: neue Commits kommen von selbst

`./start.sh live` startest du einmal am Abend. Alle 15 Sekunden schaut es ins Repo. Gibt es einen neuen Commit auf dem Branch, holt es ihn und startet das Spiel neu, nie mitten in einem Abend.

- Adresse, QR-Code und Schlüssel bleiben gleich, Fernseher und Handys verbinden sich von selbst wieder.
- Hat sich die Handy-Seite geändert, lädt sie neu. Dann tippt jeder noch einmal auf „Anheuern“.
- Startet eine Fassung nicht, wartet es auf die nächste.
- Eigene Änderungen im Ordner fasst es nicht an. Passen sie nicht zu einem neuen Commit, meldet es das und holt nichts.
- Alles, was auf dem Branch landet, läuft damit ohne Rückfrage auf deinem Rechner.

`PARTYBOX_LIVE_SECONDS` ändert den Takt.

## WSL

Leg den Ordner in die WSL selbst, z. B. nach `~/piratenpack`, nicht nach `/mnt/c`. Das ist viel schneller, und die Pakete für Windows und Linux kommen sich nicht in die Quere. Der Fernseher-Tab öffnet sich im Browser von Windows.

**Damit Handys hereinkommen, braucht die WSL eine Einstellung.** Sonst steckt sie hinter einer inneren Adresse, die kein Handy sieht. Nötig ist Windows 11 ab 22H2:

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
| `src/server/` | Räume, Schlüssel, WLAN-Eingang, Auto-Update. `saved.ts` ist der Spielstand auf der Platte, `voice/` spricht die Sätze mit Namen und Zahlen |
| `src/tv/`, `src/phone/` | TV-Ansicht, Handy-Ansicht mit der Startseite |
| `src/both/` | TV und Handy zusammen auf einem Gerät, zum Testen |
| `src/games/reef-slalom/` | `rules.ts` die Spielregeln ohne Grafik und ohne Netz, `timing.ts` der Ablauf, `lines.ts` Krakeels Sätze, `mood.ts` die Gesichter, `oars.ts` die Ruder, `stage.ts` das Bild, `voices/` Krakeels Stimme und die Ausrufe der Crew |
| `src/games/shipyard/` | die Werft: `rules.ts` Runden, Nägel und Kapitän, `timing.ts` der Ablauf, `doodles.ts` was die Übungspiraten malen, `lines.ts`, `stage.ts`, `voices/` wie im Riff |
| `src/games/harbor/` | der Start am Hafen: `timing.ts` der Ablauf, `lines.ts` die Sätze, `stage.ts` das Bild, `voices/` die Stimmen |
| `src/games/market/` | der Markt: `rules.ts` das Drehbuch mit den Regeln, `lines.ts`, `stage.ts`, `voices/` |
| `src/games/tavern/` | die Taverne am zweiten Abend: `lines.ts` auch mit den 74 Geschichten und 49 Fragen. Der Fernseher lädt nur die Stimmen, die an diesem Abend drankommen, `rules.ts`, `stage.ts`, `voices/` |
| `src/games/wheel/`, `src/games/fog/`, `src/games/storm/`, `src/games/customs/`, `src/games/glitter/`, `src/games/spy/`, `src/games/duel/`, `src/games/oracle/`, `src/games/cave/`, `src/games/treasure/`, `src/games/finale/` | Steuerrad, Nebel, Sturm, Zoll, Glitzer-Tribut, Spitzel, Kanonen-Duell, Orakel, Höhle, Schatz-Wette und Siegerehrung, aufgebaut wie der Markt. `bay.ts` ist die Karte der Bucht für Server, TV und Handy |
| `src/games/show/` | die Regie für alle Stationen, die der Server Satz für Satz steuert: `engine.ts` Uhr, Fragen und Antworten, `purse.ts` Ruhm und Dublonen, `night.ts` was die Crew über den Abend sammelt, `bots.ts` was Übungspiraten antworten |
| `src/games/chart/` | die Seekarte: `rules.ts` wann sie kommt und wie lange, `pictures.ts` das Kartenblatt und alles, was darauf steht, `stage.ts` das Bild |
| `src/games/flight/` | der Flug: `rules.ts` was Krakeel sagt und was auf dem Banner steht, `stage.ts` das Bild |
| `src/games/evening.ts` | die Reihenfolge der Stationen |
| `src/shared/` | Protokoll, Kleiderschrank, die Zeichnungen als kurzer Text, Messung und das, was jedes Spiel erfüllen muss |
| `src/paper/` | der flache Papier-Malkasten, für Browser ohne 3D-Grafik |
| `src/stage/` | der Malkasten: gezeichnete Kulissen, Figuren, Schiff, Hafen, Riff, Bildausgabe und Ton. `novel.ts` ist der Zeichenstil: Gesichter, Gefühle, Himmel und Wolken. `tone.ts` dämpft alle Farben. `pace.ts` regelt die Auflösung, `painter.ts` malt die Figuren von TV und Handy in einem zweiten Thread, `drawing.ts` malt, was die Spieler gezeichnet haben, `gun.ts` baut daraus die Kanonen. TV, Handy und Probeszenen benutzen denselben |
| `src/site/` | Icons, das Schiff der Startseite, das Vorschaubild für verschickte Links und `robots.txt` |
| `scenes/<name>/` | eine Szene, dazu ihre Stimmen als MP3 |
| `tools/` | `voices.py` spricht alle festen Sätze (wie schwierige Wörter klingen, steht in `src/server/voice/sounds.ts`), `points.py` würfelt die Punkteverteilung durch, `images.ts` macht Icons und Vorschaubild neu |

`npm test` prüft Regeln, Neigung, Schlüssel, Grenzen, WLAN und Auto-Update. `npm run types` prüft die Typen.

## Regeln für alles, was dazukommt

- **Keine Gameshow:** Film und Spiel gehen ohne Schnitt ineinander über. Es gibt keine Titelkarten, Rundenzähler oder Ergebnistafeln.
- **Graphic Novel:** Kräftige Tuschelinien, harte Schatten, gedämpfte Farben und warmes Licht. Alles steht als gezeichnete Kulisse in einem echten 3D-Raum. Farben laufen über `tone()`, damit nichts bunter ist als der Rest. Im Film fährt die Kamera, im Spiel ruht sie.
- **Text verdeckt nie eine Figur.** Der Papagei Krakeel erklärt, was zu tun ist.
- **Festes wird gesprochen, Wechselndes nur gezeigt:** Feste Sätze stehen in `lines.ts` und werden aufgenommen. Jede Entscheidung braucht einen Satz, der die Möglichkeiten vorliest (`says` bei `decide`). Namen, Zahlen und Texte der Spieler liest niemand vor, sie stehen auf einer Tafel oder über einem Kopf. Das Drehbuch schreibt sie mit `call` und sagt mit `shown`, wie viele Sekunden die Crew zum Lesen hat. Kein Satz schneidet einen anderen ab. Tests prüfen das.
- **Regeln rechnet der Server.** Ein Spiel ist ein Modul ohne Grafik und ohne Netz, damit Bots und Tests es benutzen können.
- **Ein Handy genügt zum Testen.** Jedes Spiel braucht Übungsgegner.
- **Code auf Englisch:** Dateien, Namen und Kommentare. Texte, die jemand beim Spielen sieht oder hört, sind deutsch.

## Mit nur einem Handy testen

- **Testmodus:** Der Knopf steht in der Lobby am Fernseher, oder du öffnest gleich `/tv?test`. Links stehen alle Spiele, rechts die Durchgänge dazu: was du tun sollst und worauf du achtest. Alle Durchgänge zusammen zeigen alles, was in einem Spiel passieren kann. Übungspiraten, Ruhm, Dublonen und Gegenstände sind schon da. „Vorspulen“ (oder Pfeil rechts) springt zur nächsten Stelle, an der du etwas tust. Danach kommt wieder die Liste, und mit „Nächster Test“ geht es auch vom Handy aus weiter. Die Durchgänge stehen in `src/games/trial.ts`.
- **Allein mit einem Handy testen:** Unten auf der Startseite steht „Allein testen: TV und Handy auf einem Gerät“, oder du öffnest gleich `/both`. Hochkant liegt der Fernseher über dem Handy, quer daneben. Ein Tipp auf den Fernseher macht ihn groß, der Knopf rechts wechselt zwischen Fernseher, Handy und beidem. „Spiele“ öffnet die Liste mit allen Durchgängen. Das Mikrofon hört hier auch den Ton des Fernsehers mit, zum Beispiel auf dem Markt.
- **Testhandy dazu:** Der Server spielt selbst ein Handy. Es kommt über dieselbe Adresse wie ein echtes herein, lenkt und malt von allein und misst mit. Es fehlen nur das Netz des Handys und sein Sensor.
- **Direkt zu einer Station:** `/tv?from=market` startet nach der Taverne gleich mit dem Markt. Es geht jeder Name aus `src/games/evening.ts`.
- **Übungspirat dazu:** Ein Gegner ohne Netz. Er misst nichts.
- **Klick auf den QR-Code:** Öffnet ein Handy in einem kleinen Fenster. Du lenkst mit den Pfeiltasten, auch vor und zurück.
- **Ganz ohne Handy:** `./start.sh self-test` oder `self-test.cmd` fährt zwei Rennen von allein.

Nach jedem Rennen auf dem Laptop schreibt das Programm die Zeiten und die Bilder pro Sekunde in `measurements.txt`. Adressen, Schlüssel und Namen stehen nicht darin.

## Was die Messung bedeutet

In der Taverne und an Deck steht neben jedem Namen die Zeit vom Senden der Neigung bis zum gezeichneten Bild, als Median. Darunter steht für das langsamste Handy, wie viel davon Netz, Server und Fernseher brauchen.

Nicht enthalten sind der Sensor im Handy und die Verzögerung des Fernsehers. Stell den Fernseher auf den **Spielmodus**, sonst kommen dort leicht spürbar Millisekunden dazu.

| Median | Einschätzung |
|---|---|
| unter 80 ms | fühlt sich direkt an |
| 80 bis 150 ms | spielbar, die Lenkung sollte etwas weicher werden |
| über 150 ms | zu träge für Riff-Slalom, dann ist der direkte Weg im WLAN besser |

Diese Grenzen sind eine Schätzung für den Anfang. Entscheidend ist, wie es sich für euch anfühlt.

## Wie schnell das Bild ist

Der Fernseher misst alle fünf Sekunden, wie schnell er zeichnet und was wie lange braucht. Die Handys messen mit (`"phone": 1`). Der Server hebt die letzten 1000 Zeilen in `speed.txt` auf:

```bash
curl 'https://party.example.de/speed?n=100'
```

Jede Zeile ist ein JSON-Objekt, die neueste steht unten. Alle Zeiten sind Millisekunden pro Bild.

| Feld | Bedeutung |
|---|---|
| `card`, `browser`, `screen`, `cores` | der Computer, einmal pro Seite. `paint` und `shaders`: so lange dauert der Start |
| `fps`, `lines`, `quality` | Bilder pro Sekunde, Bildzeilen, Anteil der größten Auflösung |
| `middle`, `slow`, `worst`, `late` | Abstand der Bilder: Median, 95 %, längster, Anzahl über 25 ms |
| `stage`, `draw`, `page`, `blocked` | unser JavaScript: Szene bewegen, Zeichenbefehle, Texte. `blocked`: so viele Millisekunden pro Sekunde war die Seite blockiert |
| `phone`, `js`, `busy` | Zeile eines Handys: Millisekunden JavaScript pro Bild und Anteil der Zeit in Prozent |
| `gpu` | die Grafikkarte: Schatten, Szene, Unschärfe, Körnung. Nur Chrome und Edge verraten das |
| `atMost` | in Firefox und Safari: So lange braucht die Grafikkarte höchstens für ein Bild. Unter 11,5 liegt ein Ruckeln nicht an ihr, dann bleibt die Auflösung, wie sie ist |

Die Adresse ist öffentlich. Darum stehen dort keine Namen, keine Netzadressen und keine Schlüssel.

## Schutz

- Der QR-Code enthält einen zufälligen Party-Schlüssel mit 128 Bit. Ohne ihn lehnt der Server jede Verbindung ab. Er steht hinter dem `#` in der Adresse und landet darum in keinem Zugriffsprotokoll.
- Jeder darf eine Lobby starten, ein Passwort gibt es nicht. Eine laufende Party übernimmt trotzdem niemand: Den Schlüssel für die TV-Ansicht hat nur der Browser, der sie gestartet hat.
- „Party beenden“ macht den QR-Code ungültig und löscht alles, was der Server über die Party weiß.
- Der [Spielstand](#spielstand) auf der Platte enthält Schlüssel, Namen, Fotos und Schreie. Nur der Benutzer des Servers darf die Dateien lesen, und sie verschwinden mit der Party.
- Grenzen: 10 Spieler, 90 Nachrichten pro Sekunde und Handy, 2 KB pro Nachricht, 50 Lobbys zugleich und 10 pro Anschluss. Wird es voll, weicht die älteste verlassene Lobby.
- Auf dem Laptop lauscht das Spiel nur auf `127.0.0.1` und auf der WLAN-Adresse. Am Router ist nichts offen. Ohne WLAN-Eingang geht es mit `PARTYBOX_WIFI=off`.
- Der Weg über das WLAN ist nicht verschlüsselt. Wer im selben WLAN mitliest, kann mitspielen und die Party stören. An den Laptop kommt er damit nicht.

## Auf einem eigenen Server

`compose.yaml` startet das Spiel hinter einem [nginx-proxy](https://github.com/nginx-proxy/nginx-proxy) im Docker-Netz `global`. Auf dem Server genügt diese eine Datei, bauen muss man nichts. Daneben gehört eine `.env` mit der Adresse:

```ini
DOMAIN=party.example.de
```

Dann startest du es:

```bash
docker compose up -d
```

Der erste Start holt das Repo und die Pakete. Am Fernseher öffnest du `https://<DOMAIN>` und tippst auf „Lobby starten“. Jeder Klick darauf öffnet eine neue Lobby. `https://<DOMAIN>/tv` macht dagegen mit der letzten Party dieses Browsers weiter, wenn es sie noch gibt.

Danach aktualisiert sich der Server selbst:

- Alle 5 Sekunden schaut er nach `main`. Ein Push ist nach wenigen Sekunden live.
- Läuft gerade ein Abend, wartet er bis zu dessen Ende. Ein Push stört also keine Party. Lobbys und QR-Codes bleiben, Fernseher und Handys verbinden sich von selbst wieder.
- Startet eine Fassung nicht, läuft die letzte gute weiter.
- Was auf `main` landet, läuft ohne Rückfrage auf dem Server.

Ein anderer Reverse Proxy geht auch. Er braucht HTTPS, muss WebSockets durchreichen, den `Host`-Kopf unverändert lassen und `X-Forwarded-For` setzen.

### Spielstand

Jede Party ist eine kleine Datei in dem Ordner, den `PARTYBOX_DATA` nennt. Bei `compose.yaml` liegt er im Volume `home`: Darin sind das Repo, die Pakete und unter `data/` die Partys. Darum geht ein Abend nach jedem Neustart weiter, egal ob der Container neu ist, das Spiel abstürzt oder der ganze Server neu startet.

| Was passiert | Was mit dem Abend ist |
|---|---|
| Push auf `main` | stört nicht, das Update kommt nach dem Abend |
| Absturz, `docker compose restart`, `down` und `up -d`, Neustart des Servers | „Kurze Flaute!“ auf dem Fernseher, dann weiter mit derselben Station |
| `docker compose down -v` | weg, denn `-v` löscht das Volume |

- **Was gespeichert wird:** Schlüssel, Namen, Kleider, Fotos, Schreie, Ruhm, Dublonen, Gegenstände, Entscheidungen und das gemalte Schiff. Bei jeder neuen Station sofort, sonst nach höchstens drei Sekunden.
- **Wann es gelöscht wird:** Fotos und Schreie am Ende des Abends. Die ganze Datei bei „Party beenden“ oder wenn `PARTYBOX_IDLE_MINUTES` lang niemand da war.
- **Pause bis morgen:** Mit `PARTYBOX_IDLE_MINUTES: 1440` hebt der Server einen Abend einen Tag lang auf. Am nächsten Tag öffnest du im selben Browser `https://<DOMAIN>/tv`.
- **Ältere `compose.yaml`:** Ohne `PARTYBOX_DATA` liegen die Partys unter `app/data/`. Das ist dasselbe Volume, du musst also nichts ändern.

### Stimme für Namen und Zahlen

Die festen Sätze sind Aufnahmen im Repo. Sätze mit Namen oder Zahlen und die Zettel aus dem Lügenspiel stehen nur als Text im Bild.

Mit `PARTYBOX_VOICE=on` spricht der Server auch diese Sätze, sobald sie gebraucht werden:

- **Einmal laden:** Beim ersten Start holt der Server im Hintergrund ein Sprachmodell von `huggingface.co` (63 MB) und prüft seinen Inhalt. Es bleibt unter `voice/` im Ordner von `PARTYBOX_DATA`.
- **Speicher:** Während einer Party braucht die Stimme etwa 350 MB Arbeitsspeicher. Zehn Minuten nach dem letzten Satz gibt der Server ihn wieder frei.
- **Ohne Internet:** Das Spiel läuft trotzdem, dann wie ohne diese Stimme.
- **Lizenzen:** Das Modell „Thorsten“ ist CC0. `sherpa-onnx` spricht es (Apache-2.0), `espeak-ng` liefert die Lautschrift (GPL-3.0). Beide kommen als npm-Pakete und liegen nicht im Repo.

### Bedienen

Was gerade läuft, wo der Spielstand liegt und wie viele Partys weitergehen:

```bash
docker compose logs -f
```

Neu starten, zum Beispiel nach einer Änderung an `compose.yaml` oder `.env`:

```bash
docker compose up -d --force-recreate
```

Die gespeicherten Partys ansehen:

```bash
docker compose exec piratenpack ls -l /home/node/data
```

Alle Partys wegwerfen und leer anfangen. Das löscht das ganze Volume, der nächste Start mit `docker compose up -d` holt Repo und Pakete neu:

```bash
docker compose down -v
```

### Ohne Auto-Update

Dafür gibt es das fertige Image. Jeder Push auf `main`, der die Tests besteht, veröffentlicht es neu. Der Spielstand liegt unter `/data`, darum gehört dort ein Volume hin:

```bash
docker run -d --name piratenpack --restart unless-stopped -p 8080:8080 -v piratenpack:/data -e PARTYBOX_ADDRESS=https://party.example.de ghcr.io/kanti/piratenpack:latest
```

Fehlt das Volume, warnt das Spiel beim Start im Log. Dann läuft alles wie immer, aber mit dem alten Container ist auch jeder Abend weg.

### Update mit zwei Containern

Wer das Image selbst austauscht, lässt den alten Container laufen, bis kein Abend mehr läuft. **Beide Container brauchen dasselbe Volume an `/data`**, sonst ziehen nur die QR-Codes um und jede Party beginnt wieder in der Taverne. Der Ablauf, hier mit den Containern `alt` und `neu`:

1. `neu` starten, mit denselben Einstellungen und `-v piratenpack:/data`.
2. Warten, bis der alte Container `no` sagt:

```bash
docker exec alt wget -qO- http://127.0.0.1:8081/racing
```

3. Die Partys übergeben:

```bash
docker exec alt wget -qO- http://127.0.0.1:8081/rooms | docker exec -i neu sh -c 'wget -qO- --post-data="$(cat)" http://127.0.0.1:8081/rooms'
```

4. `alt` stoppen. Fernseher und Handys verbinden sich von selbst mit `neu`.

### Einstellungen

Alle Einstellungen sind Umgebungsvariablen. In `compose.yaml` stehen sie unter `environment`.

| Variable | Standard | Bedeutung |
|---|---|---|
| `PARTYBOX_MODE` | `laptop` | `server` öffnet das Spiel nach außen und verlangt eine Adresse |
| `PARTYBOX_ADDRESS` | leer | öffentliche HTTPS-Adresse des Servers |
| `PARTYBOX_DATA` | `data` neben der README, in `compose.yaml` `/home/node/data`, im Image `/data` | Ordner für den Spielstand. `off` speichert nichts, dann ist nach einem Neustart alles weg |
| `PARTYBOX_LIVE_SECONDS` | 15, in `compose.yaml` 5 | so oft schaut der Live-Start ins Repo |
| `PARTYBOX_VOICE` | aus | `on` schaltet die Stimme für Namen und Zahlen ein, siehe „Stimme für Namen und Zahlen“ |
| `PARTYBOX_MAX_ROOMS` | 50 | gleichzeitige Lobbys |
| `PARTYBOX_MAX_ROOMS_EACH` | 10 | davon höchstens so viele pro Anschluss |
| `PARTYBOX_MAX_PLAYERS` | 10 | Spieler pro Party |
| `PARTYBOX_MAX_MESSAGES` | 90 | pro Sekunde und Handy |
| `PARTYBOX_IDLE_MINUTES` | 30 | danach verschwindet eine verlassene Party, auch von der Platte |
| `PARTYBOX_WIFI` | `find` | Eingang im WLAN auf dem Laptop: `off` schaltet ihn ab, eine IP-Adresse legt ihn fest |
| `PARTYBOX_CONTROL_PORT` | leer, im Image 8081 | nur im Container erreichbar, für Updates mit zwei Containern: siehe oben: `GET /racing` sagt, ob ein Abend läuft, `GET /rooms` und `POST /rooms` ziehen die Partys um |
| `PORT` | 8080 | Port |

## Wenn etwas klemmt

- **Der QR-Code vom Laptop lädt nicht:** Windows fragt beim ersten Start, ob Node.js ins Netz darf. Das muss erlaubt sein, auch für öffentliche Netzwerke, wenn Windows dein WLAN so führt. Hast du abgelehnt, ändere es unter „App durch die Windows-Firewall zulassen“. In Gast-WLANs sehen sich die Geräte oft nicht.
- **Neigen geht am Laptop im WLAN nicht:** Das kann nur der Server mit HTTPS, siehe „Auf dem Laptop starten“.
- **iPhone lenkt nicht:** Die Bewegung wurde abgelehnt. Seite neu laden und beim Nachfragen erlauben.
- **Handy ohne Sensor:** Finger links oder rechts auf den Bildschirm halten.
