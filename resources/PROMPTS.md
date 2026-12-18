# Imágenes del juego (prompts para Codex)

La interfaz ya busca estos archivos. Si alguno no existe todavía, el juego se ve
igual con su diseño de respaldo, así que puedes generarlos poco a poco.

| Archivo | Tamaño | Dónde se ve |
|---|---|---|
| `assets/bg-menu.png` | 1024×1536 | Fondo de la pantalla de inicio |
| `assets/bg-game.png` | 1024×1536 | Fondo durante la partida (se ve muy oscuro) |
| `assets/table.png` | 1024×1024 | Textura de la mesa redonda (se recorta en círculo) |
| `assets/logo.png` | 1024×1024, fondo transparente | Emblema arriba del título |
| `assets/card-back.png` | 1024×1536 | Reverso de la carta de rol ("Ver mi rol") |
| `assets/roles/merlin.png` | 1024×1536 | Carta de rol, lobby, final |
| `assets/roles/percival.png` | 1024×1536 | |
| `assets/roles/servant.png` | 1024×1536 | |
| `assets/roles/assassin.png` | 1024×1536 | |
| `assets/roles/morgana.png` | 1024×1536 | |
| `assets/roles/mordred.png` | 1024×1536 | |
| `assets/roles/oberon.png` | 1024×1536 | |
| `assets/roles/minion.png` | 1024×1536 | |
| `assets/seal-success.png` | 1024×1024, fondo transparente | Misión ganada (sobre la mesa) |
| `assets/seal-fail.png` | 1024×1024, fondo transparente | Misión perdida (sobre la mesa) |

Los nombres van en minúsculas y en inglés, igual que los ids de `config.js`
(`MERLIN` → `merlin.png`).

---

## Prompt para pegarle a Codex

> Genera las imágenes de `assets/PROMPTS.md`. Para cada una usa el **Estilo base**
> más su prompt, con el tamaño de la tabla, y guárdala con el nombre exacto de la
> tabla dentro de `assets/`. Las que dicen "fondo transparente" deben ser PNG con
> transparencia. No modifiques ningún archivo de código.

---

## Estilo base (va en todas)

```
Style: original illustration for a medieval social-deduction card game set at King Arthur's court.
Painted gouache look with visible brush texture and subtle gold-leaf accents, inspired by
illuminated manuscripts but drawn in a modern, clean, slightly stylized way. Limited palette:
deep lapis-lazuli blue (#1B2440), parchment cream (#E9DFC7), antique gold (#C9A24A),
royal azure (#4F7CB8) for loyal characters, deep wine red (#9B3030) for traitors, warm candlelight.
Moody night lighting. No text, no letters, no numbers, no logos, no watermark, no frame or border.
Original design, not based on any existing board game artwork.
```

---

## Fondos

### bg-menu.png (1024×1536)
```
Vertical composition. A great round wooden table seen from a low angle inside a stone castle hall
at night, empty chairs around it, candles and torchlight, tall gothic windows with moonlight,
hanging banners in azure and wine red. The top half holds the detail; the bottom 40% fades into
deep lapis-blue darkness so text can sit on top of it. Calm, mysterious, inviting.
```

### bg-game.png (1024×1536)
```
Vertical, very low-detail background texture: dark lapis-blue stone wall with faint gold
filigree patterns and soft candlelight glow at the top. Almost abstract, low contrast, no objects,
no people. It will be shown at 10% brightness behind the game interface.
```

### table.png (1024×1024)
```
Perfectly top-down view of the center of an ancient round oak table, square image filled edge to
edge with wood. Concentric growth rings, worn planks, a faint carved gold compass-rose inlay
in the center. Dark warm browns. The very center should be calm and slightly darker so text and
tokens can sit on top. No objects on the table.
```

---

## Logo y reverso de carta

### logo.png (1024×1024, fondo transparente)
```
Transparent background. A heraldic emblem centered in the image: a sword standing upright
through a golden crown, inside a round shield split in two halves, azure on the left and wine
red on the right, outlined in antique gold. Bold, simple shapes that still read at 120 pixels.
Gouache texture, no text.
```

### card-back.png (1024×1536)
```
The back of a playing card, vertical, filled edge to edge. Deep wine-red background with a
symmetrical antique-gold filigree pattern, a small round-table emblem with a sword in the
exact center, ornate gold corners. Perfectly symmetrical, flat front view, no perspective,
no shadow, no text.
```

---

## Personajes (1024×1536, retrato vertical)

Todos: plano de busto y hombros, de frente o tres cuartos, la cara en el tercio superior de la
imagen (la carta recorta la parte de arriba), fondo liso de color con viñeta suave.

### roles/merlin.png
```
Portrait of Merlin, an old wise wizard with a long silver beard and kind but piercing eyes,
deep azure hooded robe with gold embroidery of stars, holding a gnarled staff with a small
glowing light. Knowing half-smile, as if he hides a secret. Background: soft azure glow.
```

### roles/percival.png
```
Portrait of Sir Percival, a young earnest knight with short hair and a light beard, polished
silver armor with an azure surcoat and a small gold grail emblem on the chest. Searching,
uncertain gaze looking slightly to the side, as if trying to tell friend from foe.
Background: soft azure glow.
```

### roles/servant.png
```
Portrait of a loyal servant of King Arthur, a humble man-at-arms in simple chainmail and an
azure tabard, holding a spear upright, honest and determined face. Background: soft azure glow.
```

### roles/assassin.png
```
Portrait of a medieval assassin, face half hidden by a dark hood and shadow, only sharp eyes and
the jaw visible, a thin dagger raised near the face catching a red glint of light, dark leather
with wine-red details. Menacing and patient. Background: deep wine-red darkness.
```

### roles/morgana.png
```
Portrait of Morgana, an enchantress with long dark hair and a silver circlet, elegant
wine-red and black gown, faint violet-red magic swirling around one hand. Her smile imitates
a wise, trustworthy sage, but her eyes are cold. Background: deep wine-red darkness.
```

### roles/mordred.png
```
Portrait of Sir Mordred, a proud young knight in black armor with wine-red accents and a dark
crown-shaped helmet held under one arm, sharp features, cold confident stare, half of his face
in shadow so he looks hidden. Background: deep wine-red darkness.
```

### roles/oberon.png
```
Portrait of Oberon, a mysterious fey lord with pale skin, pointed ears and a crown of thorns
and dark leaves, eyes glowing faintly, wild and alone, wine-red and deep green cloak. Looks
apart from everyone else. Background: deep wine-red darkness with drifting leaves.
```

### roles/minion.png
```
Portrait of a minion of Mordred, a rough soldier in dented dark armor with a wine-red tabard,
scarred face, sly grin, hand resting on a sword hilt. Background: deep wine-red darkness.
```

---

## Sellos de misión (1024×1024, fondo transparente)

### seal-success.png
```
Transparent background. A round wax seal seen from the front, royal azure wax with a gold
grail symbol pressed in the center, irregular melted wax edge. Bold and simple so it reads at
32 pixels. No text.
```

### seal-fail.png
```
Transparent background. A round wax seal seen from the front, deep wine-red wax with a broken
sword symbol pressed in the center, irregular melted wax edge, a small crack across the seal.
Bold and simple so it reads at 32 pixels. No text.
```

---

## Consejos

- Genera primero Merlín y úsalo como referencia del estilo para los demás personajes
  ("same style as assets/roles/merlin.png").
- Si un PNG pesa mucho (más de 500 KB), pídele a Codex que lo comprima o lo pase a 768 px
  de ancho. El juego se abre desde celulares y conviene que cargue rápido.
- Si cambias un nombre de archivo, cámbialo también en `css/styles.css` (fondos y mesa)
  o en `js/ui.js` (logo, carta, sellos y personajes).
