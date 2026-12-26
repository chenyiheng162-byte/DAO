const { chromium } = require('playwright');
const path = require('path');
(async () => {
  for (const lang of ['en-US','de-DE','fr-FR']) {
    const b = await chromium.launch({ args: ['--lang=' + lang], env: { ...process.env, LANG: lang.replace('-', '_') + '.UTF-8', LANGUAGE: lang } });
    for (const v of ['dev','old','136']) {
      const p = await (await b.newContext({ locale: lang })).newPage();
      const errors = []; p.on('pageerror', e => errors.push(e.message));
      const run = async (label, keys, qs = '') => {
        await p.goto('file://' + path.join(__dirname, v + '.html') + qs);
        const f = p.getByRole('spinbutton', { name: 'Zet (%)' });
        await f.click(); await f.press('Control+a'); await f.press('Backspace');
        const trace = [];
        for (const k of keys) {
          await f.press(k);
          trace.push(await f.evaluate(e => `${JSON.stringify(e.value)}${e.validity.badInput ? '(bad)' : ''}/${window.shares.Zet}`));
        }
        await p.locator('#out').click();
        const after = await p.evaluate(() => JSON.stringify(window.shares));
        const shown = await p.getByRole('spinbutton').evaluateAll(es => es.map(e => e.value));
        console.log(lang, v, label, keys.join(''), trace.join(' '), '| blur:', after, 'fields', shown.join(','), errors.join(';'));
      };
      await run('dot', [...'12.5']);
      await run('comma', [...'12,5']);
      await run('clamp', [...'150']);
      await run('trailing', [...'12.']);
      await run('minus', [...'-5']);
      await run('3dec', [...'12.345']);
      await run('exp', [...'1e1']);
      await run('locked', [...'12.5'], '?shares=' + encodeURIComponent('{"Zet":5,"Max":90,"Ana":5}') + '&locked=' + encodeURIComponent('["Max"]'));
      await run('three-dot', [...'12.5'], '?shares=' + encodeURIComponent('{"Zet":100,"Max":0,"Ana":0}'));
      await run('others-ratio', [...'.5'], '?shares=' + encodeURIComponent('{"Zet":50,"Max":30,"Ana":20}'));
    }
    await b.close();
  }
})();
