# Gym-record
- perfil: web-spa · estándares: v0.2.0 (excepción: sin build ni dependencias, JS plano; origen: tarea 122 del hub, 2026-11-28)
- PWA personal para iPhone: registro de entrenamientos de gimnasio, estadísticas y recomendaciones. Proyecto **nuevo**, contexto **personal**. Base: `task-reminder`. Se instala desde GitHub Pages y se lanza en el PC desde My Tools.

## Excepciones y comandos propios
- JS plano modular (ES modules), **sin build ni dependencias**. Node 22 solo para tests, servidor local y e2e.
- `npm test` · `node tests/e2e/e2e.mjs [--shots=carpeta]` · `npm run icons` · `npm run version:sync`.
- Servidor local: `node serve.mjs [puerto] [--lan]` (8098); My Tools: `abrir-gym-record.ps1`.
- Usar siempre `localhost`, no `127.0.0.1` (IndexedDB es por origen); `?hoy=AAAA-MM-DD` solo en `localhost`.
- Cada módulo JS nuevo se añade a `SHELL` en `sw.js`.
- Lógica pura fuera de la UI; recomendaciones = reglas locales con `why` y test; sin IA, red, push ni telemetría.
- Prohibido cambiar la forma de los datos sin migración + fixture + test (`docs/datos-y-migraciones.md`).
- Subir a GitHub Pages (`git push` a `main`) requiere autorización expresa.

## Más información
- Arquitectura, modelo, datos y publicación: `docs/arquitectura.md` · decisiones: `docs/adr/` · pruebas manuales: `docs/pruebas.md`.
