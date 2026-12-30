const ICON="<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'><clipPath id='c'><rect width='64' height='64' rx='15'/></clipPath><g clip-path='url(#c)'><rect width='64' height='64' fill='#2b2550'/><g transform='translate(0 DY)'><circle cx='32' cy='30' r='21' fill='#ffd84d'/><!--eyes--></g><path d='M0 45C12 37 24 50 38 45S56 39 64 43V64H0Z' fill='#f3e3c3'/><path d='M0 55C16 49 30 60 46 54S60 52 64 53V64H0Z' fill='#dcc190'/></g></svg>";
/* The gate. Everything behind it is compressed and encrypted (AES-GCM, key from the PIN by PBKDF2). There is no PIN in here to find:
   a PIN is right if it decrypts the page. Four digits can still be guessed by a patient machine, so this is privacy, not a vault. */
(()=>{const $=(q,r=document)=>r.querySelector(q),$$=q=>[...document.querySelectorAll(q)],calm=matchMedia('(prefers-reduced-motion:reduce)').matches,root=document.documentElement,l=$('#lock');
 root.classList.toggle('dark',(localStorage.getItem('theme')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':''))=='dark');
 // tab icon: an idea in the sand. Asleep while the page is locked or out of sight, awake when you are here
 let awake=false;const face=()=>{const up=awake&&!document.hidden,e=up?"<ellipse cx='24' cy='27' rx='4.2' ry='5.8'/><ellipse cx='40' cy='27' rx='4.2' ry='5.8'/>":"<path d='M18.5 29q5 5 10 0M35.5 29q5 5 10 0' fill='none' stroke='#17181a' stroke-width='3.6' stroke-linecap='round'/>";
  $('link[rel=icon]').href='data:image/svg+xml,'+encodeURIComponent(ICON.replace('<!--eyes-->',e).replaceAll('DY',up?0:7))};document.addEventListener('visibilitychange',face);
 const bytes=b=>Uint8Array.from(atob(b),c=>c.charCodeAt(0)),box=$('#box').textContent.trim().split('.'),b64=u=>btoa(String.fromCharCode(...new Uint8Array(u)));
 const derive=async pin=>crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes(box[0]),iterations:+box[1]},await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']),256);
 // rejects when the key is wrong
 async function enter(key,fresh){const k=await crypto.subtle.importKey('raw',key,'AES-GCM',false,['decrypt']),z=await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(box[2])},k,bytes(box[3])),js=await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  sessionStorage.setItem('k',b64(key));awake=true;face();window.freshly=fresh;const s=document.createElement('script');s.textContent=js;document.body.append(s);s.remove()}
 const cells=n=>$$('.pin i').forEach((c,i)=>{c.classList.toggle('on',i<n);c.classList.toggle('at',i==Math.min(n,3))});
 function ask(){l.innerHTML=`<div class="bk">${Array.from({length:40},(_,i)=>{const x=i%8-3.5,y=(i/8|0)-2;return `<i style="--c:${['#1e3a5f','#1f4e5a','#2b3440','#3a414b','#24496e','#1b4d46','#33415c','#4a5562','#8a6a2f'][i*7%9]};--n:${i*17%40};--fx:${x*60}vw;--fy:${(y||.4)*70}vh;--fr:${x*9}deg"></i>`}).join('')}</div><form><h1>Agent Sandbox <br><span>by Dhyan</span></h1><p>Enter your 4-digit PIN.</p><div class="pin"><i class="at"></i><i></i><i></i><i></i><input inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" aria-label="4-digit PIN"></div><p class="no" role="status"></p></form>`;
  // hover: the tile rings like a Chladni plate. Sand shakes off the moving parts and settles on the still lines, a different figure per tile
  $$('#lock .bk i').forEach((t,i,all)=>{const n=1+i%4,m=n+1+i*7%3,f=(x,y)=>Math.cos(n*Math.PI*x)*Math.cos(m*Math.PI*y)-Math.cos(m*Math.PI*x)*Math.cos(n*Math.PI*y);let c,raf;
   t.onpointerenter=()=>{cancelAnimationFrame(raf);c?.remove();c=document.createElement('canvas');const d=devicePixelRatio||1,W=c.width=t.clientWidth*d,H=c.height=t.clientHeight*d,X=c.getContext('2d'),P=Array.from({length:1100},()=>[Math.random(),Math.random()]);t.append(c);X.fillStyle='#f3e3c3';
    const shake=a=>P.forEach(p=>{const k=Math.abs(f(p[0],p[1]))*a;for(let j=0;j<2;j++)p[j]=Math.min(1,Math.max(0,p[j]+(Math.random()-.5)*k))}),draw=()=>{X.clearRect(0,0,W,H);P.forEach(p=>X.fillRect(p[0]*W,p[1]*H,1.6*d,1.6*d))};
    if(calm){for(let s=0;s<120;s++)shake(.07);return draw()}
    let s=0;const loop=()=>{shake(.12*(1-s/230));draw();if(++s<220)raf=requestAnimationFrame(loop)};loop();
    // the neighbours hum, weaker and later the further they are
    all.forEach(o=>{const r=Math.hypot(o.offsetLeft-t.offsetLeft,o.offsetTop-t.offsetTop)/t.offsetWidth;if(o!=t&&r<2.3)o.animate({translate:['0','0 '+-5/r+'px','0 '+3/r+'px','0 '+-1.5/r+'px','0']},{duration:520,delay:r*90,easing:'ease-out'})})};
   t.onpointerleave=()=>{const old=c;cancelAnimationFrame(raf);if(!old)return;old.style.opacity=0;setTimeout(()=>old.remove(),600)}});
  const p=$('input',l),say=t=>$('.no',l).textContent=t;let busy=false;l.onsubmit=e=>e.preventDefault();
  if(!window.crypto?.subtle||!window.DecompressionStream){say('This browser or address can\'t unlock the page. Open it over https in a current browser.');p.disabled=true;return}
  p.oninput=async()=>{if(busy)return;p.value=p.value.replace(/\D/g,'');cells(p.value.length);if(p.value)say('');if(p.value.length<4)return;busy=true;p.readOnly=true;$('.pin',l).classList.add('busy');
   try{const key=await derive(p.value);await enter(key,true)}catch{say("That PIN isn't right. Try again.");if(!calm)$('.pin',l).animate({translate:['0','-10px','9px','-6px','4px','0']},{duration:380,easing:'ease-out'});p.value='';cells(0);p.readOnly=false}$('.pin',l)?.classList.remove('busy');busy=false};p.focus()}
 face();const k=sessionStorage.getItem('k');if(k)enter(bytes(k),false).catch(()=>{sessionStorage.removeItem('k');ask()});else ask()})();
