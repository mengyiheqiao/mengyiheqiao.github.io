// Frame renderer: drives index.html deterministically in GPU-accelerated headless Chrome.
// usage: node render.js --out final.mp4            (full render, muxes track.wav)
//        node render.js --png frames --every 120   (contact-sheet stills)
//        node render.js --out seg.mp4 --start 0 --end 600
const puppeteer = require('puppeteer-core');
const { spawn } = require('child_process');
const fs = require('fs'); const path = require('path');
const args = Object.fromEntries(process.argv.slice(2).map((a,i,arr)=>a.startsWith('--')?[a.slice(2), (arr[i+1]&&!arr[i+1].startsWith('--'))?arr[i+1]:true]:null).filter(Boolean));
const every = +(args.every||1), start = +(args.start||0);
(async () => {
  const browser = await puppeteer.launch({
    executablePath: 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--use-angle=d3d11','--enable-gpu','--ignore-gpu-blocklist','--window-size=1920,1080','--hide-scrollbars','--no-sandbox','--allow-file-access-from-files','--disable-web-security','--font-render-hinting=none'],
  });
  const page = await browser.newPage();
  page.on('console', m => { if(m.type()==='error') console.error('[page]', m.text()); });
  page.on('pageerror', e => console.error('[pageerror]', e.message));
  await page.setViewport({width:1920,height:1080,deviceScaleFactor:1});
  const tl = JSON.parse(fs.readFileSync(path.join(__dirname,'timeline.json'),'utf8'));
  await page.evaluateOnNewDocument(t => { window.TL_DATA = t; }, tl);
  await page.goto(require('url').pathToFileURL(path.join(__dirname,'index.html')).href);
  await page.waitForFunction('window.READY === true || window.ERR', {timeout: 60000});
  const err = await page.evaluate(() => window.ERR); if(err){ console.error(err); process.exit(1); }
  const total = await page.evaluate(() => window.FRAMES);
  const end = Math.min(+(args.end||total), total);
  console.log('frames', total, 'targets', await page.evaluate(() => window.TARGETS), 'range', start, end, 'every', every);
  let ff = null;
  if(args.out){
    const audioOff = start/60;
    const ffargs = ['-y','-hide_banner','-loglevel','warning','-stats','-f','image2pipe','-framerate','60','-i','-'];
    if(!args.noaudio) ffargs.push('-ss', String(audioOff), '-i', path.join(__dirname,'track.wav'));
    ffargs.push('-c:v','libx264','-preset', args.preset||'slow','-crf', args.crf||'15','-pix_fmt','yuv420p','-profile:v','high','-level','4.2','-movflags','+faststart','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709');
    if(!args.noaudio) ffargs.push('-c:a','aac','-b:a','320k','-shortest');
    ffargs.push(args.out);
    ff = spawn('ffmpeg', ffargs, {stdio:['pipe','inherit','inherit']});
  }
  if(args.png) fs.mkdirSync(args.png, {recursive:true});
  const t0 = Date.now(); let captured = 0;
  for(let f=0; f<end; f++){
    const capture = f>=start && ((f-start)%every===0);
    await page.evaluate(async (f, c) => { renderFrame(f, c); if(c) await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))); }, f, capture);
    if(!capture) continue;
    const buf = await page.screenshot({type:'png', optimizeForSpeed:true});
    captured++;
    if(ff){ if(!ff.stdin.write(buf)) await new Promise(r=>ff.stdin.once('drain', r)); }
    if(args.png) fs.writeFileSync(path.join(args.png, String(f).padStart(5,'0')+'.png'), buf);
    if(captured%60===0){ const el=(Date.now()-t0)/1000; console.log(`frame ${f}/${end}  ${captured} captured  ${(captured/el).toFixed(1)} fps  eta ${((end-f)/((f-start+1)/el)/60).toFixed(1)} min`); }
  }
  if(ff){ ff.stdin.end(); await new Promise(r=>ff.on('close', r)); }
  console.log('done', captured, 'frames in', ((Date.now()-t0)/1000).toFixed(1), 's');
  await browser.close();
})().catch(e=>{ console.error(e); process.exit(1); });
