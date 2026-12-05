# Arquitectura y reglas de diseño de Gym-record

Decisiones de fondo en `docs/adr/`. Datos entre versiones: `docs/datos-y-migraciones.md`.

## Modelo
- Registro **por sesión libre**: sesión → ejercicios → series `{kg, reps, rpe?, warmup?}`. Los ejercicios de **cardio** (`kind: 'cardio'`, `primary: 'cardio'`) guardan `blocks: [{min, km?, level?, incline?, bpm?, rpe?}]` y no usan `sets` (ADR 0002).
- Rutinas A/B con rotación, calentamiento, descarga y sustituciones: ADR 0003. Superseries, descanso por ejercicio, récords, calendario, informe mensual, comparación, molestias y objetivo: ADR 0004.
- Una sola sesión activa (`endedAt: null`). Las series de calentamiento no cuentan en volumen, récords ni estadísticas. El cardio no cuenta como músculo trabajado ni en volumen.

## Código
- Lógica **pura** (sin DOM ni reloj; «hoy» como clave `YYYY-MM-DD`): `dates`, `workouts`, `cardio`, `routines`, `goals`, `pains`, `records`, `report`, `stats`, `recommend`, `timer`, `catalog`, `wakelock` (este último con `navigator` inyectable). La UI (`app.js`, `ui.js`) no calcula reglas.
- Catálogo (`js/catalog.js`) en código, no en el documento; el usuario guarda solo `exerciseSettings` (apodo, salto de kg, rango de reps, notas, foto) y `customExercises`.
- Recomendaciones = **reglas locales explicables** (`js/recommend.js`, umbrales en `THRESHOLDS`), sin IA ni red. Toda regla nueva lleva `why` y un test (`tests/recommend.test.mjs`, `tests/cardio.test.mjs`).
- Cada módulo JS nuevo se añade a `SHELL` en `sw.js`. `serve.mjs` solo sirve `index.html`, `sw.js`, manifest y `css|js|icons/<fichero>` (un nivel).

## Datos
- Documento JSON único (`js/store.js`, IndexedDB `gym-record`); fotos aparte (`photo:<id>`, data URL ~800 px).
- Prohibido cambiar la forma de los datos sin migración + fixture + test.
- Export/import JSON (incluye fotos) + copias automáticas (no incluyen fotos). Sin push, sin backend, sin telemetría.

## Producto
- Tema claro/oscuro con tokens CSS; interfaz en castellano; código en inglés; músculos con nombre «popular» y el técnico entre paréntesis.
- iOS: el pitido del temporizador solo suena con la app abierta (WebAudio tras un toque); `navigator.vibrate` no existe en iOS.

## Pruebas y entorno
- `?hoy=AAAA-MM-DD` y `window.__setToday/__store` solo en `localhost`. Usar siempre `localhost`, no `127.0.0.1` (IndexedDB es por origen).
- Servidor local: `node serve.mjs [puerto] [--lan]` (8098). My Tools lo arranca con `abrir-gym-record.ps1` (`-Parar`, `-SoloComprobar`).

## Publicación
- Repo `hector-yago/Gym-record`, GitHub Pages `https://hector-yago.github.io/Gym-record/`; subir a Pages requiere autorización expresa. En el iPhone la PWA se actualiza al abrirla con conexión (service worker red-primero).
- Release: una vez al final de la cola, según `standards/entrega/versionado-release/` y la skill `release` (`version` en `package.json` + `npm run version:sync`; cerrar la instancia con `abrir-gym-record.ps1 -Parar`).

## Pendiente conocido
- Prueba manual en iPhone real (instalación, persistencia, cámara, pitido): `docs/pruebas.md`.
- Sincronización PC↔iPhone y notificaciones push: fuera de v1 (ADR 0001).
