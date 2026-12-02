import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';

const root=fileURLToPath(new URL('../../',import.meta.url));
const mime={'.html':'text/html','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async (req,res)=>{
  try {
    const {pathname}=new URL(req.url,'http://localhost');
    const file=resolve(root,'.'+(pathname==='/'?'/index.html':decodeURIComponent(pathname)));
    if (!file.startsWith(resolve(root)+sep)) throw Error('not a site file');
    const bytes=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]??'application/octet-stream'}).end(bytes);
  } catch {res.writeHead(404).end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const base='http://127.0.0.1:'+server.address().port+'/';
let browser;
try {
  browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined});
  for (const width of [1366,390,320]) {
    const context=await browser.newContext({viewport:{width,height:940}});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base);
    await page.getByRole('heading',{name:'Prep your next match'}).waitFor();
    assert.equal(await page.locator('#week-switch').inputValue(),'6');
    const scheduled=page.locator('#home-matches .match-home-actions a').first();
    assert.match(await scheduled.getAttribute('href'),/calculator\.html\?coach=.+&opponent=/);
    await page.locator('#your-coach').selectOption('coach_brice');
    await page.getByLabel('Remember my coach on this device').check();
    await page.getByRole('button',{name:'Find matchup'}).click();
    assert.match(await page.locator('#opponent-result h3').innerText(),/vs Josh/);
    await page.reload();
    assert.equal(await page.locator('#your-coach').inputValue(),'coach_brice');
    assert(await page.getByLabel('Remember my coach on this device').isChecked());
    await page.locator('#opponent-result').getByRole('link',{name:'Open Matchup Lab'}).click();
    await page.waitForSelector('#output .numbers');
    assert.equal(await page.locator('#coach-a').inputValue(),'coach_brice');
    assert.equal(await page.locator('#coach-d').inputValue(),'coach_josh');
    await page.goto(base+'index.html?week=5');
    assert.equal(await page.locator('#week-switch').inputValue(),'5');
    assert(await page.locator('#home-matches .replay-link').count());
    await page.locator('#week-switch').selectOption('4');
    assert.equal(new URL(page.url()).searchParams.get('week'),'4');
    assert.match(await page.locator('#week-archive').getAttribute('href'),/round=week-4/);
    await page.locator('#week-archive').click();
    assert.equal(await page.locator('#match-key').inputValue(),'week-4');
    await page.goto(base);
    await page.locator('#opponent-result').getByRole('link',{name:'Opponent replays'}).click();
    assert.equal(await page.locator('#match-view').inputValue(),'coach');
    assert.equal(await page.locator('#match-key').inputValue(),'coach_josh');
    const replayFilter=page.getByLabel('Only sets with linked replays');
    assert(await replayFilter.isChecked());
    const counts=await page.locator('#match-list .match-card').count();
    assert(counts>0);
    assert.equal(await page.locator('#match-list .match-card:not(:has(.replay-link))').count(),0);
    await replayFilter.uncheck();
    assert(await page.locator('#match-list .match-card').count()>counts);
    assert.equal(new URL(page.url()).searchParams.has('replays'),false);
    await page.goto(base+'matches.html?season=s2&round=week-8&replays=1');
    assert.match(await page.locator('#match-list').innerText(),/No linked replays/);
    await page.goto(base+'index.html?week=400');
    assert.equal(await page.locator('#week-switch').inputValue(),'6');
    await page.getByLabel('Remember my coach on this device').uncheck();
    await page.reload();
    assert.equal(await page.locator('#your-coach').inputValue(),'');
    for(const file of ['index.html','coaches.html','matches.html','league-sheet.html','rules.html']) {
      await page.goto(base+file);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),`${file} overflow at ${width}px`);
    }
    assert.deepEqual(errors,[]);
    console.log(`${width}px passed: coach preference, next match, Lab/Replay deep links, schedule links and responsive layout`);
    await context.close();
  }
} finally {
  await browser?.close();
  server.close();
}
