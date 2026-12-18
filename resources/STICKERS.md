# Stickers de Avalon (prompts para Codex)

El chat ya los usa. Mientras no exista la imagen, se ve el retrato del
personaje con su texto. Cuando pongas la imagen en `assets/stickers/` con el
nombre exacto, aparece sola.

**Lo importante: el personaje tiene que ACTUAR la emoción** (reírse, llorar,
levantar la mano...). Codex dibuja solo al personaje, **sin texto y sin emojis**.
El texto de la tabla se lo pongo yo después con la letra del juego, para que
los acentos salgan bien.

| Archivo | Sticker | Texto que se le pone |
|---|---|---|
| `assets/stickers/risa.png` | Merlín muerto de risa | ¡Jajaja! |
| `assets/stickers/derrota.png` | Caballero derrotado llorando | Perdimos… |
| `assets/stickers/eligeme.png` | Leal levantando la mano | ¡Elígeme a mí! |
| `assets/stickers/sospecha.png` | Percival desconfiando | Mmm… sospechoso |
| `assets/stickers/yo-no-fui.png` | Morgana haciéndose la inocente | Yo no fui |
| `assets/stickers/confia.png` | Esbirro con dedos cruzados | Confía en mí |
| `assets/stickers/shh.png` | Merlín pidiendo silencio | Yo sé algo… |
| `assets/stickers/traicion.png` | Mordred acusando con espada | ¡Traición! |
| `assets/stickers/victoria.png` | Caballeros celebrando | ¡Victoria! |

Todos: **1024×1024, PNG con fondo transparente**.

---

## Prompt para pegarle a Codex

> Genera los 9 stickers de `resources/STICKERS.md`. Para cada uno usa el
> **Estilo de sticker** más su prompt, 1024×1024, PNG con fondo transparente,
> y guárdalo en `assets/stickers/` con el nombre exacto de la tabla.
> Usa `assets/roles/merlin.png` como referencia del estilo de los personajes.
> No modifiques ningún archivo de código.

---

## Estilo de sticker (va en todos)

```
Chat sticker for a medieval King Arthur social-deduction game. Transparent background.
A single character (or two when the prompt says so), chibi / big-head cartoon proportions.
The emotion is the whole point: a very expressive, exaggerated face and full-body pose that
shows the feeling instantly, like a reaction sticker. Bold clean outlines, flat gouache colors
with light texture, same character designs as the game's portraits (same hair, beard, clothes).
Thick white sticker border (die-cut outline) around the whole figure.
Leave empty space at the bottom of the image for a caption banner that will be added later.
Palette: lapis blue #1B2440, parchment #E9DFC7, antique gold #C9A24A, royal azure #4F7CB8
for loyal characters, wine red #9B3030 for traitors. Readable at 80 pixels.
No text, no letters, no emojis, no speech bubbles, no background scene, no watermark.
```

---

### risa.png
```
Merlin the old wizard with long silver beard and azure starry robe, laughing so hard he is
bent over holding his belly, eyes squeezed shut, tears of laughter, his pointy hat falling off.
```

### derrota.png
```
A loyal knight in silver armor with an azure surcoat sitting slumped on the ground, crying big
cartoon tears, holding a sword broken in half, a small dark rain cloud over his head.
```

### eligeme.png
```
An eager young loyal servant in an azure tabard jumping on tiptoes with one arm raised as high
as possible, huge hopeful sparkling eyes, big smile, "pick me" energy, little motion lines.
```

### sospecha.png
```
Sir Percival, young knight with light beard and azure surcoat, one eyebrow raised high,
squinting suspiciously sideways, hand on chin, leaning forward like a detective.
```

### yo-no-fui.png
```
Morgana the enchantress with long dark hair and wine-red gown, hands clasped innocently,
looking up and whistling, a fake golden halo over her head, while a small smoking magic wand
is hidden behind her back.
```

### confia.png
```
A sly minion of Mordred in dark armor with a wine-red tabard, wide fake friendly grin, one hand
on his heart, the other hand behind his back with fingers crossed (the crossed fingers clearly
visible to the viewer).
```

### shh.png
```
Merlin the old wizard winking with one eye, index finger pressed to his lips in a "shh"
gesture, a tiny glowing star of magic floating above his finger, mischievous knowing smile.
```

### traicion.png
```
Sir Mordred, proud knight in black armor with wine-red details, dramatically pointing a sword
straight at the viewer, furious shocked face, cape flying, small lightning sparks around him.
```

### victoria.png
```
Two cheerful knights in silver armor with azure surcoats jumping in the air and clashing their
swords together in celebration, big open-mouthed smiles, confetti made of small golden stars.
```

---

Cuando los tengas, avísame: les pongo el texto con la letra del juego y los
convierto a WebP para que pesen poco (igual que los retratos).
