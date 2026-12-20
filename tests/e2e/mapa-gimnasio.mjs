// Prueba e2e del prototipo prototipos/mapa-gimnasio.html (Edge/Chrome headless por CDP, ratón real).
// Uso: node tests/e2e/mapa-gimnasio.mjs [--shots=carpeta]
import { spawn } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';

const browser = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(existsSync);
if (!browser) throw new Error('No hay Edge ni Chrome instalados.');
const shots = process.argv.find((a) => a.startsWith('--shots='))?.slice(8);
if (shots) mkdirSync(shots, { recursive: true });
const CDP = 9335;
const profile = mkdtempSync(join(tmpdir(), 'gm-e2e-'));
const proc = spawn(browser, [`--remote-debugging-port=${CDP}`, `--user-data-dir=${profile}`, '--headless=new', '--no-first-run', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
process.on('exit', () => { proc.kill(); try { rmSync(profile, { recursive: true, force: true }); } catch { /* en uso */ } });

let wsUrl;
for (let i = 0; i < 60 && !wsUrl; i++) {
  try { wsUrl = (await (await fetch(`http://127.0.0.1:${CDP}/json`)).json()).find((t) => t.type === 'page')?.webSocketDebuggerUrl; } catch { await sleep(250); }
}
const ws = new WebSocket(wsUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0; const pending = new Map();
ws.onmessage = (m) => { const msg = JSON.parse(m.data); pending.get(msg.id)?.(msg); pending.delete(msg.id); };
const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, (m) => (m.error ? rej(new Error(`${method}: ${m.error.message}`)) : res(m.result))); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; };
const shot = async (n) => { if (shots) writeFileSync(join(shots, `${n}.png`), Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
const center = (sel) => ev(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; })()`);
const mouse = (type, x, y) => send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
async function dragTo(fromSel, toSel) {
  await ev(`document.querySelector(${JSON.stringify(fromSel)}).scrollIntoView({ block: 'nearest', inline: 'center' })`);
  await ev(`document.querySelector(${JSON.stringify(toSel)}).scrollIntoView({ block: 'nearest', inline: 'nearest' })`);
  const a = await center(fromSel), b = await center(toSel);
  await mouse('mouseMoved', a.x, a.y); await mouse('mousePressed', a.x, a.y);
  for (let i = 1; i <= 6; i++) await mouse('mouseMoved', a.x + ((b.x - a.x) * i) / 6, a.y + ((b.y - a.y) * i) / 6);
  await mouse('mouseReleased', b.x, b.y); await sleep(120);
}
const cells = () => ev('JSON.stringify(window.__gym.S.layout.cells)').then(JSON.parse);

try {
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: pathToFileURL(resolve('prototipos/mapa-gimnasio.html')).href }); await sleep(1500);
  await ev('window.confirm = () => true; localStorage.clear(); location.reload()'); await sleep(1200);
  await ev('window.confirm = () => true');

  // Listado
  const total = await ev('document.querySelectorAll(".card").length');
  assert.ok(total >= 100, `catálogo cargado (${total})`);
  assert.equal(await ev('[...document.querySelectorAll(".card img")].filter(i => !i.src.startsWith("data:image/jpeg")).length'), 0, 'todas con foto');
  await ev('document.querySelector("[data-a=own][data-id=salter-m-2043]").click()');
  await ev('document.querySelector("[data-a=own][data-id=salter-m-2082]").click()');
  await ev('document.querySelector("[data-a=own][data-id=salter-m-2020]").click()');
  assert.equal(await ev('Object.keys(window.__gym.S.owned).length'), 3);
  await shot('1-listado');

  // Filtros
  await ev('(() => { const q = document.getElementById("q"); q.value = "press"; q.dispatchEvent(new Event("input", { bubbles: true })); })()');
  assert.ok((await ev('document.querySelectorAll(".card").length')) < total, 'buscador filtra');
  await ev('(() => { const q = document.getElementById("q"); q.value = ""; q.dispatchEvent(new Event("input", { bubbles: true })); const f = document.getElementById("fOwn"); f.checked = true; f.dispatchEvent(new Event("change", { bubbles: true })); })()');
  assert.equal(await ev('document.querySelectorAll(".card").length'), 3, 'solo las marcadas');

  // Plano
  await ev('document.querySelector("[data-a=tab][data-v=plan]").click()');
  assert.equal(await ev('document.querySelectorAll("[data-cell^=\\"L:\\"]").length'), 34, '2×17 izquierda');
  assert.equal(await ev('document.querySelectorAll("[data-cell^=\\"R:\\"]").length'), 50, '2×25 derecha');
  assert.equal(await ev('document.querySelectorAll(".pal-list .pm").length'), 3);
  await dragTo('.pal-list [data-drag=salter-m-2043]', '[data-cell="L:0:3"]');
  assert.equal((await cells())['L:0:3'], 'salter-m-2043', 'colocada por arrastre');
  await dragTo('.pal-list [data-drag=salter-m-2082]', '[data-cell="R:1:24"]');
  assert.equal((await cells())['R:1:24'], 'salter-m-2082');
  await dragTo('.pal-list [data-drag=salter-m-2020]', '[data-cell="L:0:4"]');
  await shot('2-plano');
  // intercambio entre celdas
  await dragTo('[data-cell="L:0:3"] .pm', '[data-cell="L:0:4"]');
  let c = await cells();
  assert.equal(c['L:0:3'], 'salter-m-2020'); assert.equal(c['L:0:4'], 'salter-m-2043', 'intercambio');
  // devolver al panel
  await dragTo('[data-cell="R:1:24"] .pm', '[data-pal]');
  assert.equal((await cells())['R:1:24'], undefined);
  assert.equal(await ev('document.querySelectorAll(".pal-list .pm").length'), 1, 'vuelve al panel');
  // toque: seleccionar y colocar
  await ev('document.querySelector(".pal-list .pm").click()');
  await ev('document.querySelector("[data-cell=\\"L:1:0\\"]").click()');
  assert.equal((await cells())['L:1:0'], 'salter-m-2082', 'colocar por toque');

  // Redimensionar: 30 columnas a la derecha y recorte de la izquierda a 3 (quedan fuera 1 máquina en L:0:3 y L:0:4)
  await ev('(() => { const i = document.getElementById("cr"); i.value = 30; i.dispatchEvent(new Event("change", { bubbles: true })); })()');
  assert.equal(await ev('document.querySelectorAll("[data-cell^=\\"R:\\"]").length'), 60);
  await ev('(() => { const i = document.getElementById("cr"); i.value = 99; i.dispatchEvent(new Event("change", { bubbles: true })); })()');
  assert.equal(await ev('window.__gym.S.layout.colsRight'), 30, 'máximo 30');
  await ev('(() => { const i = document.getElementById("cl"); i.value = 3; i.dispatchEvent(new Event("change", { bubbles: true })); })()');
  c = await cells();
  assert.equal(c['L:0:3'], undefined); assert.equal(c['L:0:4'], undefined); assert.equal(c['L:1:0'], 'salter-m-2082', 'lo que cabe se conserva');
  assert.equal(await ev('document.querySelectorAll(".pal-list .pm").length'), 2, 'las recortadas vuelven al panel');

  // Persistencia
  await ev('location.reload()'); await sleep(2500);
  assert.equal(await ev('window.__gym.S.layout.colsLeft'), 3); assert.equal((await cells())['L:1:0'], 'salter-m-2082');
  // Máquina propia
  await ev('(() => { const S = window.__gym.S; S.custom.push({ id: "own-x", brand: "Technogym", model: "Pure", name: "Prensa de prueba", muscles: ["quads"] }); S.owned["own-x"] = true; window.__gym.render(); })()');
  assert.equal(await ev('document.querySelectorAll(".card").length'), 111);
  // Móvil
  await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(300); await shot('3-movil');
  assert.equal(await ev('document.documentElement.scrollWidth <= 390'), true, 'sin scroll horizontal de página');
  console.log('OK: listado, filtros, arrastre, intercambio, devolución, toque, redimensión, persistencia y móvil.');
} finally { proc.kill(); }
process.exit(0);
