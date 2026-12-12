// Front-end checks for the prologue: shelf feedback, period display and the meteor cutscene.
const assert = require('node:assert/strict');

const SAVE = 'meteor-game:prologue';

// The shelf stands in front of a shop prop. The player spawns beside it.
async function enterShopFixture(page, url, start) {
  const map = {
    name:'测试商店', chapter:'测试', day:'坠落当天', time:'上午', tileSize:16, seed:1,
    tiles:Array.from({length:18},() => '.'.repeat(32)),
    spawn:[111,118], npcs:[{id:'test',name:'镇民',at:[300,200],dialogue:'hello'}],
    props:[['shop',140,110]], areas:[], defaultArea:'街道', objective:{npc:'test',text:'交谈',done:'探索'}
  };
  const data = {
    'assets/world.json': {startMap:'shop', maps:{shop:'./assets/check-shop.json'}, dialogues:'./assets/check-lines.json'},
    'assets/check-shop.json': map,
    'assets/check-lines.json': {hello:['你好。']}
  };
  for (const [path,json] of Object.entries(data)) {
    await page.route(new URL(path,url).href, route => route.fulfill({json}));
  }
  await page.goto(url);
  await start(page);
}

const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), SAVE);

async function insideViewport(page, selector) {
  const rect = await page.locator(selector).boundingBox();
  const {width, height} = page.viewportSize();
  assert(rect.x >= 0 && rect.y >= 0 && rect.x + rect.width <= width + 1 && rect.y + rect.height <= height + 1,
    selector + ' outside ' + width + 'x' + height);
}

async function checkPrologue(browser, url, start) {
  const context = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, serviceWorkers:'block'});
  const errors = [];
  try {
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await enterShopFixture(page, url, start);
    assert.equal(await page.locator('#time-label').textContent(), '上午');
    assert(await page.locator('#advance').isHidden(), 'morning can be skipped before the shelf');

    await page.waitForSelector('#interact:enabled');
    assert.equal(await page.locator('#interact-label').textContent(), '整理');
    await page.locator('#interact').tap();
    await page.waitForSelector('#tidy[open]');
    await insideViewport(page, '#tidy');
    await page.locator('.good').first().tap();
    assert.equal(await page.locator('#tidy-count').textContent(), '1 / 4');
    assert.equal(await saved(page), null, 'saved before the shelf was finished');
    for (let i = 1; i < 4; i++) await page.locator('.good').nth(i).tap();
    await page.waitForSelector('#tidy.complete');
    assert.deepEqual(await saved(page), {version:1, period:'morning', shelvesTidied:true});
    await page.locator('#tidy-done').tap();
    await page.waitForSelector('#toast:not([hidden])');
    await page.waitForSelector('#interact:disabled');
    console.log('Shelf tidying feedback, completion and save passed');

    for (const label of ['中午', '下午']) {
      await page.locator('#advance').tap();
      assert.equal(await page.locator('#time-label').textContent(), label);
      assert(await page.locator('#cinema').isHidden());
    }
    await page.locator('#advance').tap();
    await page.waitForSelector('#cinema.on');
    await page.waitForFunction(() => document.getElementById('caption').textContent.includes('亮光'));
    assert(await page.locator('#pause').isDisabled() && await page.locator('#advance').isHidden());
    assert.equal((await saved(page)).period, 'dusk');
    await page.setViewportSize({width:844,height:390});
    await insideViewport(page, '#skip');
    await page.locator('#skip').tap();
    await page.waitForSelector('#cinema', {state:'hidden'});
    assert.equal(await page.locator('#time-label').textContent(), '傍晚');
    console.log('Period display and meteor cutscene with skip passed');

    await page.reload();
    await page.waitForSelector('#loading', {state:'hidden'});
    assert.equal(await page.locator('#start').textContent(), '继续');
    await start(page);
    await page.waitForTimeout(1200);
    assert(await page.locator('#cinema').isHidden(), 'meteor replayed after reload');
    assert.equal(await page.locator('#time-label').textContent(), '傍晚');
    await page.locator('#advance').tap();
    await page.waitForTimeout(300);
    assert(await page.locator('#cinema').isHidden());
    assert.equal(await page.locator('#time-label').textContent(), '夜晚');
    assert(await page.locator('#advance').isHidden());
    assert.deepEqual(errors, []);
    console.log('Reloaded dusk keeps the fall without replaying, night ends the day passed');
  } finally {
    await context.close();
  }
}

module.exports = {checkPrologue};
