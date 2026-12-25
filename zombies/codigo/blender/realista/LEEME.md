# Modelos realistas (armas, brazos, camioneta, mobiliario y árbol)

Orden: `trae.py` (baja modelos de Poly Haven del espejo de GitHub `zuujis-cc0`), `equipo.py` (armas), `brazo.py R` (brazo), `camion.py 2048` (camioneta, unos 20 min), `atlas.py calle` y `atlas.py carga` (mobiliario), `arbol.py` (copa hecha con fotos de sus ramas, unos 13 min), `poda.py destino` (quita las caras que no se ven desde la caja) y `enctex.mjs salida *.png` (texturas KTX2). Todo acaba en `assets/equipo/`.

- Las rutas a los originales están escritas al principio de cada archivo. Brazos, escopeta, AKM y machete salen de `vvanghelue/mini-cry` (public/models/fp); Glock, MP5 y M79, de una versión antigua de `zees-games/zz-modern-weapons` (commit d22cda4).
- Si se cambia la forma de un arma hay que repetir `src/dev_agarre.js`, que calcula los dedos y escribe `src/agarres.js`.
- `arbol.py` deja el tronco con 1.500 triángulos; en el juego va con la mitad y todo el árbol a escala 1,32.
- El mobiliario tiene una versión ligera (nombre terminado en L) para lo que está lejos.
- Licencias: `assets/equipo/LICENCIAS.txt`.
