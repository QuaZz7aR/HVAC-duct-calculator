/* eslint-disable */
// Records the «Довідка» clips (ADR 0097). Run a production build on port 3200 (npm run build && npx next start -p 3200), then
//   HELP_PDF=<a demo spec .pdf> node scripts/record-help.cjs <uk|en> <add|sizes|view|settings|results|price|extras|import|all>
// and convert each .webm: ffmpeg -i add-uk.webm -vf "scale=960:-2,fps=15" -c:v libx264 -pix_fmt yuv420p -crf 33 -preset veryslow -tune animation -movflags +faststart -an public/help/add-uk.mp4; poster: ffmpeg -ss 1 -i add-uk.mp4 -frames:v 1 -c:v libwebp -quality 70 add-uk.webp
//   phone (390 px): add `phone` as the third argument and convert with scale=390:-2 to public/help/add-uk-phone.mp4
// The demo PDF must hold made-up rows only (the clips are public).
const { chromium } = require('playwright');
const fs = require('fs');
const [lang = 'uk', only = 'all', device = 'desktop'] = process.argv.slice(2);
// third argument `phone`: a 390 px phone layout, files <step>-<lang>-phone (ADR 0105)
const phone = device === 'phone';
const T = {
  uk: { del: 'Видалити всі', yes: 'Так, видалити', tees: 'Трійники', elbows: 'Відводи', adv: 'Розширений', simple: 'Простий', mode: 'Режим', imp: /^Імпорт/, choose: 'Обрати файл', results: 'Результати по позиціях', metal: 'Відомість металу за товщиною', settings: 'Параметри розрахунку', add: /^Додати \d+/, addBtn: 'Додати деталь', roundElbow: 'Круглий відвід', roundTee: 'Круглий трійник', sketchesOn: 'Показати всі схеми', sketchesOff: 'Сховати всі схеми', foldAll: 'Згорнути всі деталі', unfoldAll: 'Розгорнути всі деталі', closeMenu: 'Закрити меню', toTop: 'Нагору', help: 'Довідка', menu: 'Меню', totals: 'Разом', xlsx: 'Експорт Excel', allKinds: 'Усі типи…', query: 'трійн', view: 'Вигляд', medium: 'Усі середнім виглядом', fullAll: 'Повний вигляд усіх', twoCols: 'Деталі у дві колонки', oneCol: 'Деталі в одну колонку', steel: 'Сталь', ins: 'Зовнішній утеплювач', clad: 'Обшивка поверх утеплення', equip: 'Додати обладнання', stainless: 'Нержавіюча', yesOut: /^Так/ },
  en: { del: 'Delete all', yes: 'Yes, delete', tees: 'Tees', elbows: 'Elbows', adv: 'Advanced', simple: 'Simple', mode: 'Mode', imp: /^Import/, choose: 'Choose file', results: 'Results by item', metal: 'Sheet metal by thickness', settings: 'Calculation settings', add: /^Add \d+/, addBtn: 'Add fitting', roundElbow: 'Circular elbow', roundTee: 'Circular tee', sketchesOn: 'Show all sketches', sketchesOff: 'Hide all sketches', foldAll: 'Fold all fittings', unfoldAll: 'Expand all fittings', closeMenu: 'Close menu', toTop: 'To top', help: 'Help', menu: 'Menu', totals: 'Total', xlsx: 'Export Excel', allKinds: 'All types…', query: 'tee', view: 'View', medium: 'All in medium view', fullAll: 'All in full view', twoCols: 'Fittings in two columns', oneCol: 'Fittings in one column', steel: 'Steel', ins: 'External insulation', clad: 'Cladding over insulation', equip: 'Add equipment', stainless: 'Stainless', yesOut: /^Yes/ },
}[lang];
const W = phone ? 390 : 1280, H = phone ? 760 : 760;
const suffix = phone ? '-phone' : '';
const cursor = `(() => { const d = document.createElement('div'); d.id='fake-cursor';
  d.style.cssText='position:fixed;z-index:2147483647;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:rgba(37,99,235,.35);border:2px solid rgba(37,99,235,.9);pointer-events:none;left:-50px;top:-50px;transition:transform .12s';
  const add = () => document.body && !document.getElementById('fake-cursor') && document.body.appendChild(d);
  addEventListener('mousemove', e => { add(); d.style.left=e.clientX+'px'; d.style.top=e.clientY+'px'; }, true);
  addEventListener('mousedown', () => d.style.transform='scale(.7)', true); addEventListener('mouseup', () => d.style.transform='', true);
  // the dialog top layer covers fixed elements: move the cursor into an open dialog
  setInterval(() => { const dl = document.querySelector('dialog[open]'); const host = dl || document.body; if (d.parentElement !== host) host.appendChild(d); }, 50); })()`;

// a new project starts empty (ADR 0110): every step but «add» and «import» starts from a few rows made here, off camera
async function seedProject() {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 390, height: 760 }, hasTouch: true })).newPage();
  await p.goto('http://localhost:3200', { waitUntil: 'networkidle' });
  for (let i = 0; i < 4; i++) { await p.locator('button[aria-expanded]').filter({ hasText: '+' }).click(); await p.locator('.fan-item').nth(i).click(); await p.waitForTimeout(200); }
  await p.waitForTimeout(800);
  const project = await p.evaluate(() => localStorage.getItem('project'));
  await b.close();
  return project;
}
let seeded;

async function session(name, fn) {
  const project = name === 'add' || name === 'import' ? null : (seeded ??= await seedProject());
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: W, height: H }, hasTouch: phone, recordVideo: { dir: `raw-${name}`, size: { width: W, height: H } }, colorScheme: 'light' });
  await ctx.addInitScript((l) => { try { localStorage.setItem('lang', l); localStorage.setItem('theme', 'light'); } catch {} }, lang);
  if (project) await ctx.addInitScript((v) => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('project', v); sessionStorage.setItem('seeded', '1'); } } catch {} }, project);
  await ctx.addInitScript(cursor);
  const p = await ctx.newPage();
  await p.goto('http://localhost:3200', { waitUntil: 'networkidle' });
  await p.waitForTimeout(800);
  let x = W / 2, y = H / 2;
  const move = async (loc, opt = {}) => { await loc.scrollIntoViewIfNeeded(); const bb = await loc.boundingBox(); const tx = bb.x + bb.width * (opt.fx ?? 0.5), ty = bb.y + bb.height * (opt.fy ?? 0.5); await p.mouse.move(tx, ty, { steps: 18 }); x = tx; y = ty; await p.waitForTimeout(250); };
  const click = async (loc, opt) => { await move(loc, opt); await p.mouse.down(); await p.waitForTimeout(90); await p.mouse.up(); await p.waitForTimeout(500); };
  const type = async (loc, text) => { await click(loc); await loc.selectText().catch(() => {}); await p.keyboard.type(text, { delay: 110 }); await p.waitForTimeout(500); };
  const vis = (l) => l.locator('visible=true').first();
  const start = Date.now();
  await p.mouse.move(x, y);
  await fn({ p, move, click, type, vis });
  await p.waitForTimeout(1200);
  const video = p.video();
  await ctx.close(); await b.close();
  fs.renameSync(await video.path(), `${name}-${lang}${suffix}.webm`);
  console.log(name, ((Date.now() - start) / 1000).toFixed(1) + 's');
}

// the phone adds through the round «+» and its fan, and switches the mode with the two-button switch in the header
const addPhone = async ({ p, click, vis }, kind) => {
  await click(vis(p.getByRole('button', { name: T.addBtn })));
  await p.waitForTimeout(400);
  await click(vis(p.getByRole('toolbar').getByRole('button', { name: kind })));
};
const advanced = async ({ p, click, vis }) => {
  if (phone) { await click(vis(p.getByRole('group').getByRole('button', { name: T.adv }))); return; }
  await click(vis(p.getByRole('button', { name: T.mode })));
  await click(vis(p.getByRole('menuitemradio', { name: T.adv }).or(p.getByRole('button', { name: T.adv }))));
};

const steps = {
  async add({ p, click, vis }) {
    // a new project starts empty (ADR 0110); clear a list left from an earlier run
    if (await p.getByRole('button', { name: T.del, exact: true }).locator('visible=true').count()) {
      await click(vis(p.getByRole('button', { name: T.del, exact: true })));
      await click(vis(p.getByRole('button', { name: T.yes })));
    }
    if (phone) {
      await addPhone({ p, click, vis }, T.roundElbow);
      // «⋯» in the fan opens the sheet with every kind and a search
      await addPhone({ p, click, vis }, T.allKinds);
      await p.waitForTimeout(700);
      const q = vis(p.getByRole('dialog').getByRole('searchbox'));
      await click(q); await p.keyboard.type(T.query, { delay: 140 }); await p.waitForTimeout(800);
      await click(vis(p.getByRole('dialog').getByRole('button', { name: T.roundTee })));
      await p.mouse.move(200, 300, { steps: 15 });
      return;
    }
    await click(vis(p.getByRole('button', { name: T.elbows })));
    await click(vis(p.getByRole('button', { name: /КВд|CE/ }).first()));
    await click(vis(p.getByRole('button', { name: T.tees })));
    await click(vis(p.getByRole('button', { name: /^КТ|^CT/ }).first()));
    await p.mouse.move(700, 300, { steps: 15 });
  },
  async sizes({ p, click, type, vis, move }) {
    await type(vis(p.locator('label', { hasText: /Діаметр d|Diameter d/ }).locator('input')), '315');
    await type(vis(p.locator('label', { hasText: /Довжина L|Length L/ }).locator('input')), '2500');
    await click(vis(p.getByRole('button', { name: /Показати схему|Show sketch/ }).first()));
    await p.waitForTimeout(900);
    await click(vis(p.getByRole('button', { name: /Пояснення|Explanation/ }).nth(1)));
    await p.waitForTimeout(1500);
    await p.mouse.click(W - 20, 100); await p.waitForTimeout(300);
  },
  // card views, columns and sketches (ADRs 0128, 0129): the bar above the list on desktop, the «Вигляд» fan on the phone
  async view({ p, click, vis }) {
    const btn = (name) => vis(p.getByRole('button', { name, exact: true }));
    const pick = async (name) => { if (phone) { await click(btn(T.view)); await p.waitForTimeout(500); } await click(btn(name)); await p.waitForTimeout(1300); };
    await pick(T.medium);
    await pick(T.foldAll);
    await pick(phone ? T.fullAll : T.unfoldAll);
    await pick(T.sketchesOn);
    if (!phone) { await pick(T.twoCols); await pick(T.oneCol); }
    await pick(T.sketchesOff);
  },
  // advanced mode: steel, insulation, cladding, equipment (ADRs 0120, 0121, 0124, 0126)
  async extras({ p, click, type, vis, move }) {
    await advanced({ p, click, vis });
    await p.waitForTimeout(500);
    const field = (text) => vis(p.locator('label', { hasText: text }).locator('select, input'));
    const steel = field(T.steel);
    await steel.scrollIntoViewIfNeeded(); await p.waitForTimeout(500);
    await click(steel); await steel.selectOption({ label: T.stainless }); await p.waitForTimeout(700);
    await type(field(T.ins), '50');
    const clad = field(T.clad);
    await click(clad); await clad.selectOption({ index: 1 }); await p.waitForTimeout(700);
    // bring the equipment block to the middle first, then keep the new equipment card in the frame
    const equip = vis(p.getByRole('button', { name: T.equip }));
    await equip.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'smooth' })); await p.waitForTimeout(900);
    // the smooth scroll can still be moving: move the drawn cursor there, then let Playwright click the settled button
    await move(equip); await equip.click(); await p.waitForTimeout(600);
    // the new card sits under the button: scroll so the button is near the top
    await equip.evaluate((el) => el.scrollIntoView({ block: 'start', behavior: 'smooth' })); await p.evaluate(() => new Promise((r) => setTimeout(r, 700))); await p.evaluate(() => window.scrollBy({ top: -90, behavior: 'smooth' }));
    await p.waitForTimeout(2200);
  },
  async settings({ p, click, type, vis }) {
    await advanced({ p, click, vis });
    await p.waitForTimeout(500);
    const sec = vis(p.getByRole('heading', { name: T.settings }));
    await sec.scrollIntoViewIfNeeded(); await p.waitForTimeout(600);
    await type(vis(p.locator('label', { hasText: /Запас на замовлення|order margin/i }).locator('input')), '15');
    await p.mouse.move(W / 2, 380, { steps: 15 }); await p.waitForTimeout(600);
  },
  // jump, do not scroll: each part sits at the top with a pause and the cursor on it (owner 2026-11-25: the old clip scrolled too much)
  async results({ p, move, vis }) {
    const show = async (loc, wait = 1600) => {
      await loc.evaluate((el) => window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 70, behavior: 'instant' }));
      await p.waitForTimeout(500); await move(loc, { fx: 0.15 }); await p.waitForTimeout(wait);
    };
    const res = vis(p.getByRole('heading', { name: T.results }));
    await show(res, 900);
    const sec = res.locator('xpath=ancestor::section[1]');
    // walk the cursor over the first rows: name, then thickness and area
    const rows = sec.locator(phone ? 'button' : 'tbody tr').locator('visible=true');
    for (const i of [0, 1, 2]) await move(rows.nth(i), { fx: phone ? 0.3 : 0.2 });
    if (!phone) for (const fx of [0.5, 0.65, 0.8]) await move(rows.nth(2), { fx });
    await p.waitForTimeout(900);
    await show(vis(p.getByRole('heading', { name: T.totals })));
    await show(vis(p.getByRole('heading', { name: T.metal })), 2200);
    await show(vis(p.getByRole('button', { name: T.xlsx })), 1800);
  },
  // phone only: the round buttons at the right edge (ADR 0106)
  async buttons({ p, click, vis }) {
    if (!phone) return;
    const btn = (name) => vis(p.getByRole('button', { name, exact: true }));
    // the view fan above «+» (ADR 0129)
    await click(btn(T.view)); await p.waitForTimeout(900);
    await click(btn(T.closeMenu)); await p.waitForTimeout(400);
    await click(btn(T.addBtn)); await p.waitForTimeout(1200);
    await click(btn(T.closeMenu)); await p.waitForTimeout(400);
    await p.evaluate(() => window.scrollTo({ top: 2500, behavior: 'smooth' })); await p.waitForTimeout(1200);
    await click(btn(T.toTop)); await p.waitForTimeout(1200);
    await click(btn(T.help)); await p.waitForTimeout(1500);
  },
  async price({ p, click, type, vis }) {
    await advanced({ p, click, vis });
    const m = vis(p.getByRole('heading', { name: T.metal }));
    await m.scrollIntoViewIfNeeded(); await p.waitForTimeout(700);
    const prices = p.locator('input[inputmode=decimal][aria-label]').locator('visible=true');
    await type(prices.nth(0), '520');
    await type(prices.nth(1), '610');
    await p.waitForTimeout(800);
  },
  async import({ p, click, vis }) {
    // the phone keeps the import in the header menu (ADR 0106)
    if (phone) await click(vis(p.getByRole('button', { name: T.menu, exact: true })));
    await click(vis(p.getByRole('button', { name: T.imp })));
    await move0(p);
    await p.locator('dialog[open] input[type=file]').setInputFiles(process.env.HELP_PDF);
    await p.waitForTimeout(1200);
    const dl = p.locator('dialog[open]');
    await dl.evaluate((d) => d.querySelector('div')?.scrollBy?.({ top: 0 }));
    await p.mouse.wheel(0, 500); await p.waitForTimeout(1200);
    await click(vis(dl.getByRole('button', { name: T.add })));
    await p.waitForTimeout(1500);
  },
};
async function move0(p) { await p.waitForTimeout(400); }

(async () => {
  for (const [name, fn] of Object.entries(steps)) if (only === 'all' || only === name) await session(name, fn);
})();
