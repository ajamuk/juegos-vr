# Calles calculadas en Blender
Fachadas modeladas con `bpy` (pip install bpy) a partir del plano de la calle, fotografiadas de frente con su luz ya calculada.
1. `dec.mjs`: saca texturas y cielos CC0 de Poly Haven de los paquetes npm `fitout-assets` y `@pmndrs/assets`.
2. `detalle.py`: detalle repetible de adoquín y losa. `cielo.py`: cielo.
3. `todo.py`: monta la calle (`calle.py`, `estilos.py`, `kit.py`) y calcula cada fachada y el suelo (unos 50 min con 4 núcleos).
4. `empaqueta.py`: junta las fachadas en láminas de 2048 px y escribe `malla.bin`/`malla.json`. `EX` es la exposición y `GL` el refuerzo de farolas.
5. `enc.mjs`: comprime las láminas a KTX2 (npm `ktx2-encoder`).
Las rutas (`/root/bk`, `/root/z2`) son las del equipo donde se hizo. En el juego lo lee `src/horneada.js`; una calle lo usa si su entrada de `BIOMES` tiene `horno`.
