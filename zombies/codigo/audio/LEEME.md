# Sonido

`banco.py` recorta, mezcla por capas e iguala las grabaciones y crea `assets/sonidos.bin` (Ogg Opus). `src/audio.js` lo reproduce; si el navegador no lee Opus, `src/sintetico.js` calcula los sonidos.

    python3 -I banco.py ARMAS EFECTOS TERROR ../../assets/sonidos.bin

Todo es de dominio público (CC0), según la licencia de cada paquete:

| Carpeta | Repositorio | Contenido |
|---|---|---|
| ARMAS | github.com/buddingmonkey/FreeFirearmsSFXLibrary | The Free Firearm Sound Library, de Ben Jaszczak y equipo |
| EFECTOS (`sounds/`) | github.com/Robj1925/free-sfx-library | rubberduck, Kenney, Warfork, garsipal, Karoryfer, Wyzowl, lavender.pet |
| TERROR (`assets/audio/cc0_horror_library/`) | github.com/1993velezpadilla-source/config-old-3 | Zombies Sound Pack (artisticdude), Zombie moans (Darsycho), Horror Hit Soundpack 1 (psychhead_) |

Páginas originales: opengameart.org/content/zombies-sound-pack, /zombie-moans, /horror-hit-soundpack-1, /the-free-firearm-sound-library

## Banda sonora

`musica.py` compone y toca la música original con la orquesta CC0 github.com/sgossner/VSCO-2-CE y crea `assets/musica/*.ogg`:

    python3 -I musica.py VSCO EFECTOS ../../assets/musica [carpeta para WAV]

Todas las piezas usan el mismo tema (`TEMA` y `PUENTE`, notas MIDI) sobre la cadencia andaluza. `calles` y `avenidas` salen en tres capas iguales de largo.

## Disparos

Salen de las tomas estéreo «behind shooter» de la biblioteca (detrás del tirador) mezcladas con el micrófono cercano de la misma ráfaga: Walther PPQ, Carl Gustav M45, AK-47, Benelli Nova y Charles Daly. No llevan golpes sintéticos ni distorsión. El eco del talud, que llega unos 140 ms tarde, se pega al estallido para que no parezca un segundo tiro.
En el juego van por su propio grupo, fuera del limitador común. Los nombres de los sonidos no pueden acabar en cifra (`mp5`, `m79`): se confunden con el número de variante y no suenan.
Comprobar con `pruebas/vibra.mjs` (gatillo en gafas simuladas: sonido, pulsos y retroceso) y `pruebas/tiros.py` (nivel frente al resto).
