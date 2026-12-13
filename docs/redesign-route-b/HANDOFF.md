# Redesign Route B – „Nativ, fett, still“ · Übergabe an Entwicklung

Design-Quelle: `reminders-plus-redesign.pen` (Repo-Root), Page 1, Abschnitt „Route B“ + „Edge Cases & Szenarien“.
Screenshots: `docs/redesign-route-b/screens/*.png` (Dateiname = Screen-ID unten).

> Die Mockups nutzen Inter als Platzhalter für **SF Pro**. Im Code immer Systemschrift (`Fonts.sans` / `system-ui`) verwenden.
> Preise auf Paywall/Limit-Sheet sind Platzhalter – echte Preise kommen aus `context/premium-store.tsx` (StoreKit).

---

## 1. Grundsatz

1. **System zuerst.** Native Komponenten statt Nachbauten: `NativeTabs` (bereits in `app/(tabs)/_layout.tsx`), native Large Titles, native Sheets (`presentation: "formSheet"` + Detents), `UISwitch`, Kontextmenüs (`@react-native-menu/menu`), SF Symbols (`IconSymbol`).
2. **Liquid Glass nur dort, wo iOS es selbst nutzt:** Tab-Bar, Toolbar-Buttons (rund, 44 pt), Plus-Button, Toasts, Such-Feld. Inhalte (Listen, Karten) liegen auf **festen** Flächen. Kein Glas auf Glas.
   Umsetzung: `components/ui/glass-surface.tsx` (`expo-glass-effect`), Fallback < iOS 26 über `fallbackBackgroundColor`.
3. **Drei Markenregeln** (siehe `00-brand.png`):
   - **Das Logo ist der Knopf:** Das orange Plus (abgerundetes Quadrat) ist App-Icon, Hinzufügen-Button neben der Tab-Bar, Widget-Button, Paywall-Hero.
   - **Ein Tag, ein Feld:** Fortschritt immer als abgerundete Felder (Radius ≈ 28 % der Kantenlänge). 8 Felder für heute, 7×15 im Verlauf, 14 im Widget. **Orange = erledigt.** Nichts anderes.
   - **Eine große Zahl pro Screen** in Heavy/Black (900), alles andere Regular/Semibold.

## 2. Tokens

Neu in `constants/theme.ts` anlegen (ersetzt `tintColorLight` `#0a7ea4`):

| Token | Light | Dark | Verwendung |
|---|---|---|---|
| `accent` | `#FF4F00` | `#FF4F00` | Plus-Button, erledigte Felder, Überfällig-Text, Parse-Highlights |
| `label` | `#000000` | `#FFFFFF` | Text, **primäre Buttons (schwarz/weiß gefüllt)** |
| `secondaryLabel` | `#3C3C4399` | `#8E8E93` | Meta-Zeilen |
| `tertiaryLabel` | `#C7C7CC` | `#48484A` | „/8“, leere Ringe |
| `background` | `#F2F2F7` | `#000000` | Screen-Hintergrund (systemGroupedBackground) |
| `surface` | `#FFFFFF` | `#1C1C1E` | Inset-Gruppen, Karten |
| `separator` | `#3C3C4326` | `#FFFFFF1F` | 0,5 pt, Einzug 54 pt |
| `cellEmpty` | `#0000000F` | `#FFFFFF1F` | leere Felder |
| Heatmap-Stufen | `accent` mit Alpha 0 / 25 / 50 / 75 / 100 % | gleich, leer = `#FFFFFF14` | |

Bevorzugt `PlatformColor`/`DynamicColorIOS` für System-Grautöne.

**Typo (SF Pro):** Large Title 34/800 · Hero-Zahl 96/900, Tracking −5 · Verlauf-Zahl 180/900 · Section 20/800 · Row 17/400 · Meta 14/400 · Tab-Label 10/600.
**Radien:** Inset-Gruppe 26 · Karten/Tiles 24 · Sheet 38 · Glas-Button 22 (44 pt) · Plus-Button 22 (62 pt, *kein* Kreis – Logo-Form).
**Abstände:** Screen-Rand 20 · Section-Gap 22 · Row-Padding 12/16.

## 3. Komponenten (siehe `99-komponenten.png`)

| Komponente | Bestehende Datei | Änderung |
|---|---|---|
| Tab-Bar | `app/(tabs)/_layout.tsx` (`NativeTabs`) | Tabs: **Heute · Listen · Notizen · Verlauf**. Suche wandert als Glas-Button in die Toolbar von „Heute“ (bzw. Search-Role-Tab, falls nativ verfügbar). Tint = `accent`. |
| Plus-Button | `components/ui/floating-add-button.tsx` | Orange abgerundetes Quadrat 62 pt, Glas mit Tint `#FF4F00F2`, weißes Plus (Strichstärke ≈ 11 %). Rechts neben der Tab-Bar, unten bündig. Ersetzt die „Neue Aufgabe“-Pille. |
| Glas-Toolbar-Button | `components/ui/header-icon-button.tsx` | 44 pt rund, `GlassSurface` regular. |
| Task-Row | `components/tasks/swipe-task-row.tsx`, `task-row-style-tokens.ts` | Ring 24 pt (`tertiaryLabel`, 2 pt) · Titel 17 · Meta 14 · Flag nur wenn markiert. Erledigt: Ring schwarz gefüllt + weißer Haken, Titel `#AEAEB2`. |
| Tagesfelder | neu: `components/ui/day-cells.tsx` | `n` Felder, `done` gefüllt orange, Rest `cellEmpty`; Höhe 20, Gap 5, Radius 5. Leerzustand: gestrichelter Rand. |
| Heatmap | neu: `components/ui/heatmap.tsx` | 7 Zeilen × 15 Wochen, Zelle 18 pt, Gap 5, Radius 5; Legende 0 → 8+. Verpasster Tag: orange Outline. Heute: graue Outline. |
| Toast | neu | Glas-Kapsel 56 pt, Tint `#000000D9`, Aktion rechts („Widerrufen“ in `accent`, „Teilen“ weiß). Über der Tab-Bar. |

## 4. Screens

| ID | Datei | Code-Ort | Kernpunkte |
|---|---|---|---|
| B1 Heute | `B1-heute.png` | `app/(tabs)/home/index.tsx` / `today.tsx` | Large Title + Datum · Hero „5/8“ (900) + Streak rechts (schwarz) · 8 Tagesfelder · Sections „Überfällig“ (Titel orange) und „Geplant“ als Inset-Gruppen · eingeklappte Zeile „4 weitere erledigt“. **Summen müssen stimmen:** erledigt + offen = Gesamt. |
| B2 Neue Aufgabe | `B2-neue-aufgabe.png` | `app/modal.tsx` / Task-Create | Natives Sheet + Tastatur. Erkannte Satzteile („mo 10 uhr #arbeit“) **inline orange** einfärben (Parser + ggf. `@react-native-ai/apple`), darunter als Chips. Accessory-Bar über Tastatur: Datum, Erinnerung, Ort, Flag, Liste, Wiederholung, Bild. Bestätigen = orange Kreis. |
| B3 Detail | `B3-aufgabe-detail.png` | `app/task/[id].tsx` | Listen-Label (orange, Caps) · Titel 30/800 · Notiz · zwei Inset-Gruppen mit nativen Switches (Tint `accent`) und Chevron-Zeilen; Badges einheitlich `#1C1C1E`. Unten: schwarzer „Erledigt“-Button + Glas-Löschen. |
| B4 Verlauf | `B4-verlauf.png` | `app/(tabs)/home/streaks.tsx` (+ `status.tsx`) | Immer dunkel. „12“ in 180/900 orange · „Tage in Folge. Rekord 21.“ · Heatmap · 3 Kennzahlen. |
| B5 Listen | `B5-listen.png` | `app/(tabs)/explore/index.tsx` | 2×2 Smart-Tiles (Heute = schwarz, Rest weiß, Zahl 34/900) · „Meine Listen“ ohne Emoji, dafür 5 Mini-Felder für den Fortschritt · Free-Limit-Hinweis „4 von 4“ + Link „Mehr mit Plus“ (`FREE_PROJECT_LIMIT`). |
| B6 Plus | `B6-plus-paywall.png` | `app/plus.tsx` | Logo 120 · „Das Plus.“ 64/900 · 3 Features mit orangen Haken · Pläne als Radio-Zeilen (Einmalig vorausgewählt) · schwarzer CTA · Legal. |

## 5. Edge Cases & Szenarien (müssen implementiert werden)

| ID | Datei | Auslöser | Verhalten |
|---|---|---|---|
| E1 Erster Start | `E1-erster-start.png` | 0 Aufgaben, kein Streak | „0“ grau, Felder gestrichelt, Streak „–“ / „Noch kein Streak“. 3 Vorschläge mit orangem Plus (ein Tap legt an). Hinweis-Bubble zeigt auf den Plus-Button, verschwindet nach erster Aufgabe. |
| E2 Tag voll | `E2-tag-voll.png` | erledigt == gesamt | Titel „Tag voll.“, Zahl orange, alle Felder orange, Section „Erledigt“. Toast „Streak gesichert: 13 Tage“ + Teilen. Haptik `.success`. |
| E3 Streak gerissen | `E3-streak-gerissen.png` | gestern 0 erledigt | „0“ weiß, „Gestern blieb leer. Rekord bleibt 21.“, verpasster Tag orange umrandet. Karte mit Switch „Erinnerung um 20:00, wenn der Tag noch leer ist“ (koppelt an `notification.streakNudge`). |
| E4 Überfällig & Wischen | `E4-ueberfaellig-wischen.png` | > 2 überfällig | Max. 2 Zeilen + „N weitere“ + schwarze Aktion „Alle auf heute“. Wischen rechts = Erledigt (orange Hintergrund + Haken). Nach Erledigen: Undo-Toast 4 s. |
| E5 Suche ohne Treffer | `E5-suche-ohne-treffer.png` | 0 Treffer | Suchfeld unten (Glas, iOS-26-Stil). Große „0“ + Query, Erklärung, schwarzer Button „Im Archiv suchen · N Treffer“, zuletzt gesucht als Chips. |
| E6 Free-Limit | `E6-free-limit.png` | 5. Liste im Free-Plan | Ersetzt `app/project/limit-modal.tsx`: Sheet mit Logo, „Liste 5 gibt’s mit Plus.“, CTA „Plus ansehen · ab {Preis}“, Sekundär „Eine Liste archivieren“. |
| E7 Dark Mode | `E7-dark-mode.png` | System dunkel | Tokens-Tabelle oben. Plus-Button behält volles Orange. Erledigt-Ring: weiß gefüllt, schwarzer Haken. |
| E8 Sperrbildschirm | `E8-sperrbildschirm.png` | 19:58, heute 0 erledigt | Push „Streak sichern“: „Heute ist noch nichts erledigt. Eine Aufgabe reicht, um deine 12 Tage zu halten.“ Lock-Screen-Widgets: rechteckig (0/8 + 8 Felder), rund (12 Tage). |
| E9 Widgets | `E9-widgets.png` | WidgetKit | Small „Heute 5/8 + Felder“ · Small „In Folge 12 + 14 Felder“ · Medium „5/8 + 3 nächste Aufgaben + Plus-Button (Deep Link `reminds://new`)“ · Large Heatmap. Benötigt Widget-Extension + App Group für Daten. |

## 6. Bewegung & Haptik

- Abhaken: Ring füllt sich (Spring ~0,35 s), passendes Tagesfeld färbt sich orange mit kurzem Scale-Puls; `Haptics.impactAsync(Light)`.
- Letzte Aufgabe des Tages: Feld-Reihe läuft einmal von links nach rechts durch; `notificationAsync(Success)`.
- Reduce Motion respektieren (nur Farbwechsel, kein Puls).

## 7. Empfohlene Reihenfolge

1. Tokens + `theme.ts`, Dark Mode
2. Tab-Bar-Umbau + Plus-Button + Toolbar-Suche
3. Task-Row, Day-Cells, B1 Heute inkl. E1/E2/E4
4. B2 Quick-Add (Sheet + Inline-Parsing)
5. B3 Detail
6. B4 Verlauf + Heatmap inkl. E3
7. B5 Listen + E6, B6 Paywall
8. E5 Suche
9. Widgets + Push (E8/E9)

## 8. Abnahme

- Jeder Screen vs. PNG in Light **und** Dark auf iPhone 16/17 (iOS 26) und einem iOS-18-Gerät (Glas-Fallback).
- Dynamic Type bis XXL: Hero-Zahlen skalieren mit, Zeilen brechen um statt abzuschneiden.
- Alle Strings über `i18n/locales/*.ts` (DE/EN zuerst, neue Keys anlegen).
- Zahlen konsistent: Hero, Felder, Section-Zähler, Widget und Push zeigen dieselben Werte.
