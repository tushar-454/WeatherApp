// Optional browser integration checks. Install/use Playwright outside the app runtime.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const baseUrl=process.env.WEATHER_UI_URL || 'http://localhost:8087';
const artifacts=process.env.WEATHER_UI_ARTIFACT_DIR || '/tmp/weather-ui';
fs.mkdirSync(artifacts,{recursive:true});
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
(async()=>{
 const {forecast,dhaka,tokyo}=await import(pathToFileURL(path.join(__dirname,'fixtures/weather.mjs')).href);
 const browser=await chromium.launch({headless:true,...(process.env.BROWSER_EXECUTABLE_PATH ? {executablePath:process.env.BROWSER_EXECUTABLE_PATH} : {}),args:['--no-sandbox']});
 const context=await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:1});
 const page=await context.newPage(); const errors=[]; page.on('pageerror',e=>errors.push(e.message));
 page.on('console',message=>{if(message.type()==='error' && !message.text().startsWith('Failed to load resource:'))errors.push(message.text());});
 let weatherCalls=0, searchCalls=0, weatherPending=[],searchPending=[],offline=false;
 await page.route('https://geocoding-api.open-meteo.com/**',async route=>{searchCalls++;searchPending.push(route);});
 await page.route('https://api.open-meteo.com/**',async route=>{weatherCalls++;if(offline)await route.fulfill({status:400,json:{error:true}});else weatherPending.push(route);});
 const waitUntil=async predicate=>{for(let i=0;i<300&&!predicate();i++)await delay(50);assert.ok(predicate(),'timed out waiting for request');};
 const fulfillSearch=async(location)=>{await waitUntil(()=>searchPending.length>0);const route=searchPending.shift();await route.fulfill({json:route.request().url().includes('/v1/get?')?location:{results:location?[location]:[]}});};
 const fulfillWeather=async()=>{await waitUntil(()=>weatherPending.length>0);await weatherPending.shift().fulfill({json:forecast()});};
 await page.goto(baseUrl,{waitUntil:'networkidle',timeout:120000});
 await page.getByText("You don't have any favorite locations yet.").waitFor();
 const input=page.getByRole('textbox',{name:'Search for a city or postal code'}); const initialInput=await input.locator('..').boundingBox();
 await input.pressSequentially('Dha', {delay:40}); assert.equal(searchCalls,0); await waitUntil(()=>searchCalls===1);
 const skeleton=await page.getByLabel('Searching locations').first().boundingBox(); assert.equal(skeleton.height,112);
 assert.deepEqual(await input.locator('..').boundingBox(),initialInput);
 await fulfillSearch(dhaka); await input.fill(' DHA '); await delay(300); assert.equal(searchCalls,1); const result=page.getByTestId(`search-result-${dhaka.id}`);await result.waitFor();assert.equal((await result.boundingBox()).height,112);
 assert.deepEqual(await input.locator('..').boundingBox(),initialInput); assert.equal(await result.getByText(/°/).count(),0);
 await result.click();await waitUntil(()=>weatherCalls===1);
 await page.getByRole('button',{name:'Add Dhaka to favorites',exact:true}).click();
 await page.getByRole('button',{name:'Remove Dhaka from favorites',exact:true}).click();
 await page.getByRole('button',{name:'Add Dhaka to favorites',exact:true}).click();
 const panels=['forecast-header','hourly-panel','weekly-panel','info-FEELS LIKE','info-HUMIDITY'];const before={};
 for(const id of panels)before[id]=await page.getByTestId(id).boundingBox();
 await page.screenshot({path:path.join(artifacts,'weather-details-loading.png')});
 await fulfillWeather();await page.getByLabel('28°C',{exact:true}).first().waitFor();
 for(const id of panels){const after=await page.getByTestId(id).boundingBox();assert.equal(after.height,before[id].height,`${id} height`);assert.equal(after.y,before[id].y,`${id} y`);}
 assert.equal(await page.getByRole('button',{name:'Remove Dhaka from favorites',exact:true}).count(),1);
 await page.screenshot({path:path.join(artifacts,'weather-details-loaded.png')});
 await page.getByRole('button',{name:'Back to weather locations'}).click();
 await input.fill('');const favorite=page.getByTestId(`favorite-card-${dhaka.id}`);await favorite.waitFor();assert.equal((await favorite.boundingBox()).height,112);assert.equal(weatherCalls,1);
 await delay(500);await page.screenshot({path:path.join(artifacts,'weather-favorite.png')});
 // Unit changes preserve cards and cached forecasts, and persist without a weather request.
 const favoriteBox=await favorite.boundingBox(); const stableInput=await input.boundingBox();
 await page.getByRole('button',{name:'Temperature units',exact:true}).click();
 await page.getByRole('menuitem',{name:'Celsius (°C)',exact:true}).waitFor();
 await page.screenshot({path:path.join(artifacts,'weather-menu.png')});
 await page.getByRole('menuitem',{name:'Fahrenheit (°F)',exact:true}).click();
 await page.getByLabel('82°F',{exact:true}).waitFor(); assert.equal(weatherCalls,1);
 assert.deepEqual(await favorite.boundingBox(),favoriteBox); assert.deepEqual(await input.boundingBox(),stableInput);
 assert.equal(await page.getByRole('menuitem').count(),0);
 await favorite.click(); await page.getByTestId('forecast-header').getByLabel('82°F',{exact:true}).waitFor();
 const weekly=page.getByTestId('weekly-panel');
 const fahrenheitBars=await weekly.locator('[style*="linear-gradient"]').evaluateAll(nodes=>nodes.map(n=>({left:n.style.left,width:n.style.width})));
 assert.equal(fahrenheitBars.length,7);
 for(const id of ['hourly-panel','weekly-panel','info-FEELS LIKE']) {
  assert.equal(await page.getByTestId(id).getByText('°C',{exact:true}).count(),0);
  assert.ok(await page.getByTestId(id).getByText('°F',{exact:true}).count()>0);
 }
 await page.screenshot({path:path.join(artifacts,'weather-details-fahrenheit.png')});
 await page.getByRole('button',{name:'Back to weather locations'}).click();
 await page.getByRole('button',{name:'Temperature units',exact:true}).click();
 await page.getByRole('button',{name:'Dismiss temperature menu',exact:true}).click({position:{x:20,y:200}});
 assert.equal(await page.getByRole('menuitem').count(),0);
 await page.getByRole('button',{name:'Temperature units',exact:true}).click();
 await page.getByRole('menuitem',{name:'Celsius (°C)',exact:true}).click();
 await favorite.click(); await page.getByTestId('forecast-header').getByLabel('28°C',{exact:true}).waitFor();
 const celsiusBars=await weekly.locator('[style*="linear-gradient"]').evaluateAll(nodes=>nodes.map(n=>({left:n.style.left,width:n.style.width})));
 assert.deepEqual(celsiusBars,fahrenheitBars); assert.equal(weatherCalls,1);
 await page.getByRole('button',{name:'Back to weather locations'}).click();
 await page.getByRole('button',{name:'Temperature units',exact:true}).click();
 await page.getByRole('menuitem',{name:'Fahrenheit (°F)',exact:true}).click();
 await page.waitForFunction(()=>localStorage.getItem('weather.temperatureUnit.v1')==='fahrenheit');
 offline=true;await page.reload({waitUntil:'networkidle'});await page.getByTestId(`favorite-card-${dhaka.id}`).waitFor();await page.getByText('Saved weather · Retry').waitFor();assert.ok((await page.locator('body').innerText()).includes('82'));
 await page.screenshot({path:path.join(artifacts,'weather-offline.png')});
 offline=false;await page.getByRole('button',{name:'Retry weather for Dhaka',exact:true}).click();await waitUntil(()=>weatherPending.length>0);
 assert.equal(new URL(page.url()).pathname,'/');assert.ok((await page.locator('body').innerText()).includes('82'));await fulfillWeather();
 await page.getByRole('button',{name:'Retry weather for Dhaka',exact:true}).waitFor({state:'detached'});
 // A full cold start without forecast cache keeps the same card dimensions.
 await page.evaluate(()=>localStorage.removeItem('weather.forecasts.v1'));offline=false;
 await page.reload({waitUntil:'domcontentloaded'});await waitUntil(()=>weatherPending.length>0);
 const cold=page.getByTestId(`favorite-card-${dhaka.id}`);await cold.waitFor();const coldBox=await cold.boundingBox();assert.equal(coldBox.height,112);
 assert.equal(await page.getByText("You don't have any favorite locations yet.").count(),0);
 const coldInput=await page.getByRole('textbox').boundingBox();await fulfillWeather();await page.getByLabel('82°F',{exact:true}).first().waitFor();assert.deepEqual(await cold.boundingBox(),coldBox);assert.deepEqual(await page.getByRole('textbox').boundingBox(),coldInput);
 // Search race: old results stay in place while loading, then only the newest query wins.
 await page.getByRole('textbox').fill('Lon');await waitUntil(()=>searchPending.length>0);const old=searchPending.shift();
 await page.getByRole('textbox').fill('Tokyo');await waitUntil(()=>searchPending.length>0);const latest=searchPending.shift();await latest.fulfill({json:{results:[tokyo]}});await page.getByTestId(`search-result-${tokyo.id}`).waitFor();try{await old.fulfill({json:{results:[dhaka]}});}catch{}
 await delay(100);assert.equal(await page.getByTestId(`search-result-${dhaka.id}`).count(),0);
 // Unknown ID-only navigation resolves metadata independently of search state.
 await page.goto(`${baseUrl}/weather/1850147`,{waitUntil:'domcontentloaded'});await fulfillSearch(tokyo);await waitUntil(()=>weatherPending.some(r=>new URL(r.request().url()).searchParams.get('latitude')===String(tokyo.latitude)));await page.getByRole('heading',{name:'Tokyo',exact:true}).waitFor();
 const tokyoRequest=weatherPending.findIndex(r=>new URL(r.request().url()).searchParams.get('latitude')===String(tokyo.latitude));await weatherPending.splice(tokyoRequest,1)[0].fulfill({status:400,json:{error:true}});await page.getByText('Weather unavailable',{exact:true}).waitFor();
 await page.getByRole('button',{name:'Add Tokyo to favorites',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Remove Tokyo from favorites',exact:true}).count(),1);
 assert.deepEqual(errors,[]);
 console.log('PASS: Celsius default, all Fahrenheit displays, persisted preference, unchanged range proportions and zero unit-switch weather requests; menu selection/outside dismiss; rapid typing debounced;  search and favorite cards remain 112px; input position remains stable; details header, hourly, weekly and info panels keep their dimensions; heart works during loading and failure; warm cache deduplicates requests; offline restart retains cached weather; cold startup preserves Favorites; newest search wins; ID-only links resolve. No page errors or unexpected console errors.');
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1);});
