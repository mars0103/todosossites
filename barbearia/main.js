(function(){
'use strict';
var $ = function(s,c){return (c||document).querySelector(s)};
var $$ = function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};
var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
var fine = window.matchMedia('(hover:hover) and (pointer:fine)').matches;
var narrow = function(){return window.innerWidth <= 760};
gsap.registerPlugin(ScrollTrigger);

/* ---------- Lenis ---------- */
var lenis = null;
if(window.Lenis && !reduce){
  lenis = new Lenis({lerp:.1, smoothWheel:true});
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(function(t){ lenis.raf(t*1000); });
  gsap.ticker.lagSmoothing(0);
}
function goTo(target){
  if(lenis) lenis.scrollTo(target,{duration:1.6,easing:function(t){return 1-Math.pow(1-t,4)}});
  else { var el = typeof target==='string'?$(target):target; if(el) el.scrollIntoView({behavior:reduce?'auto':'smooth'}); }
}
$$('a[href^="#"]').forEach(function(a){
  a.addEventListener('click',function(e){
    var h=a.getAttribute('href'); if(h.length<2){ if(h==='#'){e.preventDefault();} return; }
    var t=$(h); if(!t) return; e.preventDefault(); closeMenu(); goTo(h==='#top'?0:t);
  });
});

/* ---------- menu ---------- */
var burger=$('#burger'), menu=$('#menu');
function closeMenu(){ burger.setAttribute('aria-expanded','false'); menu.classList.remove('on'); if(lenis) lenis.start(); }
burger.addEventListener('click',function(){
  var open = burger.getAttribute('aria-expanded')!=='true';
  burger.setAttribute('aria-expanded',open); menu.classList.toggle('on',open);
  if(lenis){ open?lenis.stop():lenis.start(); }
});

/* ---------- cursor ---------- */
var cur=$('#cur');
if(fine && !reduce){
  document.body.classList.add('has-cur');
  var cx=gsap.quickTo(cur,'x',{duration:.35,ease:'power3.out'}), cy=gsap.quickTo(cur,'y',{duration:.35,ease:'power3.out'});
  var lab=$('span',cur);
  window.addEventListener('pointermove',function(e){ cx(e.clientX); cy(e.clientY); },{passive:true});
  document.addEventListener('pointerover',function(e){
    var t=e.target.closest && e.target.closest('[data-cursor]');
    if(t){ lab.textContent=t.getAttribute('data-cursor'); cur.classList.add('on'); }
    else cur.classList.remove('on');
  });
  document.addEventListener('pointerleave',function(){cur.classList.remove('on')});
  /* magnetic */
  $$('.mag').forEach(function(m){
    var mx=gsap.quickTo(m,'x',{duration:.5,ease:'power3.out'}), my=gsap.quickTo(m,'y',{duration:.5,ease:'power3.out'});
    m.addEventListener('pointermove',function(e){
      var r=m.getBoundingClientRect();
      mx((e.clientX-(r.left+r.width/2))*.25); my((e.clientY-(r.top+r.height/2))*.35);
    });
    m.addEventListener('pointerleave',function(){mx(0);my(0)});
  });
}

/* ---------- preloader + intro ---------- */
var pre=$('#pre'), preN=$('#preN'), preBar=$('#preBar');
var heroEls = {
  barber:$('.w-barber .in'), shop:$('.w-shop .in'), man:$('.man'),
  sides:$$('.side'), about:$('.about'), book:$('.book'), hint:$('.scrollhint'), nav:$('#nav'), rect:$('.w-barber .ln')
};
function introSet(){
  gsap.set([heroEls.barber,heroEls.shop],{yPercent:112});
  gsap.set(heroEls.man,{clipPath:'inset(100% 0% 0% 0%)'});
  gsap.set(heroEls.sides,{clipPath:'inset(0% 0% 100% 0%)'});
  gsap.set([heroEls.about,heroEls.book,heroEls.hint],{autoAlpha:0});
  gsap.set(heroEls.nav,{autoAlpha:0,y:-16});
  gsap.set(heroEls.rect,{clipPath:'inset(0% 100% 0% 0%)'});
}
function intro(){
  document.body.classList.remove('is-loading');
  var tl=gsap.timeline({defaults:{ease:'expo.out'}});
  tl.to(heroEls.rect,{clipPath:'inset(0% 0% 0% 0%)',duration:1.1},0)
    .to(heroEls.barber,{yPercent:0,duration:1.3},.15)
    .to(heroEls.man,{clipPath:'inset(0% 0% 0% 0%)',duration:1.5},.25)
    .to(heroEls.shop,{yPercent:0,duration:1.3},.55)
    .to(heroEls.sides,{clipPath:'inset(0% 0% 0% 0%)',duration:1.1,stagger:.12},.8)
    .to([heroEls.about,heroEls.book,heroEls.hint],{autoAlpha:1,duration:.9,stagger:.1},1.0)
    .to(heroEls.nav,{autoAlpha:1,y:0,duration:.9},.9);
  tl.add(function(){ gsap.set([heroEls.man,heroEls.sides,heroEls.rect],{clearProps:'clipPath'}); ScrollTrigger.refresh(); });
}
if(reduce){
  document.body.classList.remove('is-loading'); pre.parentNode.removeChild(pre);
} else {
  introSet();
  var counter={v:0};
  var imgReady = new Promise(function(r){ var im=heroEls.man; if(im.complete) r(); else { im.addEventListener('load',r); im.addEventListener('error',r); } });
  var fontsReady = (document.fonts && document.fonts.ready) ? document.fonts.ready : Promise.resolve();
  var assets = Promise.race([Promise.all([imgReady,fontsReady]), new Promise(function(r){setTimeout(r,3000)})]);
  var tw = gsap.to(counter,{v:100,duration:1.6,ease:'power2.inOut',paused:true,onUpdate:function(){
    var n=Math.round(counter.v); preN.textContent=('00'+n).slice(-3).replace(/^0+(?=\d)/,function(m){return m}); gsap.set(preBar,{scaleX:counter.v/100});
  },onComplete:function(){
    gsap.to(pre,{clipPath:'inset(0 0 100% 0)',duration:.95,ease:'expo.inOut',onStart:intro,onComplete:function(){pre.style.display='none'}});
  }});
  pre.style.clipPath='inset(0 0 0% 0)';
  assets.then(function(){ tw.play(); });
}

/* ---------- hero parallax por mouse ---------- */
(function(){
  var layers=$$('#stage [data-depth]');
  var fns=layers.map(function(l){ return {d:parseFloat(l.dataset.depth), x:gsap.quickTo(l,'x',{duration:1.3,ease:'power3.out'}), y:gsap.quickTo(l,'y',{duration:1.3,ease:'power3.out'})}; });
  if(fine && !reduce){
    var raf=0, nx=0, ny=0;
    window.addEventListener('pointermove',function(e){
      nx=(e.clientX/window.innerWidth-.5)*2; ny=(e.clientY/window.innerHeight-.5)*2;
      if(raf||window.scrollY>window.innerHeight) return;
      raf=requestAnimationFrame(function(){ raf=0; fns.forEach(function(f){ f.x(-nx*f.d*16); f.y(-ny*f.d*9); }); });
    },{passive:true});
  }
  gsap.to('#stage',{yPercent:14,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
  gsap.to('.man',{scale:1.06,transformOrigin:'50% 100%',ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});
})();

/* ---------- manifesto ---------- */
(function(){
  var el=$('#mtext'), txt=el.textContent.trim(); el.setAttribute('aria-label',txt);
  var hot=['ninguém','navalha','toalha'];
  el.innerHTML = txt.split(/\s+/).map(function(w){
    var k=w.toLowerCase().replace(/[^a-zà-ú]/g,'');
    return '<span class="w'+(hot.indexOf(k)>-1?' o':'')+'" aria-hidden="true">'+w+'</span>';
  }).join(' ');
  var ws=$$('.w',el);
  gsap.to(ws,{opacity:1,stagger:.08,ease:'none',scrollTrigger:{trigger:el,start:'top 82%',end:'bottom 45%',scrub:.5}});
})();

/* ---------- processo pinned + WebGL ---------- */
(function(){
  var sec=$('#processo'), steps=$$('.step',sec), pc=$('#pc'), fig=$('#fig'), bar=$('#procBar'), razor=$('#razor'), frame=$('#frame');
  var gl=window.CassGL, cur=-1;
  function seg(p){ // plateaus + transicoes
    function sm(a,b,x){ x=Math.min(1,Math.max(0,(x-a)/(b-a))); return x*x*(3-2*x); }
    return sm(.2,.45,p)+sm(.65,.9,p);
  }
  function show(i){
    if(i===cur) return;
    if(cur>-1){
      var o=steps[cur];
      gsap.to($('.mask>span',o),{yPercent:-105,duration:.6,ease:'power3.in',overwrite:true});
      gsap.to($('p',o),{autoAlpha:0,y:-10,duration:.3,overwrite:true});
    }
    cur=i; var s=steps[i];
    gsap.fromTo($('.mask>span',s),{yPercent:105},{yPercent:0,duration:1,ease:'expo.out',delay:.35,overwrite:true});
    gsap.fromTo($('p',s),{autoAlpha:0,y:16},{autoAlpha:1,y:0,duration:.8,ease:'power3.out',delay:.55,overwrite:true});
    pc.textContent='0'+(i+1); fig.textContent='0'+(i+1);
  }
  gsap.set($$('.mask>span',sec),{yPercent:105}); show(0);
  ScrollTrigger.create({
    trigger:'.proc-pin', start:'top top', end:'+=320%', pin:true, scrub:true, anticipatePin:1,
    onUpdate:function(self){
      var p=self.progress, g=seg(p);
      if(gl) gl.set(g);
      show(p<.325?0:(p<.775?1:2));
      gsap.set(bar,{scaleX:p});
      var f=g%1, inT=(g>.02&&g<.98)||(g>1.02&&g<1.98);
      var ff = g<1?g:g-1;
      razor.style.opacity = inT?1:0;
      razor.style.left = (ff*100)+'%';
    },
    onToggle:function(self){ if(gl){ self.isActive?gl.start():gl.stop(); } }
  });
})();

/* ---------- serviços scroll horizontal ---------- */
(function(){
  var track=$('#strack'), prog=$('#sprog');
  function dist(){ return Math.max(0,track.scrollWidth - window.innerWidth + 0); }
  gsap.to(track,{x:function(){return -dist()},ease:'none',scrollTrigger:{
    trigger:'.serv-pin',start:'top top',end:function(){return '+='+(dist()+window.innerHeight*.4)},pin:true,scrub:.6,invalidateOnRefresh:true,anticipatePin:1,
    onUpdate:function(s){ gsap.set(prog,{scaleX:s.progress}); }
  }});
  gsap.from('.serv-head > *',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.12,scrollTrigger:{trigger:'.serv',start:'top 70%'}});
})();

/* ---------- marquee ---------- */
(function(){
  var rows=$$('.mt'), tws=[];
  rows.forEach(function(r,i){
    var t=gsap.fromTo(r,{xPercent:i?-50:0},{xPercent:i?0:-50,ease:'none',duration:i?46:38,repeat:-1,paused:true});
    if(reduce) t.pause(); tws.push(t);
  });
  var boost=0, vis=false;
  function tick(){ boost*=.93; tws.forEach(function(t){ t.timeScale(1+boost); }); }
  ScrollTrigger.create({trigger:'.marq',start:'top bottom',end:'bottom top',
    onToggle:function(s){ vis=s.isActive; if(reduce) return; if(vis){ tws.forEach(function(t){t.play()}); gsap.ticker.add(tick); } else { tws.forEach(function(t){t.pause()}); gsap.ticker.remove(tick); } },
    onUpdate:function(s){ boost=Math.max(boost,Math.min(Math.abs(s.getVelocity())/700,4)); }});
})();

/* ---------- galeria ---------- */
(function(){
  var gs=$$('.g');
  gs.forEach(function(g){ gsap.set($('.gi',g),{clipPath:'inset(100% 0% 0% 0%)'}); });
  ScrollTrigger.batch(gs,{start:'top 88%',once:true,onEnter:function(b){
    gsap.to(b.map(function(g){return $('.gi',g)}),{clipPath:'inset(0% 0% 0% 0%)',duration:1.3,ease:'expo.out',stagger:.12});
  }});
  gsap.from('.gal .sec-head > *',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.12,scrollTrigger:{trigger:'.gal .sec-head',start:'top 85%'}});
  // liquid: um filtro por imagem, ativo so durante o hover
  var defs=$('svg defs'), ns='http://www.w3.org/2000/svg';
  if(!reduce) gs.forEach(function(g,i){
    var img=$('img',g), id='liq'+i;
    var f=document.createElementNS(ns,'filter'); f.setAttribute('id',id); f.setAttribute('x','0'); f.setAttribute('y','0'); f.setAttribute('width','100%'); f.setAttribute('height','100%');
    f.innerHTML='<feTurbulence type="fractalNoise" baseFrequency="0.008 0.016" numOctaves="2" seed="'+(i+3)+'" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G"/>';
    defs.appendChild(f);
    var d=f.querySelector('feDisplacementMap'), t=f.querySelector('feTurbulence'), o={s:0}, tw;
    var base='grayscale(1) contrast(1.08)';
    img.style.filter=base;
    g.addEventListener('pointerenter',function(){
      img.style.filter='url(#'+id+') '+base;
      if(tw) tw.kill();
      tw=gsap.timeline({onComplete:function(){ img.style.filter=base; }});
      tw.to(o,{s:70,duration:.35,ease:'power2.out',onUpdate:ap}).to(o,{s:0,duration:1.1,ease:'power3.out',onUpdate:ap});
    });
    function ap(){ d.setAttribute('scale',o.s.toFixed(1)); }
  });
})();

/* ---------- equipe ---------- */
(function(){
  var ts=$$('.t');
  gsap.set(ts,{y:60,opacity:0});
  ScrollTrigger.batch(ts,{start:'top 90%',once:true,onEnter:function(b){ gsap.to(b,{y:0,opacity:1,duration:1.1,ease:'power3.out',stagger:.12}); }});
  gsap.from('.team .sec-head > *',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.12,scrollTrigger:{trigger:'.team .sec-head',start:'top 85%'}});
})();

/* ---------- unidade ---------- */
(function(){
  $$('.stats b').forEach(function(b){
    var n=+b.dataset.n, suf=b.dataset.s; if(suf) b.setAttribute('data-suffix',' '+suf);
    var o={v:0};
    ScrollTrigger.create({trigger:b,start:'top 90%',once:true,onEnter:function(){
      gsap.to(o,{v:n,duration:1.8,ease:'power3.out',onUpdate:function(){ b.firstChild.nodeValue=Math.round(o.v); }});
    }});
  });
  gsap.fromTo('.pr-photo img',{yPercent:-8},{yPercent:0,ease:'none',scrollTrigger:{trigger:'.pr-photo',start:'top bottom',end:'bottom top',scrub:true}});
  gsap.from('.pr-photo',{clipPath:'inset(100% 0 0 0)',duration:1.4,ease:'expo.out',scrollTrigger:{trigger:'.pr-photo',start:'top 85%'}});
  gsap.from('.pl > *',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.1,scrollTrigger:{trigger:'.pl',start:'top 80%'}});
})();

/* ---------- agendamento ---------- */
(function(){
  var bk=$('#bk'), panels=$$('.bk-panel',bk), stepsEl=$$('#bkSteps li'), bar=$('#bkBar'), next=$('#bkNext'), back=$('#bkBack'), sumT=$('#sumT');
  var st={i:0, svc:null, pr:null, bar:null, day:null, dayLbl:'', time:null};
  var WD=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  // dias
  var days=$('#days'), times=$('#times'), list=[];
  var d=new Date(); d.setHours(0,0,0,0);
  while(list.length<7){ d.setDate(d.getDate()+1); var w=d.getDay(); if(w===0||w===1) continue; list.push(new Date(d)); }
  list.forEach(function(dt,i){
    var b=document.createElement('button'); b.type='button';
    b.innerHTML='<small>'+WD[dt.getDay()]+'</small><b>'+('0'+dt.getDate()).slice(-2)+'</b>';
    b.setAttribute('aria-label',WD[dt.getDay()]+', dia '+dt.getDate());
    b.addEventListener('click',function(){ $$('button',days).forEach(function(x){x.classList.remove('sel')}); b.classList.add('sel'); st.day=i; st.dayLbl=WD[dt.getDay()]+' '+('0'+dt.getDate()).slice(-2)+'/'+('0'+(dt.getMonth()+1)).slice(-2); st.time=null; buildTimes(); update(); });
    days.appendChild(b);
  });
  function hash(s){ var h=0; for(var i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))|0; } return Math.abs(h); }
  function buildTimes(){
    times.innerHTML='';
    if(st.day===null){ times.innerHTML='<p style="color:var(--mute);font-size:15px">Escolha um dia para ver os horários.</p>'; return; }
    for(var m=10*60;m<=19*60+30;m+=30){
      var lbl=('0'+Math.floor(m/60)).slice(-2)+':'+(m%60?'30':'00');
      var b=document.createElement('button'); b.type='button'; b.textContent=lbl;
      if(hash(st.day+'|'+st.bar+'|'+lbl)%5===0) b.disabled=true;
      b.addEventListener('click',function(){ $$('button',times).forEach(function(x){x.classList.remove('sel')}); this.classList.add('sel'); st.time=this.textContent; update(); });
      if(st.time===lbl) b.classList.add('sel');
      times.appendChild(b);
    }
  }
  buildTimes();
  $$('.opts',bk).forEach(function(o){
    $$('button',o).forEach(function(b){
      b.addEventListener('click',function(){
        $$('button',o).forEach(function(x){x.classList.remove('sel')}); b.classList.add('sel');
        if(o.dataset.key==='svc'){ st.svc=b.dataset.v; st.pr=b.dataset.pr; }
        else { st.bar=b.dataset.v; st.time=null; buildTimes(); }
        update();
      });
    });
  });
  function valid(){
    if(st.i===0) return !!st.svc;
    if(st.i===1) return !!st.bar;
    if(st.i===2) return st.day!==null && !!st.time;
    return true;
  }
  function update(){
    var parts=[]; if(st.svc) parts.push(st.svc+' (R$ '+st.pr+')'); if(st.bar) parts.push(st.bar); if(st.time) parts.push(st.dayLbl+' às '+st.time);
    sumT.textContent = parts.length?parts.join('  |  '):'Escolha um serviço para começar';
    next.disabled=!valid();
    next.firstChild.nodeValue = st.i===3?'Confirmar ':'Continuar ';
    back.classList.toggle('on',st.i>0 && st.i<4);
  }
  function go(n){
    var from=panels[st.i]; st.i=n;
    from.classList.remove('on'); var to=panels[n]; to.classList.add('on');
    gsap.fromTo(to,{opacity:0,y:24},{opacity:1,y:0,duration:.7,ease:'power3.out'});
    gsap.fromTo($$('.opts button, .days button, .bk-form label',to),{opacity:0,y:18},{opacity:1,y:0,duration:.6,ease:'power3.out',stagger:.05,delay:.05,clearProps:'opacity,transform'});
    stepsEl.forEach(function(s,i){ s.classList.toggle('on',i===n); s.classList.toggle('done',i<n); });
    bar.style.width=Math.min(100,(n+1)*25)+'%';
    update();
  }
  next.addEventListener('click',function(){
    if(st.i<3){ go(st.i+1); return; }
    var name=$('#fName').value.trim(), tel=$('#fTel').value.replace(/\D/g,''), err=$('#bkErr');
    if(name.length<2){ err.textContent='Diga seu nome para a gente te chamar.'; $('#fName').focus(); return; }
    if(tel.length<10){ err.textContent='Confira o WhatsApp com DDD.'; $('#fTel').focus(); return; }
    err.textContent='';
    $('#doneT').textContent='Tudo certo, '+name.split(' ')[0]+'.';
    $('#doneP').textContent=st.svc+' com '+st.bar+', '+st.dayLbl+' às '+st.time+'. Você recebe a confirmação no WhatsApp em instantes.';
    bk.classList.add('finished'); go(4);
  });
  back.addEventListener('click',function(){ if(st.i>0) go(st.i-1); });
  update();
  gsap.from('.book-sec .sec-head > *',{y:40,opacity:0,duration:1,ease:'power3.out',stagger:.12,scrollTrigger:{trigger:'.book-sec .sec-head',start:'top 85%'}});
  gsap.from(bk,{y:60,opacity:0,duration:1.1,ease:'power3.out',scrollTrigger:{trigger:bk,start:'top 90%'}});
})();

/* ---------- footer ---------- */
gsap.from('.fbig span',{yPercent:60,opacity:0,duration:1.4,ease:'expo.out',scrollTrigger:{trigger:'.fbig',start:'top 95%'}});

window.addEventListener('load',function(){ ScrollTrigger.refresh(); });
})();
