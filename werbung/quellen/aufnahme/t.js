const { chromium } = require('/opt/node-tools/node_modules/playwright');
(async()=>{const b=await chromium.launch({args:['--force-device-scale-factor=2']});const c=await b.newContext({viewport:{width:540,height:960},deviceScaleFactor:2});const p=await c.newPage();await p.setContent('<b>hi</b>');const s=await c.newCDPSession(p);
const sz=(d)=>{const x=Buffer.from(d,'base64');for(let i=2;i<x.length;){const m=x[i+1],l=x.readUInt16BE(i+2);if(m>=0xC0&&m<=0xC3)return [x.readUInt16BE(i+7),x.readUInt16BE(i+5)];i+=2+l}};
for(const o of [{},{clip:{x:0,y:0,width:540,height:960,scale:1}},{clip:{x:0,y:0,width:540,height:960,scale:2}},{fromSurface:true,captureBeyondViewport:false}]){const r=await s.send('Page.captureScreenshot',Object.assign({format:'jpeg',quality:90},o));console.log(JSON.stringify(o),sz(r.data))}
const r2=await s.send('Page.captureScreenshot',{format:'jpeg',quality:96,optimizeForSpeed:true});console.log('speed',sz(r2.data));
console.log(await p.evaluate(()=>devicePixelRatio));await b.close()})()
