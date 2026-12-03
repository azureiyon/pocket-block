// Fresh-save first-five-minutes playtest using real taps/clicks on the canvas.
// Usage (repo root, with node tools/serve.js 8080 running):
//   node games/apothecary/tests/playtest.cjs <chromium|webkit|firefox> <touch|desktop> <screenshot dir>
// Needs Playwright with the chosen browser installed. Clears this origin's save for the game.
const pw = require('playwright');
const [engine, mode, out] = process.argv.slice(2);
const results = []; const ok = (name, cond, info = '') => { results.push([cond ? 'PASS' : 'FAIL', name, info]); };
(async () => {
  const b = await pw[engine].launch();
  const ctx = await b.newContext(mode === 'touch' ? { viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: engine === 'chromium', deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 800 } });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', (e) => errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  const S = (f) => p.evaluate(`(() => { const s = window.__apothecary.state; return (${f}); })()`);
  const hint = () => p.evaluate(() => window.__apothecary.hint);
  const tap = (x, y) => (mode === 'touch' ? p.touchscreen.tap(x, y) : p.mouse.click(x, y));
  // Like a player: if the target is offscreen (or under the HUD), first tap toward it at the edge of the view and walk.
  const tapWorld = async (x, y) => {
    for (let i = 0; i < 6; i++) {
      const [pt, band, vw] = await p.evaluate(([x, y]) => [window.__apothecary.toScreen(x, y), window.__apothecary.band, innerWidth], [x, y]);
      const inside = pt.x > 14 && pt.x < vw - 14 && pt.y > band[0] + 4 && pt.y < band[1] - 4;
      if (inside) return tap(pt.x, pt.y);
      await tap(Math.min(vw - 30, Math.max(30, pt.x)), Math.min(band[1] - 20, Math.max(band[0] + 20, pt.y)));
      await p.waitForTimeout(400); await until('true'); await p.waitForFunction(() => { const s = window.__apothecary.state; const a = window.__l || [0, 0]; window.__l = [s.px, s.py]; return Math.hypot(a[0] - s.px, a[1] - s.py) < 0.5; }, null, { timeout: 8000, polling: 150 }).catch(() => {});
    }
  };
  const until = async (expr, ms = 8000) => { try { await p.waitForFunction(`(() => { const s = window.__apothecary.state; return (${expr}); })()`, null, { timeout: ms }); return true; } catch (e) { return false; } };
  const shot = (n) => p.screenshot({ path: `${out}/${engine}-${mode}-${n}.png` });

  await p.goto('http://localhost:8080/games/apothecary/'); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(700);
  let h = await hint(); ok('fresh hint lists both missing starters', /Mintleaf ×2 and Dewdrop ×1/.test(h), h);
  ok('marker points at the back door in the shop', JSON.stringify(await p.evaluate(() => window.__apothecary.marker)) === JSON.stringify({ x: 224, y: 76, door: true }));
  await shot('01-fresh');
  // one tap on the back-door art
  await tapWorld(224, 26); ok('tap back-door art -> garden', await until("s.scene === 'garden'", 6000), await S('s.scene'));
  // tap a mint plant, a glowcap and dew spots
  await tapWorld(231, 506); ok('tap mint -> gathered', await until('s.items.mint >= 2', 8000));
  h = await hint(); ok('hint updates to only the missing Dewdrop', /still need Dewdrop ×1/.test(h) && !/Mintleaf ×/.test(h), h);
  await shot('02-garden');
  await tapWorld(230, 626); ok('tap glowcap -> gathered', await until('s.items.glowcap >= 2', 8000));
  await tapWorld(406, 624); ok('tap dew 1', await until('s.items.dew >= 1', 8000));
  await tapWorld(482, 668); ok('tap dew 2', await until('s.items.dew >= 2', 8000));
  h = await hint(); ok('hint says brew once starters are in', /Brew a Mending Draught/.test(h), h);
  // one tap on the garden's shop-door art
  await tapWorld(320, 756); ok('tap garden door art -> shop', await until("s.scene === 'shop'", 8000));
  // brew a Glowcap Tonic first, to try a mismatched order
  await tapWorld(345, 150); await p.waitForSelector('#panel:not([hidden])', { timeout: 8000 }).catch(() => {});
  const chip = await p.textContent('#panel-body .need'); ok('cauldron chips name ingredients', /Mintleaf/.test(chip), chip);
  await shot('03-cauldron');
  await p.click('button[data-brew="glow"]');
  ok('glow tonic brewed', await until('s.stock.glow >= 1', 9000));
  ok('tutorial customer waiting for Mending', await until("s.customers.some((c) => c.tutorial && c.state === 'wait' && c.want === 'mending')", 12000));
  // mismatch: tap the customer's order bubble
  const cust = await S("s.customers.find((c) => c.state === 'wait')");
  await tapWorld(cust.x, cust.y - 48); await p.waitForFunction(() => /They want/.test(document.getElementById('toast').textContent), null, { timeout: 8000 }).catch(() => {}); await p.waitForTimeout(400);
  const toast = await p.textContent('#toast');
  ok('mismatch explains want + stock', /They want Mending Draught\. In stock: Glowcap Tonic ×1/.test(toast), toast);
  ok('mismatch consumed nothing', (await S('s.stock.glow')) === 1 && (await S('s.served')) === 0);
  await shot('04-mismatch');
  // brew Mending (needs mint 2 + dew 1; we have mint 2, dew 1 left)
  await tapWorld(345, 150); await p.waitForSelector('#panel:not([hidden])'); await p.click('button[data-brew="mending"]');
  const seen = new Set(); let badBrew = 0;
  for (let i = 0; i < 80; i++) { const hh = await hint(); const brewing = await S('!!s.cauldron'); if (brewing) { seen.add(hh.replace(/\d+s$/, 'Ns')); if (!/^Brewing Mending Draught…/.test(hh)) badBrew++; } else if (await S('s.stock.mending >= 1')) break; await p.waitForTimeout(100); }
  ok('whole brew shows only "Brewing Mending Draught…", never the gather hint', badBrew === 0 && seen.size === 1, [...seen].join(' | '));
  h = await hint(); ok('after brew, hint points to the counter', /Serve it at the counter/.test(h), h);
  ok('marker on the counter', JSON.stringify(await p.evaluate(() => window.__apothecary.marker)) === JSON.stringify({ x: 111, y: 168 }));
  await tapWorld(128, 208); await until('Math.hypot(s.px-111, s.py-168) < 64', 5000); await p.waitForTimeout(300);
  const btn = await p.textContent('#btn-act'); ok('action button reads "Serve Mending Draught"', btn.trim() === 'Serve Mending Draught', btn);
  await shot('05-serve-button');
  const coins0 = await S('s.coins');
  if (mode === 'touch') await p.tap('#btn-act'); else await p.keyboard.press('e');
  ok('first sale', await until('s.served === 1', 3000)); const coins1 = await S('s.coins');
  ok('paid 17 with tip', coins1 - coins0 === 17, `${coins0} -> ${coins1}`);
  ok('glow tonic still in stock after sale', (await S('s.stock.glow')) === 1);
  h = await hint(); ok('satchel hint after first sale', /satchel/.test(h), h);
  // upgrade the satchel
  await tapWorld(380, 306); await p.waitForSelector('#panel:not([hidden])', { timeout: 8000 }).catch(() => {});
  await p.click('button[data-up="satchel"]'); ok('satchel upgraded', (await S('s.up.satchel')) === 1);
  await p.click('#panel-close');
  h = await hint(); const coins2 = await S('s.coins');
  ok('optional scroll goal with price and coins to go', new RegExp(`Swiftstep Tonic scroll on Market Street costs 45\\. ${45 - coins2} coins to go`).test(h), h);
  // the front door: tap its label
  await tapWorld(224, 360); ok('tap front-door label -> Market Street', await until("s.scene === 'street'", 8000));
  await p.evaluate(() => { window.__apothecary.state.coins += 40; }); await p.waitForTimeout(300);
  h = await hint(); ok('affordable goal names the scroll seller', /You can afford the Swiftstep Tonic scroll/.test(h), h);
  await shot('06-street');
  const before = await S('JSON.stringify({ c: s.coins, sc: s.scene, up: s.up.satchel, sv: s.served, k: s.known.length, g: s.stock.glow })');
  await p.evaluate(() => window.dispatchEvent(new Event('visibilitychange'))); await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await p.waitForTimeout(5200); await p.reload(); await p.waitForTimeout(800);
  const after = await S('JSON.stringify({ c: s.coins, sc: s.scene, up: s.up.satchel, sv: s.served, k: s.known.length, g: s.stock.glow })');
  ok('reload keeps progress', before === after, `${before} vs ${after}`);
  ok('no page errors', errs.length === 0, errs.join('; '));
  for (const r of results) console.log(r[0], r[1], r[2] ? '— ' + r[2] : '');
  console.log(`${engine}/${mode}: ${results.filter((r) => r[0] === 'PASS').length}/${results.length} passed`);
  await b.close();
})().catch((e) => { for (const r of results) console.log(r[0], r[1], r[2] || ''); console.log('CRASH', e.message.split('\n')[0]); process.exit(1); });
