(function(){
  var root=document.documentElement;
  var reduce=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine=window.matchMedia('(hover:hover) and (pointer:fine)').matches;
  if(reduce){root.classList.add('reduce');}

  // tape tracks: repeat content so -50% loops without gaps
  document.querySelectorAll('.tape-track').forEach(function(t){t.innerHTML=t.innerHTML.repeat(3);});

  if(reduce||!window.gsap){ root.classList.add('reduce'); return; }
  gsap.registerPlugin(ScrollTrigger);

  // Lenis smooth scroll synced with ScrollTrigger (desktop wheel only; touch keeps native momentum)
  var lenis=null;
  if(window.Lenis && fine){
    lenis=new Lenis({duration:1.1,easing:function(t){return Math.min(1,1.001-Math.pow(2,-10*t));},smoothWheel:true});
    lenis.on('scroll',ScrollTrigger.update);
    gsap.ticker.add(function(t){lenis.raf(t*1000);});
    gsap.ticker.lagSmoothing(0);
  }
  document.querySelectorAll('a[href^="#"]').forEach(function(a){
    a.addEventListener('click',function(e){
      var el=document.querySelector(a.getAttribute('href')); if(!el) return;
      e.preventDefault(); if(lenis) lenis.scrollTo(el,{offset:-10}); else el.scrollIntoView({behavior:'smooth'});
    });
  });

  // ---- intro ----
  var tl=gsap.timeline({defaults:{ease:'power3.out'}});
  tl.from('.hero-bar',{y:-20,opacity:0,duration:.6})
    .from('.nm1',{yPercent:60,opacity:0,duration:.8},'-=.3')
    .from('.nm2',{yPercent:60,opacity:0,duration:.8},'-=.6')
    .from('.halo-in',{scale:.4,rotate:-30,opacity:0,duration:.9,ease:'back.out(1.5)'},'-=.6')
    .from('.portrait',{y:70,opacity:0,duration:.9},'-=.7')
    .from('.obj',{scale:.2,y:50,opacity:0,rotate:function(i){return i%2?-40:40;},duration:.8,stagger:.08,ease:'back.out(1.8)'},'-=.5')
    .from('.sticker',{scale:0,rotate:-40,duration:.6,stagger:.12,ease:'back.out(2.2)'},'-=.5')
    .from('.social li',{y:16,opacity:0,duration:.4,stagger:.05},'-=.4');

  // ---- idle float on objects (transforms only), started after intro ----
  tl.add(function(){
    document.querySelectorAll('.obj,.sticker').forEach(function(el,i){
      gsap.to(el,{y:'+='+(6+(i%3)*3),rotation:'+='+(i%2?3:-3),duration:2.2+(i%4)*.35,ease:'sine.inOut',yoyo:true,repeat:-1,delay:i*.1});
    });
  });
  gsap.to('.halo-in',{rotate:-1,duration:5,ease:'sine.inOut',yoyo:true,repeat:-1});

  // ---- pointer parallax + tilt (layers use data-depth) ----
  var stage=document.getElementById('stage');
  var layers=[].slice.call(stage.querySelectorAll('[data-depth]')).map(function(el){return {el:el,d:parseFloat(el.dataset.depth)};});
  var qx=layers.map(function(l){return gsap.quickTo(l.el,'x',{duration:.9,ease:'power3.out'});});
  var qy=layers.map(function(l){return gsap.quickTo(l.el,'yPercent',{duration:.9,ease:'power3.out'});});
  function aim(nx,ny){ // nx,ny in -1..1
    layers.forEach(function(l,i){
      qx[i](nx*14*l.d*(stage.offsetWidth/420));
      qy[i](ny*3*l.d);
    });
  }
  if(fine){
    var inStage=false;
    window.addEventListener('pointermove',function(e){
      var r=stage.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight) return;
      aim(((e.clientX-r.left)/r.width-.5)*2,((e.clientY-r.top)/r.height-.5)*2);
    },{passive:true});
  }else if(window.DeviceOrientationEvent){
    // mobile: gentle tilt from device orientation when permitted by browser (Android), otherwise scroll parallax below
    window.addEventListener('deviceorientation',function(e){
      if(e.gamma==null) return; aim(Math.max(-1,Math.min(1,e.gamma/25)),Math.max(-1,Math.min(1,((e.beta||45)-45)/25)));
    },{passive:true});
  }

  // ---- scroll parallax on hero (scrub) ----
  gsap.to('.nm1',{yPercent:-18,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
  gsap.to('.nm2',{yPercent:-10,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
  gsap.to('.halo',{yPercent:12,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});
  gsap.to('.portrait',{yPercent:6,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:.6}});

  // ---- reveals ----
  ScrollTrigger.batch('.rv',{
    start:'top 92%',once:true,
    onEnter:function(b){gsap.fromTo(b,{y:34,opacity:0,rotate:function(i){return i%2?1.2:-1.2;}},{y:0,opacity:1,rotate:0,duration:.8,ease:'power3.out',stagger:.07,overwrite:true,clearProps:'transform'});}
  });

  // tape speed reacts to scroll velocity
  var tapes=document.querySelectorAll('.tape-track');
  ScrollTrigger.create({start:0,end:'max',onUpdate:function(self){
    var v=Math.min(Math.abs(self.getVelocity())/900,4);
    tapes.forEach(function(t){t.style.animationDuration=(26/(1+v))+'s';});
  }});

  // section stickers pop
  gsap.from('.fold',{scale:0,transformOrigin:'100% 0',duration:.7,ease:'back.out(2)',scrollTrigger:{trigger:'.shows',start:'top 80%',once:true}});
  gsap.from('.foot-dog',{y:40,rotate:-12,opacity:0,duration:.8,ease:'back.out(1.8)',scrollTrigger:{trigger:'.foot',start:'top 95%',once:true}});

  window.addEventListener('load',function(){ScrollTrigger.refresh();});
})();
