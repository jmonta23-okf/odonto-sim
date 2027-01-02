#!/usr/bin/env node
/**
 * verify-teacher-login.mjs — prova de regressió de navegador (Chrome DevTools Protocol)
 * per al bloqueig de /teacher: clica el rol «Docent», escriu el PIN 1234 i comprova
 * que el Taulell Docent entra i és operatiu.
 *
 * També verifica el defecte arrel: cap icona decorativa `absolute` no pot quedar-se
 * els clics dels camps (abans, la franja esquerra del <select> de rol i de l'<input>
 * del PIN era una zona morta: no obria el selector ni enfocava el camp).
 *
 * Ús:
 *   node scripts/verify-teacher-login.mjs [URL]      (per defecte http://localhost:4173)
 *   CHROME_PATH=/ruta/al/chrome node scripts/verify-teacher-login.mjs http://localhost:5174
 *
 * No necessita Playwright: parla CDP directament amb el Chrome/Chromium del sistema.
 *
 * © ODONTO-SIM v1.0 - Josep Montañà Piqué · GPL-3.0
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const BASE = (process.argv[2] || process.env.TEACHER_LOGIN_URL || 'http://localhost:4173').replace(/\/$/, '');
const LOGIN_PATH = '/teacher';
const PIN = '1234';

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/opt/hermes/tools/chromium-1208/chrome-linux/chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
].filter(Boolean);

const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromePath) {
  console.error('✗ No s\'ha trobat cap Chrome/Chromium. Defineix CHROME_PATH.');
  process.exit(2);
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const profileDir = mkdtempSync(join(tmpdir(), 'odonto-teacher-login-'));
const port = 9300 + Math.floor(Math.random() * 400);
const chrome = spawn(
  chromePath,
  [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--no-first-run',
    '--disable-extensions',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profileDir}`,
    '--window-size=1280,900',
    'about:blank',
  ],
  { stdio: 'ignore' }
);

const cleanup = () => {
  try { chrome.kill('SIGKILL'); } catch { /* res */ }
  try { rmSync(profileDir, { recursive: true, force: true }); } catch { /* res */ }
};
process.on('exit', cleanup);

async function connect() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const pages = await res.json();
      const page = pages.find((t) => t.type === 'page');
      if (page) return page.webSocketDebuggerUrl;
    } catch { /* encara arrenca */ }
    await sleep(250);
  }
  throw new Error('El Chrome de proves no ha obert el port CDP');
}

const failures = [];
const check = (cond, okMsg, failMsg) => {
  if (cond) {
    console.log(`  ✓ ${okMsg}`);
  } else {
    console.log(`  ✗ ${failMsg}`);
    failures.push(failMsg);
  }
};

const ws = new WebSocket(await connect());
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

let nextId = 0;
const pending = new Map();
const pageErrors = [];
const consoleErrors = [];
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg);
    pending.delete(msg.id);
  } else if (msg.method === 'Runtime.exceptionThrown') {
    pageErrors.push(msg.params.exceptionDetails?.exception?.description ?? msg.params.exceptionDetails?.text ?? 'exception');
  } else if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
  }
};
const send = (method, params = {}) => {
  const id = ++nextId;
  ws.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve) => pending.set(id, resolve));
};
const evaluate = async (expression) => {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.result?.exceptionDetails) throw new Error(res.result.exceptionDetails.text);
  return res.result?.result?.value;
};
const waitFor = async (expression, timeoutMs = 15000) => {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    if (await evaluate(expression)) return true;
    await sleep(150);
  }
  return false;
};
const clickAt = async (x, y) => {
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
  await sleep(200);
};
const pressKey = async (key, code, vk) => {
  await send('Input.dispatchKeyEvent', { type: 'rawKeyDown', key, code, windowsVirtualKeyCode: vk });
  await send('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk });
  await sleep(120);
};
const typeText = async (text) => {
  for (const ch of text) {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch, code: `Digit${ch}`, windowsVirtualKeyCode: 48 + Number(ch) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: `Digit${ch}`, windowsVirtualKeyCode: 48 + Number(ch) });
    await sleep(60);
  }
};
const rectOf = async (selector) =>
  JSON.parse(await evaluate(`(() => { const el = document.querySelector(${JSON.stringify(selector)}); if (!el) return 'null'; const b = el.getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));

await send('Runtime.enable');
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: BASE + LOGIN_PATH });

console.log(`\n▶ Verificant ${BASE}${LOGIN_PATH} amb ${chromePath}`);

check(await waitFor(`!!document.querySelector('#teacher-role') && !!document.querySelector('#teacher-pin')`),
  'la pantalla d\'accés docent mostra el selector de rol i el camp del PIN',
  'no s\'ha renderitzat la pantalla d\'accés docent (#teacher-role / #teacher-pin)');

if (failures.length === 0) {
  // 1) Cap zona morta: tot el camp (inclosa la franja de la icona) rep el clic
  for (const selector of ['#teacher-role', '#teacher-pin']) {
    const dead = await evaluate(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      const b = el.getBoundingClientRect();
      const bad = [];
      for (let dx = 2; dx < b.width - 2; dx += 4) {
        const top = document.elementFromPoint(b.x + dx, b.y + b.height / 2);
        if (!(top === el || el.contains(top))) bad.push(dx + 'px→' + (top ? top.tagName.toLowerCase() : 'cap'));
      }
      return bad.join(', ');
    })()`);
    check(!dead, `${selector}: tota la superfície del camp rep el clic (sense zona morta)`,
      `${selector}: zona morta al clic a ${dead}`);
  }

  // 2) Clic real sobre la icona del selector de rol → ha d'enfocar el <select>
  const sel = await rectOf('#teacher-role');
  await clickAt(sel.x + 16, sel.y + sel.h / 2);
  check(await evaluate(`document.activeElement && document.activeElement.id === 'teacher-role'`),
    'clic a la icona del rol enfoca el selector',
    'clic a la zona de la icona del rol NO enfoca el selector (icona absolute sense pointer-events-none)');

  // 3) Triar el rol Docent de debò (canvi de valor + commit)
  await clickAt(sel.x + sel.w * 0.6, sel.y + sel.h / 2);
  await pressKey('ArrowDown', 'ArrowDown', 40);
  await pressKey('Enter', 'Enter', 13);
  const afterDown = await evaluate(`document.querySelector('#teacher-role').value`);
  const backUp = afterDown === 'docent';
  if (!backUp) {
    await clickAt(sel.x + sel.w * 0.6, sel.y + sel.h / 2);
    await pressKey('ArrowUp', 'ArrowUp', 38);
    await pressKey('Enter', 'Enter', 13);
  }
  const chosenRole = await evaluate(`document.querySelector('#teacher-role').value`);
  check(afterDown !== chosenRole || afterDown === 'docent', 'el selector de rol canvia de valor amb el teclat',
    'el selector de rol no respon al teclat');
  check(chosenRole === 'docent', 'queda seleccionat el rol Docent', `el rol seleccionat és «${chosenRole}» en lloc de «docent»`);

  // 4) Clic real sobre la icona del PIN → ha d'enfocar l'input, i escriure 1234
  const pin = await rectOf('#teacher-pin');
  await clickAt(pin.x + 16, pin.y + pin.h / 2);
  check(await evaluate(`document.activeElement && document.activeElement.id === 'teacher-pin'`),
    'clic a la icona del PIN enfoca el camp',
    'clic a la zona de la icona del PIN NO enfoca el camp (icona absolute sense pointer-events-none)');

  await typeText(PIN);
  check((await evaluate(`document.querySelector('#teacher-pin').value`)) === PIN,
    `el camp del PIN accepta ${PIN}`,
    `el camp del PIN no conté «${PIN}» després d'escriure-hi`);

  // 5) Clic real al botó «Accedir al Taulell»
  const btn = await rectOf('form button[type="submit"]');
  await clickAt(btn.x + btn.w / 2, btn.y + btn.h / 2);

  // 6) El Taulell Docent entra i és operatiu
  const panelReady = await waitFor(`(() => {
    const nav = document.querySelector('nav[aria-label="Navegació docent"]');
    if (!nav) return false;
    if (document.querySelector('#teacher-role')) return false;
    return nav.querySelectorAll('button').length >= 8;
  })()`, 15000);
  check(panelReady, 'després del PIN 1234 s\'entra al Taulell Docent', 'no s\'ha arribat al Taulell Docent després d\'enviar el PIN');
  if (panelReady) {
    check(await evaluate(`!!document.querySelector('#teacher-cohort-select')`), 'el selector de cohort del taulell és present', 'falta el selector de cohort');
    check(await evaluate(`[...document.querySelectorAll('button')].some((b) => /tancar sessió/i.test(b.textContent || ''))`), 'el botó «Tancar sessió» és present', 'falta el botó «Tancar sessió»');
    check(await evaluate(`(document.querySelector('main')?.innerText || '').trim().length > 20`), 'el contingut principal del taulell és operatiu', 'el contingut principal del taulell és buit');
    const stored = await evaluate(`sessionStorage.getItem('odontosim_teacher_session')`);
    check(Boolean(stored && JSON.parse(stored).role === 'docent'), 'la sessió docent queda desada amb el rol Docent', `sessió desada incorrecta: ${stored}`);
  }
}

check(pageErrors.length === 0, 'cap error d\'execució a la pàgina', `errors d\'execució: ${pageErrors.join(' | ')}`);
check(consoleErrors.length === 0, 'cap error a la consola', `errors de consola: ${consoleErrors.join(' | ')}`);

ws.close();
cleanup();

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} comprovació(ns) fallida(es):\n - ${failures.join('\n - ')}`);
  process.exit(1);
}
console.log('\n✓ Tot correcte: el rol Docent es pot seleccionar, el PIN 1234 s\'escriu i el Taulell Docent entra operatiu.');
