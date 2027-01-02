#!/usr/bin/env node
/**
 * verify-teacher-cold-load.mjs — càrrega en FRED de /teacher (Chrome DevTools Protocol).
 *
 * Context completament net: perfil temporal nou (localStorage, sessionStorage i
 * IndexedDB buits) i entrada DIRECTA a /teacher, sense visitar '/' abans. Després
 * obre una SEGONA pestanya també a /teacher i repeteix l'accés.
 *
 * Comprova: cap modal/capa invisible (p. ex. StudentRegistrationModal), cap zona
 * morta al camp del PIN, `document.activeElement` correcte en clicar, escriptura
 * real de 1234, entrada al Taulell Docent operatiu amb la cohort per defecte del
 * curs 2026-2027 i zero errors de pàgina/consola.
 *
 * Ús:
 *   node scripts/verify-teacher-cold-load.mjs [URL]   (per defecte http://localhost:4173)
 *   CHROME_PATH=/ruta/al/chrome node scripts/verify-teacher-cold-load.mjs http://localhost:5174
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
const EXPECTED_YEAR = '2026-2027';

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
const profileDir = mkdtempSync(join(tmpdir(), 'odonto-teacher-cold-'));
const port = 9700 + Math.floor(Math.random() * 200);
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

async function waitForCdp() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      if (res.ok) return;
    } catch { /* encara arrenca */ }
    await sleep(250);
  }
  throw new Error('El Chrome de proves no ha obert el port CDP');
}

async function newTab(url) {
  const res = await fetch(`http://127.0.0.1:${port}/json/new?${encodeURIComponent(url)}`, { method: 'PUT' });
  if (!res.ok) throw new Error(`No s'ha pogut obrir una pestanya nova (${res.status})`);
  return res.json();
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

/** Client CDP mínim per a una pestanya. */
async function openPage(wsUrl) {
  const ws = new WebSocket(wsUrl);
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
  const typeText = async (text) => {
    for (const ch of text) {
      await send('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch, code: `Digit${ch}`, windowsVirtualKeyCode: 48 + Number(ch) });
      await send('Input.dispatchKeyEvent', { type: 'keyUp', key: ch, code: `Digit${ch}`, windowsVirtualKeyCode: 48 + Number(ch) });
      await sleep(60);
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

  return { ws, send, evaluate, waitFor, clickAt, typeText, pageErrors, consoleErrors };
}

/** Comprovacions de la pantalla d'accés en fred i de l'entrada al taulell. */
async function verifyColdAccess(page, tabLabel) {
  const pinOk = await page.waitFor(`!!document.querySelector('#teacher-pin') && !!document.querySelector('form button[type="submit"]')`);
  check(pinOk, `${tabLabel}: /teacher pinta el camp del PIN directament (sense passar per '/')`, `${tabLabel}: no s'ha pintat #teacher-pin en fred`);

  if (pinOk) {
    // Cap modal ni capa invisible a sobre del formulari
    const modals = await page.evaluate(`JSON.stringify({
      dialogs: document.querySelectorAll('[role="dialog"], dialog[open], [aria-modal="true"]').length,
      registrationModal: /registre d.alumne|identifica.t/i.test(document.body.innerText || ''),
      overlays: [...document.querySelectorAll('*')].filter((el) => {
        const cs = getComputedStyle(el);
        if (cs.position !== 'fixed' && cs.position !== 'absolute') return false;
        if (cs.pointerEvents === 'none' || cs.visibility === 'hidden' || cs.display === 'none') return false;
        const r = el.getBoundingClientRect();
        return r.width * r.height > innerWidth * innerHeight * 0.25;
      }).map((el) => el.tagName + '#' + (el.id || '') + '.' + String(el.className || '').slice(0, 60)),
    })`);
    const m = JSON.parse(modals);
    check(m.dialogs === 0 && !m.registrationModal, `${tabLabel}: cap modal (StudentRegistrationModal) a la càrrega en fred`,
      `${tabLabel}: hi ha un modal obert a /teacher (dialogs=${m.dialogs}, registre=${m.registrationModal})`);
    check(m.overlays.length === 0, `${tabLabel}: cap capa fixed/absolute gran i clicable tapant el formulari`,
      `${tabLabel}: capes que tapen el formulari: ${m.overlays.join(', ')}`);

    // Cap zona morta: tota la superficie del camp rep el clic
    const dead = await page.evaluate(`(() => {
      const el = document.querySelector('#teacher-pin');
      const b = el.getBoundingClientRect();
      const bad = [];
      for (let dx = 2; dx < b.width - 2; dx += 4) {
        const top = document.elementFromPoint(b.x + dx, b.y + b.height / 2);
        if (!(top === el || el.contains(top))) bad.push(dx + 'px→' + (top ? top.tagName.toLowerCase() : 'cap'));
      }
      return bad.join(', ');
    })()`);
    check(!dead, `${tabLabel}: el camp del PIN no té cap zona morta`, `${tabLabel}: zona morta al camp del PIN a ${dead}`);

    // Clic real (zona de la icona) → activeElement i escriptura
    const pin = JSON.parse(await page.evaluate(`(() => { const b = document.querySelector('#teacher-pin').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
    await page.clickAt(pin.x + 16, pin.y + pin.h / 2);
    check(await page.evaluate(`document.activeElement && document.activeElement.id === 'teacher-pin'`),
      `${tabLabel}: el clic enfoca #teacher-pin (activeElement correcte)`,
      `${tabLabel}: el clic NO enfoca #teacher-pin (activeElement=${await page.evaluate('document.activeElement && document.activeElement.tagName + "#" + (document.activeElement.id || "")')})`);

    await page.typeText(PIN);
    check((await page.evaluate(`document.querySelector('#teacher-pin').value`)) === PIN,
      `${tabLabel}: s'escriu ${PIN} al camp del PIN`,
      `${tabLabel}: el camp del PIN no ha rebut ${PIN} (valor=${await page.evaluate(`document.querySelector('#teacher-pin').value`)})`);

    const btn = JSON.parse(await page.evaluate(`(() => { const b = document.querySelector('form button[type="submit"]').getBoundingClientRect(); return JSON.stringify({ x: b.x, y: b.y, w: b.width, h: b.height }); })()`));
    await page.clickAt(btn.x + btn.w / 2, btn.y + btn.h / 2);

    const panelReady = await page.waitFor(`(() => {
      const nav = document.querySelector('nav[aria-label="Navegació docent"]');
      return !!nav && nav.querySelectorAll('button').length >= 8 && !document.querySelector('#teacher-pin');
    })()`, 15000);
    check(panelReady, `${tabLabel}: entra al Taulell Docent operatiu després del PIN`,
      `${tabLabel}: no s'ha carregat el Taulell Docent (loadAllData / error JS?)`);

    if (panelReady) {
      const cohortText = await page.evaluate(`(() => { const s = document.querySelector('#teacher-cohort-select'); return s ? [...s.options].map((o) => o.textContent).join(' | ') : ''; })()`);
      check(cohortText.includes(EXPECTED_YEAR), `${tabLabel}: la cohort per defecte és del curs ${EXPECTED_YEAR} («${cohortText.trim()}»)`,
        `${tabLabel}: la cohort per defecte no és ${EXPECTED_YEAR}: «${cohortText}»`);
      const mainText = await page.evaluate(`(document.querySelector('main')?.innerText || '').trim().length`);
      check(mainText > 20, `${tabLabel}: l'Escriptori docent té contingut`, `${tabLabel}: el contingut de <main> és buit`);
    }
  }

  check(page.pageErrors.length === 0, `${tabLabel}: cap error d'execució JS`, `${tabLabel}: errors JS: ${page.pageErrors.join(' | ')}`);
  check(page.consoleErrors.length === 0, `${tabLabel}: cap error a la consola`, `${tabLabel}: errors de consola: ${page.consoleErrors.join(' | ')}`);
}

await waitForCdp();

// ---------------------------------------------------------------- Pestanya A
console.log(`\n▶ Càrrega en fred de ${BASE}${LOGIN_PATH} (perfil temporal nou) amb ${chromePath}`);

const first = await newTab(`${BASE}/favicon.svg`); // mateix origen, sense JS de l'app
const tabA = await openPage(first.webSocketDebuggerUrl);

const storageBefore = JSON.parse(await tabA.evaluate(`(async () => JSON.stringify({
  localStorage: localStorage.length,
  sessionStorage: sessionStorage.length,
  indexedDB: (await indexedDB.databases()).length,
  cookies: document.cookie,
}))()`));
check(storageBefore.localStorage === 0 && storageBefore.sessionStorage === 0 && storageBefore.indexedDB === 0,
  'pestanya A: context net abans de carregar (localStorage/sessionStorage/IndexedDB buits)',
  `pestanya A: el context NO és net: ${JSON.stringify(storageBefore)}`);

await tabA.send('Page.navigate', { url: BASE + LOGIN_PATH });
console.log('\n— Pestanya A (directa a /teacher) —');
await verifyColdAccess(tabA, 'pestanya A');

// ---------------------------------------------------------------- Pestanya B
console.log('\n— Pestanya B (segona pestanya, també directa a /teacher) —');
const second = await newTab(BASE + LOGIN_PATH);
const tabB = await openPage(second.webSocketDebuggerUrl);
const tabBStorage = JSON.parse(await tabB.evaluate(`JSON.stringify({ localStorage: localStorage.length, sessionStorage: sessionStorage.length })`));
check(tabBStorage.sessionStorage === 0, 'pestanya B: sessió docent pròpia i buida (sessionStorage per pestanya)',
  `pestanya B: sessionStorage inesperat: ${JSON.stringify(tabBStorage)}`);
await verifyColdAccess(tabB, 'pestanya B');

tabA.ws.close();
tabB.ws.close();
cleanup();

if (failures.length > 0) {
  console.error(`\n✗ ${failures.length} comprovació(ns) fallida(es):\n - ${failures.join('\n - ')}`);
  process.exit(1);
}
console.log('\n✓ Tot correcte: càrrega en fred a /teacher (perfil net + segona pestanya) operativa.');
