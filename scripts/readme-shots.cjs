/* eslint-disable */
// Takes the README screenshots in docs/images (CLAUDE.md, README paragraph). Run a production build on port 3100 (npm run build && npx next start -p 3100), then
//   node scripts/readme-shots.cjs [out dir, default docs/images]
// Desktop 1440 x 900 and phone 390 x 844, both at deviceScaleFactor 2.
const { chromium } = require('playwright');
const out = process.argv[2] || 'docs/images';
// a made-up supply system ПВ1 and exhaust В1 (the pictures are public): full rows, insulation, a stainless line, prices, one AHU
const seed = JSON.stringify({"version":1,
"rows":[
{"id":1,"kind":"rectStraight","position":"ПВ1-1","values":{"width":"500","height":"300","length":"6000","maxPiece":"1250"},"quantity":"1","insulation":"30"},
{"id":2,"kind":"rectElbow","position":"ПВ1-2","values":{"width":"500","height":"300","innerRadius":"250","angle":"90","allowance":"50"},"quantity":"2","insulation":"30"},
{"id":3,"kind":"rectTee","position":"ПВ1-3","values":{"width":"500","height":"300","branchWidth":"300","branchHeight":"200","allowance":"50"},"quantity":"1","insulation":"30"},
{"id":4,"kind":"rectReducer","position":"ПВ1-4","values":{"width":"500","height":"300","smallWidth":"400","smallHeight":"250","length":"","allowance":"50"},"quantity":"1","insulation":"30"},
{"id":5,"kind":"rectStraight","position":"ПВ1-5","values":{"width":"400","height":"250","length":"4500","maxPiece":"1250"},"quantity":"1","insulation":"30"},
{"id":6,"kind":"rectToRoundReducer","position":"ПВ1-6","values":{"width":"400","height":"250","smallDiameter":"250","length":"300","allowance":"50"},"quantity":"1"},
{"id":7,"kind":"roundStraight","position":"ПВ1-7","values":{"diameter":"250","length":"9000","maxPiece":"3000"},"quantity":"1"},
{"id":8,"kind":"roundElbow","position":"ПВ1-8","values":{"diameter":"250","centerRadius":"250","angle":"90","allowance":"50"},"quantity":"3"},
{"id":9,"kind":"roundDamper","position":"ПВ1-9","values":{"diameter":"250","length":"200"},"quantity":"1"},
{"id":10,"kind":"rectBox","position":"ПВ1-10","values":{"width":"600","height":"200","length":"800","ends":"2","openFaces":"1"},"quantity":"2","boxTaps":[{"shape":"round","a":"160","b":"","length":"100","count":"2"}]},
{"id":11,"kind":"roundTap","position":"ПВ1-11","values":{"diameter":"160","length":"100"},"quantity":"4"},
{"id":12,"kind":"roundCap","position":"ПВ1-12","values":{"diameter":"250","length":"50"},"quantity":"1"},
{"id":13,"kind":"rectHood","position":"В1-1","values":{"width":"800","height":"600","smallWidth":"300","smallHeight":"200","length":"400","skirt":"0","allowance":"50"},"quantity":"1","allowanceCount":"1"},
{"id":14,"kind":"rectStraight","position":"В1-2","values":{"width":"300","height":"200","length":"3000","maxPiece":"1250"},"quantity":"1","steel":"stainless"}
],
"settings":{"thicknessTable":"dbn","seamPercent":"0","marginPercent":"20","sheet":"1250x2500"},
"prices":{"metal":{"0.5":"520","0.6":"610","0.7":"700","stainless:0.7":"1850"},"insulation":{"ext30":"240"},"cladding":""},
"equipment":[{"id":1,"name":"ПВУ-1","length":"1800","width":"700","height":"600","openings":[{"shape":"rect","a":"500","b":"300"},{"shape":"rect","a":"500","b":"300"}],"quantity":"1","insulation":"30"}]});
const url = 'http://localhost:3100/';
async function page(browser, opts, { mode = 'simple', theme = 'light', accent = 'blue' } = {}) {
  const ctx = await browser.newContext(opts);
  await ctx.addInitScript(([s, m, t, a]) => { if (!sessionStorage.getItem('s')) { localStorage.setItem('project', s); localStorage.setItem('mode', m); localStorage.setItem('theme', t); localStorage.setItem('accent', a); localStorage.setItem('lang', 'uk'); sessionStorage.setItem('s', '1'); } }, [seed, mode, theme, accent]);
  const p = await ctx.newPage();
  await p.goto(url); await p.waitForSelector('html[data-loaded]'); await p.waitForTimeout(800);
  return p;
}
const viewBtn = (p, i) => p.locator('button.h-9.w-10[aria-pressed]:visible').nth(i);
(async () => {
  const b = await chromium.launch();
  const desk = { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 };
  // 1. desktop, full cards, simple mode
  let p = await page(b, desk);
  await viewBtn(p, 0).click(); await p.waitForTimeout(400);
  await p.screenshot({ path: out + '/desktop.png' });
  // 2. medium view, two columns
  await viewBtn(p, 1).click(); await viewBtn(p, 4).click(); await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/desktop-medium.png' });
  // 3. tiles + results table
  await viewBtn(p, 2).click(); await p.waitForTimeout(600);
  await p.screenshot({ path: out + '/desktop-folded.png' });
  await p.context().close();
  // 4. totals in advanced mode
  p = await page(b, desk, { mode: 'advanced' });
  await viewBtn(p, 2).click(); await p.waitForTimeout(400);
  await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/totals.png' });
  await p.context().close();
  // 5. dark theme, red accent, advanced, medium
  p = await page(b, desk, { mode: 'advanced', theme: 'dark', accent: 'red' });
  await viewBtn(p, 1).click(); await viewBtn(p, 4).click(); await p.waitForTimeout(600);
  await p.evaluate(() => window.scrollTo(0, 0)); await p.waitForTimeout(500); await p.screenshot({ path: out + '/desktop-dark.png' });
  await p.context().close();
  // 6. phone
  p = await page(b, { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await p.screenshot({ path: out + '/phone.png' });
  await b.close();
})();
