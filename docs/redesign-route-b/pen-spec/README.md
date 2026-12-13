# Pen-Spec – Route B

Maschinenlesbarer Export aus `reminders-plus-redesign.pen` (Seite 1, Route B + Edge Cases).
HANDOFF.md fasst zusammen. **Bei Abweichungen gilt diese Spec bzw. das Pen-File.**

- Eine Datei pro Screen (`b1-heute.json` … `e9-widgets.json`), `penNodeId` = Frame-ID im Pen-File.
- `components.json`: wiederverwendbare Komponenten (B Tab Bar, B Row, B Glass Button, B Logo) + Pen-Variablen.
- Knoten: `type`, `name`, Layout (`layout`, `gap`, `padding` als `[v, h]` oder `[t, r, b, l]`, `alignItems`, `justifyContent`),
  Größe (`width`/`height`, `fill_container` = flex), `fill`, `stroke`, `cornerRadius`, `effect` (Schatten + Glas-Tint),
  Typo (`fontSize`, `fontWeight`, `letterSpacing`, `lineHeight` als Faktor), `c` = Kinder.
- `ref` = Instanz einer Komponente aus `components.json`, `descendants` = Overrides (z. B. Dark-Mode-Farben in E7).
- `$accent`, `$label2`, `$sep`, `$sys-bg` = Pen-Variablen (siehe `components.json` → `variables`).
- Schrift im Pen-File ist Inter als Platzhalter für SF Pro → im Code immer Systemschrift.

Die Werte sind in `constants/theme.ts` als Tokens abgebildet (`Colors`, `GlassStyles`, `Glass`, `HistoryColors`,
`Typography`, `Radii`, `Spacing`, `Sizes`).

Neu erzeugen: im Pen-File per pen.dev-MCP `execute` den Frame mit `Get(id, {depth: 20})` lesen.
