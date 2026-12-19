<div align="center">

<img src="assets/logo.webp" alt="" width="110">

# Avalon

*Leales y traidores alrededor de la mesa redonda*

Un juego de deducción social para jugar con amigos en la misma mesa, cada quien desde su celular.<br>
No hay que instalar nada ni crear cuentas: uno crea la sala, los demás escanean el QR y a jugar.

<a href="https://mxjoss.github.io/Avalon/"><img src="https://img.shields.io/badge/Jugar_ahora-C9A24A?style=for-the-badge" alt="Jugar ahora"></a>
<a href="https://github.com/mxJosS/Avalon"><img src="https://img.shields.io/badge/HTML%2C_CSS_y_JavaScript-26315A?style=for-the-badge" alt="HTML, CSS y JavaScript"></a>
<a href="https://peerjs.com"><img src="https://img.shields.io/badge/PeerJS-26315A?style=for-the-badge" alt="PeerJS"></a>

<img src="docs/icons/users.svg" width="15" alt=""> 5 a 10 jugadores &nbsp;&nbsp;
<img src="docs/icons/mobile-screen.svg" width="11" alt=""> Pensado para celular &nbsp;&nbsp;
<img src="docs/icons/server.svg" width="14" alt=""> Sin backend propio

<br>

<img src="docs/screenshots/portada.webp" alt="Pantallas del juego: la sala, la carta de Merlín, el resultado del asesinato, una misión fallida y los malvados revelados" width="100%">

</div>

<br>

## <img src="docs/icons/scroll.svg" width="26" alt=""> Cómo se juega

Los leales a Arturo quieren completar 3 misiones. Entre ellos se esconden los siervos de Mordred, que intentan sabotearlas sin que los descubran.

1. **Abre una sala.** Una persona toca *Crear sala* y comparte el código de 4 letras o el QR. Los demás entran desde su celular.
2. **Mira tu rol en secreto.** Cada quien abre su carta cuando nadie esté viendo su pantalla. Algunos roles saben quién es malvado.
3. **El líder arma un equipo.** El líder toca en la mesa a los jugadores que irán a la misión. El liderazgo rota en cada turno.
4. **Todos votan.** Se decide en cuanto la mayoría vota igual. Si se rechazan 5 equipos seguidos, ganan los malvados.
5. **La misión, en secreto.** El equipo juega *Éxito* o *Fracaso*. Las cartas se revelan revueltas, así nadie sabe quién saboteó.
6. **La última oportunidad.** Si los leales ganan 3 misiones, los malvados se revelan y el Asesino elige a quién matar. Si encuentra a Merlín, ganan los malos.

> [!NOTE]
> Con 7 o más jugadores, la cuarta misión necesita 2 cartas de fracaso para fallar.

<br>

## <img src="docs/icons/masks-theater.svg" width="26" alt=""> Personajes

El anfitrión elige qué personajes entran en cada partida. Los lugares que sobran se llenan con leales y esbirros.

**Dama del Lago (opcional):** después de las misiones 2, 3 y 4, quien la tiene examina en secreto a otro jugador y ve si es leal o malvado. Luego la Dama pasa a esa persona, y no se puede examinar a quien ya la tuvo. Se recomienda con 7 o más jugadores.

<table>
  <tr>
    <th width="50%"><img src="docs/icons/shield-halved.svg" width="16" alt=""> Leales a Arturo</th>
    <th width="50%"><img src="docs/icons/skull.svg" width="15" alt=""> Siervos de Mordred</th>
  </tr>
  <tr>
    <td valign="top">
      <img src="assets/roles/thumbs/merlin.webp" width="48" align="left" alt="">
      <b>Merlín</b> (siempre)<br>Conoce a los malvados, excepto a Mordred. Si el Asesino lo descubre, pierden los buenos.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/percival.webp" width="48" align="left" alt="">
      <b>Percival</b><br>Ve a Merlín y a Morgana, pero no sabe quién es quién.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/servant.webp" width="48" align="left" alt="">
      <b>Leal servidor</b><br>No sabe nada. Tiene que descubrir a los malvados en la discusión.
      <br clear="left">
    </td>
    <td valign="top">
      <img src="assets/roles/thumbs/assassin.webp" width="48" align="left" alt="">
      <b>Asesino</b> (siempre)<br>Si los leales ganan, tiene una oportunidad de matar a Merlín.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/morgana.webp" width="48" align="left" alt="">
      <b>Morgana</b><br>Percival la ve como si fuera Merlín.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/mordred.webp" width="48" align="left" alt="">
      <b>Mordred</b><br>Merlín no sabe que es malvado.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/oberon.webp" width="48" align="left" alt="">
      <b>Oberón</b><br>Es malvado, pero no conoce a los otros y ellos no lo conocen.
      <br clear="left"><br>
      <img src="assets/roles/thumbs/minion.webp" width="48" align="left" alt="">
      <b>Esbirro</b><br>Conoce a sus compañeros y sabotea las misiones.
      <br clear="left">
    </td>
  </tr>
</table>

<br>

## <img src="docs/icons/wand-magic-sparkles.svg" width="26" alt=""> Qué incluye

- <img src="docs/icons/circle-nodes.svg" width="18" alt=""> **La mesa redonda**<br>Los jugadores se sientan alrededor de la mesa, en el orden del liderazgo. Las misiones se marcan con sellos.

- <img src="docs/icons/qrcode.svg" width="16" alt=""> **Invitar con QR**<br>Escanean el código y entran a la sala con el código ya escrito. También se puede copiar o compartir el link.

- <img src="docs/icons/film.svg" width="17" alt=""> **Momentos animados**<br>Cartas que se voltean al final de cada misión, los malvados revelándose y la daga del Asesino.

- <img src="docs/icons/comments.svg" width="19" alt=""> **Chat con stickers**<br>Chat de la mesa con 9 stickers de Avalon. Desliza un mensaje a la izquierda para responderlo.

- <img src="docs/icons/rotate.svg" width="17" alt=""> **Reconexión automática**<br>Si alguien cambia de app o recarga, regresa solo a su asiento con su mismo rol.

- <img src="docs/icons/sliders.svg" width="17" alt=""> **Personajes a elegir**<br>Activa o quita a Percival, Morgana, Mordred y Oberón. El juego avisa si no caben con los jugadores que hay.

- <img src="docs/icons/user-shield.svg" width="19" alt=""> **Controles del anfitrión**<br>Terminar la partida, pasar el turno de un líder desconectado o cerrar una votación que espera a alguien.

- <img src="docs/icons/lock.svg" width="15" alt=""> **Sin trampas fáciles**<br>Cada celular recibe solo lo que su rol puede ver. Los roles de los demás no viajan a tu pantalla.

- <img src="docs/icons/hourglass-half.svg" width="11" alt=""> **Historial de misiones**<br>Toca un sello de la mesa para ver quién propuso cada equipo, quién votó a favor y quién fue a la misión.

- <img src="docs/icons/scroll.svg" width="17" alt=""> **Reglas dentro del juego**<br>Un botón en el inicio y en la sala explica cómo se juega, los personajes y la Dama del Lago.

- <img src="docs/icons/play.svg" width="12" alt=""> **Sonidos**<br>Cartas, sellos, la daga del Asesino y la victoria suenan en el momento. Se generan en el navegador y se pueden silenciar.

<br>

## <img src="docs/icons/images.svg" width="26" alt=""> Capturas

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/inicio.webp" width="190" alt="Pantalla de inicio"><br><sub>Inicio</sub></td>
    <td align="center"><img src="docs/screenshots/lobby.webp" width="190" alt="La sala con la mesa redonda"><br><sub>La sala</sub></td>
    <td align="center"><img src="docs/screenshots/invitar-qr.webp" width="190" alt="Invitar con QR"><br><sub>Invitar con QR</sub></td>
    <td align="center"><img src="docs/screenshots/carta-de-rol.webp" width="190" alt="Carta de rol de Merlín"><br><sub>Tu carta de rol</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/lider-elige.webp" width="190" alt="El líder elige el equipo en la mesa"><br><sub>El líder elige</sub></td>
    <td align="center"><img src="docs/screenshots/votacion.webp" width="190" alt="Votos sobre los asientos"><br><sub>Votación</sub></td>
    <td align="center"><img src="docs/screenshots/mision.webp" width="190" alt="Cartas de la misión reveladas"><br><sub>Resultado de la misión</sub></td>
    <td align="center"><img src="docs/screenshots/chat.webp" width="190" alt="Chat con stickers"><br><sub>Chat y stickers</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/malos-revelados.webp" width="190" alt="Los siervos de Mordred se revelan"><br><sub>Los malvados se revelan</sub></td>
    <td align="center"><img src="docs/screenshots/asesino.webp" width="190" alt="El Asesino elige a Merlín"><br><sub>El Asesino elige</sub></td>
    <td align="center"><img src="docs/screenshots/asesinato.webp" width="190" alt="Resultado del asesinato"><br><sub>El asesinato</sub></td>
    <td align="center"><img src="docs/screenshots/final.webp" width="190" alt="Final con los roles revelados"><br><sub>Final de la partida</sub></td>
  </tr>
</table>

<br>

## <img src="docs/icons/terminal.svg" width="26" alt=""> Correrlo en tu compu

No hay dependencias que instalar. Solo necesitas servir la carpeta:

```bash
git clone https://github.com/mxJosS/Avalon.git
cd Avalon
npx serve .
```

También funciona con la extensión **Live Server** de VS Code.

**Para probar solo:** abre el juego en 5 pestañas, porque cada pestaña cuenta como un jugador distinto. En una crea la sala y en las otras únete con el código.

**Para jugar con celulares:** usa el link de GitHub Pages, porque `localhost` no abre en otros dispositivos. Para publicarlo, ve a *Settings*, luego *Pages*, y elige la rama `main`. El QR de la sala apunta solo a esa dirección.

<br>

## <img src="docs/icons/diagram-project.svg" width="26" alt=""> Cómo funciona

No hay servidor propio. Los navegadores se conectan directo entre sí con WebRTC, y el celular de quien crea la sala hace de anfitrión.

```
 Jugador  ──acción──▶  Anfitrión  ──vista──▶  Cada jugador
 (votar, proponer,     (valida y guarda       (recibe solo lo que
  jugar carta)          el estado completo)     su rol puede ver)
```

- <img src="docs/icons/plug.svg" width="12" alt=""> **PeerJS** usa su servidor gratuito solo para que los celulares se encuentren. Después, los datos viajan directo entre navegadores.
- <img src="docs/icons/heart-pulse.svg" width="15" alt=""> **Señales cada 4 segundos** detectan cuando alguien se desconecta. Al volver, una ficha secreta guardada en su navegador le devuelve su asiento.
- <img src="docs/icons/floppy-disk.svg" width="13" alt=""> **El anfitrión guarda la partida** en su navegador. Si recarga, recupera la misma sala con el mismo código. El chat no se guarda.

<br>

## <img src="docs/icons/folder-tree.svg" width="26" alt=""> Estructura del proyecto

```
Avalon/
├── index.html            página única del juego
├── css/
│   └── styles.css        estilos y animaciones
├── js/
│   ├── config.js         reglas, misiones y personajes
│   ├── game.js           lógica del juego (solo la usa el anfitrión)
│   ├── network.js        conexión con PeerJS y servidores TURN
│   ├── icons.js          íconos del juego (Font Awesome)
│   ├── sound.js          sonidos generados con Web Audio
│   ├── modal.js          ventanas del juego
│   ├── ui.js             pantallas, mesa y revelaciones
│   ├── chat.js           chat, respuestas y stickers
│   └── main.js           une todo y maneja la reconexión
├── assets/
│   ├── roles/            retratos y miniaturas de los personajes
│   ├── stickers/         stickers del chat (y versiones mini)
│   └── ...               fondos, mesa, logo, sellos y reverso de carta
├── docs/                 capturas e íconos de este README
└── resources/            prompts usados para generar las imágenes
```

<br>

## <img src="docs/icons/code.svg" width="26" alt=""> Tecnología

- **HTML, CSS y JavaScript**, sin frameworks ni paso de compilación.
- **[PeerJS](https://peerjs.com)** para las conexiones WebRTC entre navegadores.
- **[qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator)** para el QR de la sala.
- **Google Fonts:** IM Fell English para los títulos y Alegreya Sans para el texto.

<br>

## <img src="docs/icons/triangle-exclamation.svg" width="26" alt=""> Limitaciones conocidas

- <img src="docs/icons/building-shield.svg" width="16" alt=""> Algunas redes de oficina bloquean las conexiones directas entre navegadores. Para esos casos, `js/config.js` tiene un espacio (`TURN_PROPIO`) para poner las credenciales gratuitas de un servidor TURN por el puerto 443, como Open Relay de Metered. Sin eso, prueben con datos móviles o el hotspot de un celular.
- <img src="docs/icons/crown.svg" width="16" alt=""> Si el anfitrión cierra la pestaña, la partida se pausa para todos hasta que regrese. Conviene que sea quien tenga la pantalla más estable.
- <img src="docs/icons/hourglass-half.svg" width="11" alt=""> Si alguien del equipo se desconecta antes de jugar su carta, la misión espera a que vuelva: nadie puede jugarla por él.

<br>

## <img src="docs/icons/feather-pointed.svg" width="26" alt=""> Créditos

- <img src="docs/icons/chess-knight.svg" width="13" alt=""> Proyecto de fans, sin fines de lucro, inspirado en *The Resistance: Avalon* de Don Eskridge. No está afiliado a sus creadores ni a su editorial.
- <img src="docs/icons/palette.svg" width="15" alt=""> Ilustraciones de personajes, fondos y stickers generadas con IA a partir de los prompts en `resources/`.
- <img src="docs/icons/circle-info.svg" width="15" alt=""> Íconos de [Font Awesome Free](https://fontawesome.com) ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)).
- <img src="docs/icons/user.svg" width="13" alt=""> Hecho por [mxJosS](https://github.com/mxJosS) para jugar con amigos.
