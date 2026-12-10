import { chromium } from 'playwright';
const b = await chromium.launch({ channel:'chrome', args:['--use-angle=d3d11','--enable-gpu'] });
const p = await (await b.newContext({viewport:{width:1440,height:900}})).newPage();
const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.addInitScript(()=>{ window.__pad={connected:true,id:'Xbox 360 Controller (STANDARD GAMEPAD Vendor: 3537 Product: 1010)',index:0,mapping:'standard',axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,touched:false,value:0})),vibrationActuator:{playEffect:(t,o)=>{window.__rumbles=(window.__rumbles||0)+1;return Promise.resolve()}},timestamp:0};
  navigator.getGamepads=()=>[window.__pad,null,null,null]; setTimeout(()=>window.dispatchEvent(Object.assign(new Event('gamepadconnected'),{gamepad:window.__pad})),1200)});
await p.goto('http://localhost:5174/byd/?nosplash=1'); await p.waitForFunction('window.__byd&&window.__byd.ready');
await p.evaluate(()=>window.__byd.select('seagull')); await p.waitForTimeout(1500); await p.evaluate(()=>window.__byd.go('drive')); await p.waitForTimeout(500);
await p.evaluate(()=>{const g=window.__pad; g.buttons[7]={pressed:true,touched:true,value:.8}; g.axes[0]=.6; g.axes[2]=-.5});
await p.waitForTimeout(2500);
console.log(await p.evaluate(()=>({st:window.__byd.input.state,src:window.__byd.input.source,spd:window.__byd.drive.hud.speed,steer:window.__byd.drive.S.steer,yaw:window.__byd.drive.S.yaw,chip:document.querySelector('#d-pad').textContent,conn:document.querySelector('#d-conn').className})));
// X troca câmera, Y farol, LB cor
await p.evaluate(()=>{window.__pad.buttons[2]={pressed:true,value:1}}); await p.waitForTimeout(100); await p.evaluate(()=>{window.__pad.buttons[2]={pressed:false,value:0}; window.__pad.buttons[5]={pressed:true,value:1}}); await p.waitForTimeout(100);
await p.evaluate(()=>{window.__pad.buttons[5]={pressed:false,value:0}});
console.log(await p.evaluate(()=>({cam:window.__byd.drive.camMode,color:window.__byd.S.color,rumbles:window.__rumbles})));
await p.evaluate(()=>{window.__pad.buttons[9]={pressed:true,value:1}}); await p.waitForTimeout(200);
console.log('mode', await p.evaluate(()=>document.body.className)); console.log(errs.join('\n')||'sem erros'); await b.close();
