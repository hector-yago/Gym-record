# Inventario de máquinas y plano del gimnasio (prototipo)

Prototipo HTML offline previo a integrarlo en la PWA (no forma parte de la 0.4.0; no toca esquema ni `sw.js`).

## Uso
- Abrir `prototipos/mapa-gimnasio.html` (doble clic). Un solo fichero, sin red.
- **Listado**: 110 máquinas Salter (códigos `M-xxxx` de salter.es, nombres traducidos, foto). Marcar «Está en mi gimnasio»; filtros por texto, marca, serie y músculo; «+ Añadir máquina» para otras marcas (nombre, marca, modelo, músculos, foto desde cámara/archivo).
- **Plano**: filas (1–6, por defecto 2) y columnas izquierda/derecha por separado (0–30, por defecto 17/25). Arrastrar desde «Por colocar» a una celda; entre celdas se intercambian; al panel o a la papelera para quitar. En móvil: mantener pulsado y arrastrar, o tocar la máquina y luego la celda. Tocar una máquina colocada abre su ficha (notas, foto propia, «modelo confirmado»). Si se reducen columnas, lo que queda fuera vuelve al panel (con aviso).
- **Datos**: `localStorage` (`gymmap:v1`). «Exportar»/«Importar» JSON (incluye fotos propias) para pasarlo entre PC y móvil.

## Regenerar el catálogo
`node tools/build-machines.mjs` (con red) lee salter.es (categorías strength/selectorized/plate-loaded), descarta accesorios `M-7xxx`, traduce, asigna músculos por palabras clave, embebe fotos y escribe `prototipos/maquinas-salter.json` y `prototipos/mapa-gimnasio.html` (a partir de `mapa-gimnasio.src.html`). **Editar siempre la plantilla `.src.html`.**

## Pruebas
`node tests/e2e/mapa-gimnasio.mjs [--shots=carpeta]` (Edge headless, ratón real): listado, filtros, arrastre, intercambio, devolución, toque, redimensión con recorte, persistencia y ancho móvil.

## Límites conocidos
- Los códigos de modelo no están verificados en el gimnasio real (`verified: false` hasta marcar «Modelo confirmado»). Las fotos son de Salter: uso personal, no republicar (por eso no se publican en Pages).
- Traducción y músculos por reglas; revisar los que salgan con el título en inglés.
- Sin descripción «cómo se usa» por máquina (solo músculos y notas propias).
- Pendiente fase 2: integrarlo como pestaña «Gimnasio» en la PWA (esquema 5 con migración + fixture + test, ADR 0005, fotos a `photo:<id>`) y release 0.5.0.
