const canvas=document.querySelector('#game'),ctx=canvas.getContext('2d',{alpha:false});
const $=id=>document.getElementById(id),W=1600,H=900;
const ui={title:$('title'),hud:$('hud'),touch:$('touch'),dialogue:$('dialogue'),pause:$('pause-screen'),ending:$('ending'),notice:$('notice'),flash:$('damage-flash')};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t;
let mode='title',last=0,time=0,camera=0,noticeTimer=0,flashTimer=0,dialogueQueue=[],dialogueIndex=0,afterDialogue=null,guardianGateShown=false;
const worldWidth=5100,gravity=1900;
const input={move:0,jump:false,attack:false,dash:false,interact:false};
const player={x:110,y:0,w:42,h:78,vx:0,vy:0,face:1,grounded:false,hp:3,invuln:0,attackTime:0,attackCooldown:0,attackBuffer:0,attackDir:1,dashTime:0,dashCooldown:0,dashDir:1,walk:0,checkpoint:110,jumpBuffer:0,coyoteTime:0,knockbackTime:0,knockbackVX:0};
const platforms=[
{x:0,y:690,w:930},{x:1030,y:690,w:760},{x:1880,y:690,w:740},{x:2700,y:690,w:760},{x:3550,y:690,w:1550},
{x:720,y:570,w:180},{x:1390,y:575,w:190},{x:2200,y:570,w:210},{x:2470,y:470,w:110},{x:2600,y:540,w:110},{x:2930,y:610,w:100},{x:3050,y:530,w:210},{x:4050,y:570,w:220}
];
const lifts=[
 {x:1950,y:640,prevY:640,w:112,h:18,minY:492,maxY:650,speed:72,dir:-1},
 {x:3370,y:640,prevY:640,w:112,h:18,minY:505,maxY:650,speed:58,dir:-1}
];
const memories=[{x:570,y:610,found:false},{x:2050,y:610,found:false},{x:3190,y:470,found:false}];
const echoes=[{x:900,y:650,found:false},{x:2525,y:435,found:false},{x:4070,y:520,found:false}];
let echoMastery=false;
let gameCompleted=false;
let bossOutroSeen=false;
let tutorialStep=-1;
let autosaveTimer=0;
const enemies=[{x:1190,min:1100,max:1510,dir:1,hp:2,alive:true,hit:0,cooldown:.5,windup:0,lunge:0},{x:2850,min:2750,max:3280,dir:-1,hp:3,alive:true,hit:0,cooldown:1,windup:0,lunge:0},{x:4200,min:4000,max:4530,dir:1,hp:4,alive:true,hit:0,cooldown:1.4,windup:0,lunge:0}];
const checkpoints=[{x:1045,spawnX:1020,active:false},{x:2600,spawnX:2550,active:false},{x:3570,spawnX:3570,active:false}];
const relays=[{x:3710,active:false},{x:3950,active:false},{x:4190,active:false}];
const medkits=[{x:1470,y:535,used:false},{x:3135,y:510,used:false},{x:4350,y:640,used:false}];
const archives=[
 {x:850,read:false,lines:[['ARŞİV KAYDI 01','İstasyon tahliye edilmedi. Kapılar içeriden kilitlendi.'],['ARIN','Bizi burada kim tuttu?'],['ARŞİV KAYDI 01','Kayıt sahibi: Arin. Yetki seviyesi: sıfır.']]},
 {x:2380,read:false,lines:[['ARŞİV KAYDI 02','Deney, anıları enerjiye dönüştürmeyi amaçlıyordu.'],['ARIN','Anılarımızı... yakıt mı yaptılar?'],['BİLİNMEYEN','Bir şeyleri hatırlamaman için çok uğraştılar.']]},
 {x:3490,read:false,lines:[['ARŞİV KAYDI 03','Gölge bir yabancı değil. Sinyal, Arin’in bastırdığı anılardan oluşuyor.'],['ARIN','Yani onunla savaşırsam kendimle savaşacağım.'],['BİLİNMEYEN','Artık gerçeği biliyorsun. Seçim senin.']]}
];
const fieldLogs=[
 {x:480,read:false,title:'SAHA KAYDI 01',lines:[['SAHA KAYDI 01','Vardiya amiri konuşuyor. Kapılar kapandığında kimse dışarı çıkmadı. Bize tahliye emri verilmedi.'],['ARIN','Demek burada kalmamız bir kaza değildi.']]},
 {x:2260,read:false,title:'SAHA KAYDI 02',lines:[['SAHA KAYDI 02','Deneklerin anıları silinmedi. Her biri, çekirdeğe aktarılmak üzere kopyalandı. Asılları hâlâ bir yerde olmalı.'],['ARIN','Benim hatırladıklarım da mı kopya?']]},
 {x:3890,read:false,title:'SAHA KAYDI 03',lines:[['SAHA KAYDI 03','Çekirdek, Arin’in sesini taklit etmiyor. Sinyalin içinde gerçekten ona ait bir parça var.'],['ARIN','O zaman Gölge yalnızca bir düşman değil.']] }
];
const echoScenes=[
 {x:700,seen:false,lines:[['ARIN','Bir an... burada biri vardı.'],['ÇOCUK SESİ','Işıklar sönünce elimi bırakma.'],['ARIN','Bu anı benim değil. Ama neden içimde?']]},
 {x:2460,seen:false,lines:[['ARIN','Laboratuvarın ortasında bir aile...'],['KADININ SESİ','Onu kurtarmak için anıyı vermemiz gerekiyordu.'],['ARIN','Kimi kurtarmaya çalışıyordunuz?']]},
 {x:3790,seen:false,lines:[['BİLİNMEYEN','Bu görüntüleri sen de görüyorsun. Artık saklanmıyorlar.'],['ARIN','Gölge’nin içindeki ses... annemin sesi.'],['BİLİNMEYEN','Son kapının ardında bunu kendin sor.']]}
];
const cameraZones=[{x:0,w:1700},{x:1700,w:1700},{x:3400,w:1700}];
const zoneNames=['SERVİS TÜNELLERİ','HAFIZA LABORATUVARI','SİNYAL ÇEKİRDEĞİ'];
let currentZone=-1;
const boss={x:4580,hp:9,maxHp:9,alive:true,active:false,hit:0,cooldown:1.2,windup:0,lunge:0,attackDir:-1};
const particles=[];
const projectiles=[];
const bossWave={x:0,r:0,life:0,active:false,hit:false,pulses:1,delay:0};
const hazards=[{x:1625,w:74,phase:0},{x:3420,w:82,phase:1.7}];
const hazardBypasses=[false,false];
const maintenancePanels=[{x:1750,archive:0,hazard:0},{x:3620,archive:2,hazard:1}];
function resize(){const dpr=Math.min(devicePixelRatio||1,1.7),portrait=innerHeight>innerWidth,viewW=portrait?innerHeight:innerWidth,viewH=portrait?innerWidth:innerHeight;canvas.width=Math.round(viewW*dpr);canvas.height=Math.round(viewH*dpr);ctx.setTransform(canvas.width/W,0,0,canvas.height/H,0,0)}addEventListener('resize',resize);resize();
function rounded(x,y,w,h,r,color){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill()}
function line(x1,y1,x2,y2,color,width=1){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()}
function glow(x,y,r,color,alpha=1){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color.replace('ALPHA',alpha));g.addColorStop(1,color.replace('ALPHA','0'));ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
// Procedural audio: no external files, subscriptions or network requests.
let audioCtx=null,masterGain=null,ambientNodes=null,audioReady=false,soundEnabled=true;
function initAudio(){
 if(audioReady){if(audioCtx&&audioCtx.state==='suspended')audioCtx.resume().catch(()=>{});return}
 try{
  const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;
  audioCtx=new AC();masterGain=audioCtx.createGain();masterGain.gain.value=soundEnabled?.52:0;masterGain.connect(audioCtx.destination);audioReady=true;
  audioCtx.resume().catch(()=>{});
 }catch(e){audioReady=false}
}
function tone(freq,duration=.12,type='sine',volume=.12,slide=1){
 if(!audioReady||!audioCtx)return;
 try{const t=audioCtx.currentTime,o=audioCtx.createOscillator(),g=audioCtx.createGain();o.type=type;o.frequency.setValueAtTime(Math.max(30,freq),t);o.frequency.exponentialRampToValueAtTime(Math.max(30,freq*slide),t+duration);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+.012);g.gain.exponentialRampToValueAtTime(.0001,t+duration);o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+duration+.02)}catch(e){}
}
function noiseBurst(duration=.16,volume=.08,filterFreq=900){
 if(!audioReady||!audioCtx)return;
 try{const t=audioCtx.currentTime,n=Math.max(1,Math.floor(audioCtx.sampleRate*duration)),buf=audioCtx.createBuffer(1,n,audioCtx.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);const src=audioCtx.createBufferSource(),filter=audioCtx.createBiquadFilter(),g=audioCtx.createGain();src.buffer=buf;filter.type='lowpass';filter.frequency.value=filterFreq;g.gain.setValueAtTime(volume,t);g.gain.exponentialRampToValueAtTime(.0001,t+duration);src.connect(filter);filter.connect(g);g.connect(masterGain);src.start(t);src.stop(t+duration)}catch(e){}
}
function sfx(name){
 if(!audioReady||!soundEnabled)return;
 if(name==='jump'){tone(260,.13,'triangle',.09,1.8);tone(520,.09,'sine',.035,.8)}
 else if(name==='attack'){tone(190,.11,'sawtooth',.055,2.6);noiseBurst(.12,.055,1800)}
 else if(name==='dash'){tone(360,.12,'triangle',.07,2.1);noiseBurst(.1,.035,2400)}
 else if(name==='hit'){tone(105,.16,'square',.08,.55);noiseBurst(.14,.075,700)}
 else if(name==='hurt'){tone(125,.28,'sawtooth',.11,.48);tone(72,.3,'sine',.07,.7)}
 else if(name==='pickup'){tone(520,.14,'sine',.08,1.35);tone(780,.22,'sine',.07,1.18)}
 else if(name==='relay'){tone(330,.18,'triangle',.075,1.25);tone(495,.25,'sine',.065,1.4)}
 else if(name==='checkpoint'){tone(220,.25,'sine',.07,1.5);tone(440,.32,'sine',.06,1.25)}
 else if(name==='boss'){tone(82,.55,'sawtooth',.12,.65);noiseBurst(.35,.08,500)}
 else if(name==='death'){tone(440,.24,'triangle',.08,.72);tone(220,.4,'sine',.07,.5)}
 else if(name==='dialogue'){tone(420,.045,'sine',.025,1.08)}
}
function startAmbience(){
 if(!audioReady||ambientNodes)return;
 try{const t=audioCtx.currentTime,osc=audioCtx.createOscillator(),sub=audioCtx.createOscillator(),filter=audioCtx.createBiquadFilter(),g=audioCtx.createGain();osc.type='sine';osc.frequency.value=54;sub.type='triangle';sub.frequency.value=81;filter.type='lowpass';filter.frequency.value=170;g.gain.value=.0001;osc.connect(filter);sub.connect(filter);filter.connect(g);g.connect(masterGain);osc.start();sub.start();g.gain.setTargetAtTime(.026,t,1.1);ambientNodes={osc,sub,g}}catch(e){}
}
function stopAmbience(){if(!ambientNodes||!audioCtx)return;try{ambientNodes.g.gain.setTargetAtTime(.0001,audioCtx.currentTime,.15);const a=ambientNodes;setTimeout(()=>{try{a.osc.stop();a.sub.stop()}catch(e){}},900)}catch(e){}ambientNodes=null}
addEventListener('pointerdown',initAudio,{once:true});addEventListener('keydown',initAudio,{once:true});
function showNotice(s){ui.notice.textContent=s;ui.notice.style.opacity='1';noticeTimer=1.8}
function showDialogue(lines,done=null){dialogueQueue=lines;dialogueIndex=0;afterDialogue=done;drawDialogue()}
function drawDialogue(){if(!dialogueQueue.length){ui.dialogue.hidden=true;const fn=afterDialogue;afterDialogue=null;if(fn)fn();return}const item=dialogueQueue[dialogueIndex];sfx('dialogue');$('speaker').textContent=item[0];$('line').textContent=item[1];ui.dialogue.hidden=false}
function nextDialogue(){if(ui.dialogue.hidden)return;input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;heldMoveKeys.clear();stickPointer=null;nub.style.transform='';player.jumpBuffer=0;player.attackBuffer=0;dialogueIndex++;if(dialogueIndex>=dialogueQueue.length){dialogueQueue=[];drawDialogue()}else drawDialogue()}
$('continue').addEventListener('pointerdown',e=>{e.preventDefault();nextDialogue()});
const SAVE_KEY='son-isik-save-v1';
function saveGame(){
 try{const data={version:1,x:player.x,y:player.y,tutorialStep,checkpoint:player.checkpoint,hp:player.hp,memories:memories.map(m=>m.found),echoes:echoes.map(e=>e.found),echoMastery,completed:gameCompleted,bossOutroSeen,enemies:enemies.map(e=>({alive:e.alive,hp:e.hp})),checkpoints:checkpoints.map(c=>c.active),relays:relays.map(r=>r.active),boss:{hp:boss.hp,alive:boss.alive,active:boss.active},archives:archives.map(a=>a.read),fieldLogs:fieldLogs.map(a=>a.read),echoScenes:echoScenes.map(a=>a.seen),medkits:medkits.map(m=>m.used),hazardBypasses:[...hazardBypasses]};localStorage.setItem(SAVE_KEY,JSON.stringify(data));$('continue-save').hidden=false;return true}catch(e){showNotice('KAYIT YAPILAMADI');return false}
}
function readSave(){try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const d=JSON.parse(raw);if(!d||typeof d!=='object'||d.version!==1)return null;const validFlags=(key,len)=>d[key]===undefined||(Array.isArray(d[key])&&d[key].length===len&&d[key].every(v=>typeof v==='boolean'));if(d.tutorialStep!==undefined&&(!Number.isInteger(d.tutorialStep)||d.tutorialStep< -1||d.tutorialStep>3))return null;if(d.echoMastery!==undefined&&typeof d.echoMastery!=='boolean')return null;if(d.echoMastery===true&&(!Array.isArray(d.echoes)||!d.echoes.every(Boolean)))return null;if(d.completed!==undefined&&typeof d.completed!=='boolean')return null;if(d.bossOutroSeen!==undefined&&typeof d.bossOutroSeen!=='boolean')return null;if(!validFlags('memories',3)||!validFlags('echoes',3)||!validFlags('checkpoints',3)||!validFlags('relays',3)||!validFlags('archives',3)||!validFlags('fieldLogs',3)||!validFlags('echoScenes',3)||!(validFlags('medkits',2)||validFlags('medkits',3))||!validFlags('hazardBypasses',2))return null;if(!Array.isArray(d.memories))return null;if(d.enemies!==undefined&&(!Array.isArray(d.enemies)||d.enemies.length!==3||d.enemies.some((e,i)=>!e||typeof e.alive!=='boolean'||!Number.isFinite(Number(e.hp))||Number(e.hp)<0||Number(e.hp)>(i===0?2:i===2?4:3)||e.alive!==(Number(e.hp)>0))))return null;for(const key of ['x','y','checkpoint','hp'])if(d[key]!==undefined&&!Number.isFinite(Number(d[key])))return null;if(d.x!==undefined&&(Number(d.x)<0||Number(d.x)>worldWidth-player.w))return null;if(d.y!==undefined&&(Number(d.y)<0||Number(d.y)>H+500))return null;if(d.checkpoint!==undefined&&![110,960,1020,1045,2550,2600,3570].includes(Number(d.checkpoint)))return null;if(d.checkpoints!==undefined&&d.checkpoint!==undefined){const cp=Number(d.checkpoint)===960?1020:Number(d.checkpoint),flags=d.checkpoints;if((cp>=1020&&!flags[0])||(cp>=2550&&(!flags[0]||!flags[1]))||(cp>=3570&&!flags.every(Boolean))||(cp<1020&&flags.some(Boolean))||(cp<2550&&flags[1])||(cp<3570&&flags[2]))return null}if(d.hp!==undefined&&(Number(d.hp)<1||Number(d.hp)>3))return null;if(d.relays!==undefined&&d.relays.some(Boolean)&&!d.memories.every(Boolean))return null;if(d.boss!==undefined&&(!d.boss||!Number.isFinite(Number(d.boss.hp))||Number(d.boss.hp)<0||Number(d.boss.hp)>boss.maxHp||typeof d.boss.alive!=='boolean'||d.boss.alive!==(Number(d.boss.hp)>0)||(d.boss.active!==undefined&&typeof d.boss.active!=='boolean')||(d.boss.active&&(!d.memories.every(Boolean)||!Array.isArray(d.relays)||!d.relays.every(Boolean)||!Array.isArray(d.enemies)||d.enemies.length!==3||d.enemies[2].alive!==false))||(!d.boss.alive&&!d.boss.active)))return null;if(d.completed===true&&(!d.boss||d.boss.alive||!d.boss.active||!d.memories.every(Boolean)||!Array.isArray(d.relays)||!d.relays.every(Boolean)))return null;if(d.bossOutroSeen===true&&(!d.boss||d.boss.alive||!d.boss.active))return null;return d}catch(e){return null}}
function reset(clearSave=true){guardianGateShown=false;tutorialStep=-1;autosaveTimer=0;input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;heldMoveKeys.clear();stickPointer=null;nub.style.transform='';particles.length=0;noticeTimer=0;flashTimer=0;ui.notice.style.opacity='0';ui.flash.style.opacity='0';afterDialogue=null;if(clearSave){try{localStorage.removeItem(SAVE_KEY)}catch(e){}}player.x=110;player.y=612;player.vx=player.vy=0;player.knockbackTime=0;player.knockbackVX=0;lifts.forEach(l=>{l.y=650;l.prevY=650;l.dir=-1});player.hp=3;player.invuln=0;player.checkpoint=110;player.grounded=false;player.attackTime=0;player.attackCooldown=0;player.attackBuffer=0;player.dashTime=0;player.dashCooldown=0;player.jumpBuffer=0;player.coyoteTime=0;memories.forEach(m=>m.found=false);echoes.forEach(e=>e.found=false);echoMastery=false;gameCompleted=false;bossOutroSeen=false;archives.forEach(a=>a.read=false);fieldLogs.forEach(a=>a.read=false);echoScenes.forEach(a=>a.seen=false);medkits.forEach(m=>m.used=false);hazardBypasses.fill(false);projectiles.length=0;enemies.forEach((e,i)=>{e.x=[1190,2850,4200][i];e.dir=[1,-1,1][i];e.attackDir=e.dir;e.alive=true;e.hp=i===0?2:i===2?4:3;e.hit=0;e.cooldown=1;e.windup=0;e.lunge=0});checkpoints.forEach(c=>c.active=false);relays.forEach(r=>r.active=false);boss.x=4580;boss.hp=boss.maxHp;boss.alive=true;boss.active=false;boss.hit=0;boss.cooldown=1.2;boss.windup=0;boss.lunge=0;boss.attackDir=-1;bossWave.active=false;bossWave.hit=false;bossWave.x=0;bossWave.r=0;bossWave.life=0;bossWave.pulses=1;bossWave.delay=0;$('shards').textContent='ANI 0 / 3';$('hearts').textContent='♥ ♥ ♥';$('hearts').classList.remove('critical');camera=0;currentZone=-1;dialogueQueue=[];ui.dialogue.hidden=true;$('continue-save').hidden=true}
function restoreSave(){
 const d=readSave();if(!d){showNotice('KAYIT BULUNAMADI');return}
 initAudio();startAmbience();guardianGateShown=false;noticeTimer=0;flashTimer=0;particles.length=0;afterDialogue=null;ui.flash.style.opacity='0';lifts.forEach(l=>{l.y=650;l.prevY=650;l.dir=-1});input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;heldMoveKeys.clear();stickPointer=null;nub.style.transform='';projectiles.length=0;bossWave.active=false;bossWave.hit=false;bossWave.x=0;bossWave.r=0;bossWave.life=0;bossWave.pulses=1;bossWave.delay=0;
 tutorialStep=d.tutorialStep===undefined?-1:d.tutorialStep;player.x=clamp(d.x===undefined?110:Number(d.x),0,worldWidth-player.w);player.y=d.y===undefined?612:clamp(Number(d.y),350,690);player.checkpoint=clamp(Number(d.checkpoint)===960?1045:(d.checkpoint===undefined?110:Number(d.checkpoint)),0,worldWidth-player.w);const savedCheckpoint=checkpoints.find(c=>Math.abs(c.x-player.checkpoint)<2);if(savedCheckpoint){player.checkpoint=savedCheckpoint.spawnX;if(Math.abs(player.x-savedCheckpoint.x)<70)player.x=savedCheckpoint.spawnX;}player.hp=clamp(Number.isFinite(Number(d.hp))?Number(d.hp):3,1,3);player.vx=player.vy=0;player.knockbackTime=0;player.knockbackVX=0;player.invuln=1;player.grounded=false;player.jumpBuffer=0;player.coyoteTime=0;player.attackTime=0;player.attackCooldown=0;player.attackBuffer=0;player.dashTime=0;player.dashCooldown=0;player.hitFlash=0;
 memories.forEach((m,i)=>m.found=!!d.memories[i]);echoes.forEach((e,i)=>e.found=!!(d.echoes&&d.echoes[i]));echoMastery=!!d.echoMastery||echoes.every(e=>e.found);gameCompleted=!!d.completed;bossOutroSeen=!!d.bossOutroSeen;archives.forEach((a,i)=>a.read=!!(d.archives&&d.archives[i]));fieldLogs.forEach((a,i)=>a.read=!!(d.fieldLogs&&d.fieldLogs[i]));echoScenes.forEach((a,i)=>a.seen=!!(d.echoScenes&&d.echoScenes[i]));medkits.forEach((m,i)=>m.used=!!(d.medkits&&d.medkits[i]));hazardBypasses.forEach((v,i)=>hazardBypasses[i]=!!(d.hazardBypasses&&d.hazardBypasses[i]));checkpoints.forEach((c,i)=>c.active=!!(d.checkpoints&&d.checkpoints[i]));relays.forEach((r,i)=>r.active=!!(d.relays&&d.relays[i]));enemies.forEach((e,i)=>{const v=d.enemies&&d.enemies[i];e.x=[1190,2850,4200][i];e.dir=[1,-1,1][i];if(v){e.alive=!!v.alive;e.hp=clamp(Number.isFinite(Number(v.hp))?Number(v.hp):1,0,i===0?2:i===2?4:3)}e.hit=0;e.windup=0;e.lunge=0;e.cooldown=1;e.attackDir=e.dir});
 boss.x=4580;if(d.boss){boss.hp=clamp(Number.isFinite(Number(d.boss.hp))?Number(d.boss.hp):boss.maxHp,0,boss.maxHp);boss.alive=d.boss.alive!==false;boss.active=!!d.boss.active}boss.hit=0;boss.windup=0;boss.lunge=0;boss.cooldown=1.2;boss.attackDir=-1;
 $('shards').textContent='ANI '+memories.filter(m=>m.found).length+' / 3';$('hearts').textContent='♥ '.repeat(player.hp)+'♡ '.repeat(3-player.hp);$('hearts').classList.toggle('critical',player.hp===1);camera=clamp(player.x-W*.34,0,worldWidth-W);currentZone=-1;mode='play';ui.title.hidden=true;ui.hud.hidden=false;ui.touch.hidden=false;ui.ending.hidden=true;ui.pause.hidden=true;showNotice('KAYITLI OYUN YÜKLENDİ');if(gameCompleted)finishGame();else if(boss.active&&!boss.alive&&!bossOutroSeen)showDialogue([['GÖLGE','Sinyal... artık... sustu.'],['ARIN','Hayır. Bu ses... benim sesim.'],['BİLİNMEYEN','Kapı açık, Arin. Cevabı kendi gözlerinle gör.']],()=>{bossOutroSeen=true;saveGame()})
}
$('continue-save').addEventListener('click',restoreSave);
function toggleSound(){soundEnabled=!soundEnabled;if(masterGain&&audioCtx)masterGain.gain.setTargetAtTime(soundEnabled?.52:0,audioCtx.currentTime,.04);$('sound-toggle').textContent=soundEnabled?'♫':'♪̸';$('sound-toggle').setAttribute('aria-label',soundEnabled?'Sesi kapat':'Sesi aç');showNotice(soundEnabled?'SES AÇIK':'SES KAPALI')}
$('sound-toggle').addEventListener('click',()=>{initAudio();toggleSound()});

function begin(){initAudio();startAmbience();sfx('checkpoint');reset(true);mode='play';ui.title.hidden=true;ui.hud.hidden=false;ui.touch.hidden=false;ui.pause.hidden=true;ui.ending.hidden=true;ui.flash.style.opacity='0';flashTimer=0;showDialogue([['ARIN','Başım... Sanki günlerdir uyuyorum.'],['BİLİNMEYEN','Arin. Sonunda uyandın.'],['ARIN','Bu sesi tanıyorum. Ama bu mümkün değil.'],['BİLİNMEYEN','Sol çubukla yürü. ZIPLA ve VUR ile savaş. KAÇ, kısa süreliğine darbelerden korur.']],()=>{tutorialStep=0;showNotice('EĞİTİM 1/4 · SOL ÇUBUKLA YÜRÜ')})}
$('begin').addEventListener('click',begin);$('replay').addEventListener('click',begin);$('restart').addEventListener('click',begin);
$('pause').addEventListener('click',()=>{if(mode==='play'){mode='paused';stopAmbience();ui.pause.hidden=false;ui.touch.hidden=true}});
$('resume').addEventListener('click',()=>{initAudio();startAmbience();mode='play';ui.pause.hidden=true;ui.touch.hidden=false});
$('fullscreen').addEventListener('click',async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{showNotice('TAM EKRAN DESTEKLENMİYOR')}});
function rectsOverlap(a,b){return a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y}
function updateLifts(dt){
 for(const l of lifts){
  l.prevY=l.y;l.y+=l.dir*l.speed*dt;
  if(l.y<l.minY){l.y=l.minY;l.dir=1}
  if(l.y>l.maxY){l.y=l.maxY;l.dir=-1}
  if(player.grounded&&player.x+player.w>l.x&&player.x<l.x+l.w&&Math.abs(player.y+player.h-l.prevY)<5)player.y+=l.y-l.prevY;
 }
}
function movePlayer(dt){
 const prevY=player.y;
 player.dashCooldown=Math.max(0,player.dashCooldown-dt);
 if(input.dash&&player.dashCooldown<=0){
  player.dashTime=.17;player.dashCooldown=echoMastery?.78:1.05;player.dashDir=input.move?Math.sign(input.move):player.face;
  player.face=player.dashDir;player.invuln=Math.max(player.invuln,.24);sfx('dash');emit(player.x+player.w/2,player.y+player.h/2,'#8ce5d2',12);
 }
 input.dash=false;player.dashTime=Math.max(0,player.dashTime-dt);
 if(player.dashTime>0){player.vx=player.dashDir*760;player.knockbackTime=0}else if(player.knockbackTime>0){player.vx=player.knockbackVX;player.knockbackTime=Math.max(0,player.knockbackTime-dt)}else player.vx=input.move*300;
 if(input.move&&player.dashTime<=0)player.face=Math.sign(input.move);
 player.x=clamp(player.x+player.vx*dt,0,worldWidth-player.w);
 if(player.dashTime>0&&Math.random()<.8)emit(player.x+player.w/2-player.dashDir*18,player.y+player.h/2,'#8ce5d2',1);player.walk+=Math.abs(player.vx)*dt*.025;
 if(player.grounded)player.coyoteTime=.11;else player.coyoteTime=Math.max(0,player.coyoteTime-dt);if(input.jump)player.jumpBuffer=.13;else player.jumpBuffer=Math.max(0,player.jumpBuffer-dt);input.jump=false;if(player.jumpBuffer>0&&(player.grounded||player.coyoteTime>0)){sfx('jump');player.vy=-720;player.grounded=false;player.coyoteTime=0;player.jumpBuffer=0;emit(player.x+20,player.y+player.h,'#a3e9d5',8)}
 player.vy=Math.min(1000,player.vy+gravity*dt);player.y+=player.vy*dt;player.grounded=false;
 for(const p of platforms){if(player.x+player.w>p.x&&player.x<p.x+p.w&&prevY+player.h<=p.y+8&&player.y+player.h>=p.y&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.grounded=true}}
 for(const l of lifts){const carriedWithLift=Math.abs(prevY+player.h-l.y)<=Math.abs(l.y-l.prevY)+8;if(player.x+player.w>l.x&&player.x<l.x+l.w&&(prevY+player.h<=l.prevY+8||carriedWithLift)&&player.y+player.h>=l.y&&player.vy>=0){player.y=l.y-player.h;player.vy=0;player.grounded=true}}
 if(player.y>H+400){player.x=player.checkpoint;player.y=612;player.vx=0;player.vy=0;player.knockbackTime=0;player.knockbackVX=0;player.grounded=false;player.attackTime=0;player.attackCooldown=0;player.attackBuffer=0;player.dashTime=0;player.jumpBuffer=0;player.coyoteTime=0;input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;heldMoveKeys.clear();stickPointer=null;nub.style.transform='';camera=clamp(player.x-W*.34,0,worldWidth-W);damage(true);saveGame()}
 for(const h of hazards){const overlaps=player.x+player.w>h.x&&player.x<h.x+h.w;if(overlaps&&player.grounded&&hazardState(h).active&&player.invuln<=0)damage()}
 player.invuln=Math.max(0,player.invuln-dt);player.attackTime=Math.max(0,player.attackTime-dt);player.attackCooldown=Math.max(0,player.attackCooldown-dt);
 if(input.attack)player.attackBuffer=.14;else player.attackBuffer=Math.max(0,player.attackBuffer-dt);input.attack=false;if(player.attackBuffer>0&&player.attackCooldown<=0){sfx('attack');player.attackTime=.24;player.attackCooldown=.4;player.attackBuffer=0;player.attackDir=player.face;emit(player.x+player.w/2+player.attackDir*35,player.y+35,'#f2c17d',7)}
 if(player.attackTime>0){for(let ei=0;ei<enemies.length;ei++){const e=enemies[ei];if(!e.alive||e.hit>0)continue;const box={x:player.attackDir>0?player.x+player.w:player.x-54,y:player.y+14,w:56,h:52};if(rectsOverlap(box,{x:e.x-20,y:625,w:40,h:55})){const side=Math.sign(player.x+player.w/2-e.x);if(ei===2&&side===e.dir&&e.windup<=0&&e.lunge<=0){e.hit=.16;sfx('hit');emit(e.x+e.dir*22,642,'#a9c5cf',8);showNotice('KALKANLI · ARKASINDAN SALDIR');}else{const counter=e.windup>0;e.hp--;e.hit=.3;sfx('hit');e.x+=player.attackDir*22;if(counter){e.windup=0;e.lunge=0;e.cooldown=Math.max(e.cooldown,.95);emit(e.x,620,'#b9e8dc',18);showNotice('ZAMANINDA KARŞILIK · SALDIRI KESİLDİ')}else{emit(e.x,630,'#e99583',15)}if(e.hp<=0){e.alive=false;sfx('death');showNotice('TEHDİT ETKİSİZ HALE GETİRİLDİ')}saveGame()}}}if(boss.active&&boss.alive&&boss.hit<=0){const box={x:player.attackDir>0?player.x+player.w:player.x-58,y:player.y+8,w:60,h:62};if(rectsOverlap(box,{x:boss.x-32,y:605,w:64,h:85})){const countered=boss.windup>0;boss.hp--;boss.hit=.34;if(countered){boss.windup=0;boss.lunge=0;boss.cooldown=Math.max(boss.cooldown,boss.hp<=3?1.15:1.35)}sfx('hit');boss.x=clamp(boss.x+player.attackDir*28,4440,4720);emit(boss.x,640,countered?'#b9e8dc':'#e8ad85',countered?28:22);showNotice(countered?'GÖLGE · SALDIRI KESİLDİ':'GÖLGE YARALANDI');if(boss.hp<=0){boss.hp=0;boss.alive=false;bossWave.active=false;bossWave.hit=false;bossWave.r=0;bossWave.life=0;bossWave.delay=0;bossWave.pulses=1;sfx('death');showNotice('SON ENGEL AŞILDI');emit(boss.x,630,'#f1c27b',54);showDialogue([['GÖLGE','Sinyal... artık... sustu.'],['ARIN','Hayır. Bu ses... benim sesim.'],['BİLİNMEYEN','Kapı açık, Arin. Cevabı kendi gözlerinle gör.']],()=>{bossOutroSeen=true;saveGame()})}saveGame()}}}
}
function hazardState(h){const i=hazards.indexOf(h);if(i>=0&&hazardBypasses[i])return {warning:false,active:false,disabled:true};const t=(time+h.phase)%3.6;return {warning:t>1.8&&t<=2.45,active:t>2.45&&t<3.25,disabled:false}}
function damage(fall=false,sourceX=null){if(player.invuln>0)return;sfx('hurt');player.hp--;player.invuln=1.15;flashTimer=.22;ui.flash.style.opacity=player.hp<=1?'.52':'.28';$('hearts').textContent='♥ '.repeat(player.hp)+'♡ '.repeat(3-player.hp);$('hearts').classList.toggle('critical',player.hp===1);if(player.hp<=0){showNotice('GÜVENLİ NOKTAYA DÖNÜLÜYOR');player.hp=3;$('hearts').textContent='♥ ♥ ♥';$('hearts').classList.remove('critical');player.x=player.checkpoint;player.y=612;camera=clamp(player.x-W*.34,0,worldWidth-W);player.vx=0;player.vy=0;player.knockbackTime=0;player.knockbackVX=0;player.grounded=false;player.attackTime=0;player.attackCooldown=0;player.attackBuffer=0;player.dashTime=0;player.dashCooldown=0;player.jumpBuffer=0;player.coyoteTime=0;player.hitFlash=0;player.invuln=1.8;input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;heldMoveKeys.clear();stickPointer=null;nub.style.transform='';projectiles.length=0;bossWave.active=false;bossWave.hit=false;bossWave.r=0;bossWave.life=0;bossWave.pulses=1;bossWave.delay=0;for(const e of enemies){e.hit=0;e.windup=0;e.lunge=0;e.cooldown=Math.max(e.cooldown,1.2)}boss.hit=0;boss.windup=0;boss.lunge=0;boss.cooldown=Math.max(boss.cooldown,1.6);input.jump=false;input.attack=false;input.dash=false;saveGame()}else if(!fall){const away=Number.isFinite(sourceX)?Math.sign(player.x+player.w/2-sourceX):0;player.knockbackTime=.13;player.knockbackVX=(away||-player.face)*210;showNotice('DARBEDEN KAÇIN')}}
function activateCheckpoint(cp){if(cp.active)return;cp.active=true;player.checkpoint=cp.spawnX;if(Math.abs(player.x-cp.x)<70)player.x=cp.spawnX;const healed=player.hp<3;if(healed){player.hp=Math.min(3,player.hp+1);$('hearts').textContent='♥ '.repeat(player.hp)+'♡ '.repeat(3-player.hp);$('hearts').classList.toggle('critical',player.hp===1)}sfx('checkpoint');showNotice(healed?'KAYIT NOKTASI · +1 CAN':'KAYIT NOKTASI AKTİF');emit(cp.x,640,'#8ce5d2',16);if(healed)emit(cp.x,610,'#9be8c9',10);saveGame()}
function interact(){if(!ui.dialogue.hidden){nextDialogue();return}const onStationFloor=player.grounded&&Math.abs(player.y+player.h-690)<8;const m=memories.find(v=>!v.found&&Math.abs(player.x-v.x)<75&&Math.abs(player.y+35-v.y)<70);if(m){m.found=true;sfx('pickup');const n=memories.filter(v=>v.found).length;$('shards').textContent='ANI '+n+' / 3';emit(m.x,m.y,'#f1c27b',24);showNotice('ANI PARÇASI TOPLANDI');saveGame();if(n===1)showDialogue([['ARIN','Bu kolye... Annemin. Burada ne işi var?'],['BİLİNMEYEN','Bazı anılar, hatırlanmaktan korkar.']]);if(n===2)showDialogue([['ARIN','Bu kayıt benim sesim. Ama bunu hiç söylemedim.'],['BİLİNMEYEN','Henüz söylemedin.']]);if(n===3)showDialogue([['BİLİNMEYEN','Üç parça. Son kapı artık açık.'],['ARIN','Kapının ardında ne var?'],['BİLİNMEYEN','Cevap. Ya da daha iyi bir soru.']]);return}
 const echo=echoes.find(e=>!e.found&&Math.abs(player.x-e.x)<62&&Math.abs(player.y+player.h-e.y)<90);if(echo){echo.found=true;const total=echoes.filter(e=>e.found).length;sfx('pickup');emit(echo.x,echo.y,'#b6a4ed',26);showNotice('GİZLİ YANKI · '+total+'/3');saveGame();if(total===3){echoMastery=true;showNotice('YANKI USTALIĞI · KAÇIŞ DAHA HIZLI YENİLENİYOR');saveGame();showDialogue([['BİLİNMEYEN','Üç yankıyı da buldun. İstasyonun susturamadığı şeyler var.'],['ARIN','Belki de hatırlamak, kurtulmanın tek yoludur.'],['BİLİNMEYEN','Bu yankılar sana yolu öğretti. Artık kaçışın daha çabuk yenilenecek.']])}return}
 const kit=medkits.find(m=>!m.used&&Math.abs(player.x-m.x)<72&&Math.abs(player.y-(m.y-48))<78);if(kit){if(player.hp>=3){showNotice('SAĞLIĞIN ZATEN TAM');return}kit.used=true;player.hp=Math.min(3,player.hp+1);$('hearts').textContent='♥ '.repeat(player.hp)+'♡ '.repeat(3-player.hp);$('hearts').classList.toggle('critical',player.hp===1);sfx('pickup');emit(kit.x,kit.y,'#9be8c9',22);showNotice('İLK YARDIM KİTİ · +1 CAN');saveGame();return}
 const archive=archives.find(a=>!a.read&&Math.abs(player.x-a.x)<82);if(archive){archive.read=true;sfx('relay');emit(archive.x,620,'#8ce5d2',16);showDialogue(archive.lines);saveGame();return}
 const fieldLog=fieldLogs.find(a=>!a.read&&Math.abs(player.x-a.x)<78);
 if(fieldLog){fieldLog.read=true;sfx('relay');emit(fieldLog.x,620,'#d6b8f2',20);showDialogue(fieldLog.lines);saveGame();return}
 const panel=maintenancePanels.find(p=>Math.abs(player.x-p.x)<82);if(panel){if(!archives[panel.archive].read){showNotice('ÖNCE İLGİLİ ARŞİV KAYDINI BUL');return}if(hazardBypasses[panel.hazard]){showNotice('BUHAR HATTI ZATEN KAPALI');return}hazardBypasses[panel.hazard]=true;sfx('relay');emit(panel.x,615,'#8ce5d2',28);showNotice('BUHAR HATTI DEVRE DIŞI');saveGame();if(panel.hazard===0)showDialogue([['ARIN','Arşivdeki bakım kodu hâlâ geçerli. İlk buhar hattını buradan kapattım.'],['BİLİNMEYEN','Eski sistemler unutulmuş olabilir. Ama doğru anahtarı bulursan hâlâ seni dinlerler.']]);else showDialogue([['ARIN','İkinci hat da kapandı. Bu kodlar yalnızca kapıları değil, istasyonun güvenlik düzenini de yönetiyor.'],['BİLİNMEYEN','Her kayıt, çıkış yolunun bir parçası. Hiçbirini küçümseme.']]);return}
 const cp=checkpoints.find(c=>!c.active&&onStationFloor&&Math.abs(player.x-c.x)<65);if(cp){activateCheckpoint(cp);return}
 const relay=relays.find(r=>!r.active&&Math.abs(player.x-r.x)<78);
 if(relay){if(!memories.every(m=>m.found)){showNotice('ÖNCE ÜÇ ANI PARÇASINI TOPLA');return}const index=relays.indexOf(relay);if(relays.slice(0,index).some(r=>!r.active)){showNotice('SİNYAL SIRASI HATALI · ÖNCEKİ DÜĞÜMÜ BUL');return}relay.active=true;sfx('relay');emit(relay.x,625,'#8ce5d2',24);showNotice('SİNYAL DÜĞÜMÜ '+(index+1)+'/3 ETKİN');saveGame();if(relays.every(r=>r.active))showDialogue([['BİLİNMEYEN','Üç sinyal birleşti. Kapı açılıyor.'],['ARIN','O zaman son cevaba gidiyorum.']]);return}
 if(player.x>4650&&memories.every(m=>m.found)&&relays.every(r=>r.active)&&!boss.alive){finishGame()}
 else if(player.x>4650&&!memories.every(m=>m.found))showNotice('ÜÇ ANI PARÇASINI BUL');else if(player.x>4650&&!relays.every(r=>r.active))showNotice('ÜÇ SİNYAL DÜĞÜMÜNÜ ETKİNLEŞTİR');else if(player.x>4650&&enemies[2].alive)showNotice('ÖNCE KALKANLI MUHAFIZI YEN');else if(player.x>4650&&boss.alive)showNotice('GÖLGEYİ YEN')}
function interactionPrompt(){
 const onStationFloor=player.grounded&&Math.abs(player.y+player.h-690)<8;
 const near=(items,range,predicate=()=>true)=>items.find(v=>predicate(v)&&Math.abs(player.x-v.x)<range);
 if(near(memories,75,v=>!v.found&&Math.abs(player.y+35-v.y)<70))return 'ANI';
 if(near(echoes,62,v=>!v.found&&Math.abs(player.y+player.h-v.y)<90))return 'YANKI';
 const kit=near(medkits,72,v=>!v.used&&Math.abs(player.y-(v.y-48))<78);if(kit)return player.hp>=3?'CAN DOLU':'İLK YARDIM';
 if(near(archives,82,v=>!v.read))return 'KAYIT';
 if(near(fieldLogs,78,v=>!v.read))return 'DİNLE';
 const panel=near(maintenancePanels,82);if(panel)return !archives[panel.archive].read?'ARŞİV GEREKLİ':hazardBypasses[panel.hazard]?'KAPALI':'BAKIM';
 if(onStationFloor&&near(checkpoints,65,v=>!v.active))return 'KONTROL';
 const relay=near(relays,78,v=>!v.active);if(relay)return !memories.every(m=>m.found)?'ANI GEREKLİ':relays.slice(0,relays.indexOf(relay)).some(r=>!r.active)?'ÖNCEKİ SİNYAL':'SİNYAL';
 if(player.x>4650)return !memories.every(m=>m.found)?'ANI GEREKLİ':!relays.every(r=>r.active)?'SİNYAL GEREKLİ':enemies[2].alive?'MUHAFIZ':boss.alive?'GÖLGE':'ÇIKIŞ';
 return 'ETKİLEŞ';
}
function update(dt){time+=dt;if(mode!=='play'||!ui.dialogue.hidden)return;const dashButton=$('dash-control');if(dashButton){dashButton.classList.toggle('cooldown',player.dashCooldown>0);dashButton.textContent=player.dashCooldown>0?player.dashCooldown.toFixed(1):'KAÇ'}const interactButton=document.querySelector('[data-action="interact"]');if(interactButton)interactButton.textContent=interactionPrompt();updateLifts(dt);movePlayer(dt);autosaveTimer+=dt;if(autosaveTimer>=8&&player.grounded){saveGame();autosaveTimer=0}if(tutorialStep===0&&Math.abs(input.move)>.25){tutorialStep=1;showNotice('EĞİTİM 2/4 · ZIPLA');}else if(tutorialStep===1&&player.vy< -200){tutorialStep=2;showNotice('EĞİTİM 3/4 · VUR');}else if(tutorialStep===2&&player.attackTime>0){tutorialStep=3;showNotice('EĞİTİM 4/4 · KAÇ');}else if(tutorialStep===3&&player.dashTime>0){tutorialStep=-1;showNotice('EĞİTİM TAMAMLANDI · YOLUNA DEVAM ET');}
 for(let ei=0;ei<enemies.length;ei++){
  const e=enemies[ei];if(!e.alive)continue;
  e.hit=Math.max(0,e.hit-dt);e.cooldown=Math.max(0,e.cooldown-dt);
  const dx=(player.x+player.w/2)-e.x,dist=Math.abs(dx);
  // The middle sentinel is a ranged unit: it keeps distance and launches a visible bolt.
  if(ei===1){
   if(e.windup>0){e.windup-=dt;if(e.windup<=0){projectiles.push({x:e.x,y:637,vx:(e.attackDir||e.dir)*390,life:2.1},{x:e.x-((e.attackDir||e.dir)*34),y:637,vx:(e.attackDir||e.dir)*390,life:2.1,delay:.2});e.cooldown=2.8;sfx('attack');emit(e.x+Math.sign(dx)*24,637,'#e9a477',10)}}
   else if(dist<430&&dist>125&&e.cooldown<=0&&player.y>570){e.dir=Math.sign(dx)||e.dir;e.attackDir=e.dir;e.windup=.72}
   else if(e.hit<=0){e.dir=Math.sign(dx)||e.dir;const moveDir=dist<190?-e.dir:dist>320?e.dir:0;if(moveDir)e.x=clamp(e.x+moveDir*(dist<190?82:55)*dt,e.min,e.max)}
  }else{
   if(e.lunge>0){e.lunge=Math.max(0,e.lunge-dt);e.x+=e.attackDir*(ei===2?420:310)*dt;e.x=clamp(e.x,e.min,e.max)}
   else if(e.windup>0){e.windup-=dt;if(e.windup<=0){e.lunge=ei===2?.36:.24;e.attackDir=e.attackDir||e.dir;e.cooldown=ei===2?2.3:1.65;sfx('attack')}}
   else if(dist<(ei===2?205:135)&&e.cooldown<=0&&player.y>570){e.dir=Math.sign(dx)||e.dir;e.attackDir=e.dir;e.windup=ei===2?.86:.58}
   else if(e.hit<=0){if(dist<290&&(ei!==2||dist>118))e.dir=Math.sign(dx)||e.dir;e.x+=e.dir*(dist<290?112:76)*dt;if(e.x<e.min||e.x>e.max){e.x=clamp(e.x,e.min,e.max);e.dir*=-1}}
  }
  if(ei!==1&&e.lunge>0&&rectsOverlap({x:player.x+5,y:player.y+8,w:player.w-10,h:player.h-8},{x:e.x-18,y:625,w:36,h:58}))damage(false,e.x);
 }
 for(let i=projectiles.length-1;i>=0;i--){
  const p=projectiles[i];if(p.delay>0){p.delay-=dt;continue}p.x+=p.vx*dt;p.life-=dt;
  if(p.life<=0||p.x<0||p.x>worldWidth||enemies[1].alive===false){projectiles.splice(i,1);continue}
  if(p.reflected&&enemies[1].alive&&rectsOverlap({x:p.x-12,y:p.y-12,w:24,h:24},{x:enemies[1].x-22,y:605,w:44,h:76})){const target=enemies[1];target.hp--;target.hit=.32;sfx('hit');emit(p.x,p.y,'#9be9ef',15);showNotice('ENERJİ MERMİSİ GERİ GÖNDERİLDİ');if(target.hp<=0){target.alive=false;sfx('death');showNotice('SİNYAL AVCISI ETKİSİZ')}saveGame();projectiles.splice(i,1);continue}
  if(rectsOverlap({x:player.x+7,y:player.y+8,w:player.w-14,h:player.h-8},{x:p.x-13,y:p.y-13,w:26,h:26})){if(player.attackTime>0&&Math.sign(p.x-(player.x+player.w/2))===player.attackDir){p.reflected=true;p.vx=(Math.sign(enemies[1].x-p.x)||-1)*560;p.life=1.5;sfx('hit');emit(p.x,p.y,'#9be9ef',12);showNotice('MERMİ PÜSKÜRTÜLDÜ')}else{damage(false,p.x);emit(p.x,p.y,'#e9a477',9);projectiles.splice(i,1)}}
 }
 if(memories.every(m=>m.found)&&relays.every(r=>r.active)&&enemies[2].alive&&player.x>4380&&!guardianGateShown){guardianGateShown=true;showNotice('ÖNCE KALKANLI MUHAFIZI YEN')}
 if(memories.every(m=>m.found)&&relays.every(r=>r.active)&&!enemies[2].alive&&player.x>4380&&!boss.active&&boss.alive){boss.active=true;sfx('boss');showDialogue([['BİLİNMEYEN','Son kapının bekçisi. Onu geçmeden çıkış yok.'],['ARIN','O zaman yolumu açacağım.']]);showNotice('SON KARŞILAŞMA')}
 if(boss.active&&boss.alive&&ui.dialogue.hidden){boss.hit=Math.max(0,boss.hit-dt);boss.cooldown=Math.max(0,boss.cooldown-dt);const dx=player.x+player.w/2-boss.x,dist=Math.abs(dx);if(boss.lunge>0){const wasLunging=boss.lunge;boss.lunge=Math.max(0,boss.lunge-dt);boss.x=clamp(boss.x+boss.attackDir*(boss.hp<=3?510:390)*dt,4440,4720);if(wasLunging>0&&boss.lunge===0){bossWave.x=boss.x;bossWave.r=18;bossWave.life=.72;bossWave.active=true;bossWave.hit=false;bossWave.pulses=boss.hp<=3?2:1;bossWave.delay=0;emit(boss.x,682,'#d98f7c',18)}}else if(boss.windup>0){boss.windup-=dt;if(boss.windup<=0){boss.lunge=boss.hp<=3?.4:.32;boss.cooldown=boss.hp<=3?1.05:1.45;sfx('boss')}}else if(dist<(boss.hp<=3?380:310)&&boss.cooldown<=0&&player.y>570){boss.windup=boss.hp<=3?.68:.92;boss.attackDir=Math.sign(dx)||-1;emit(boss.x+boss.attackDir*48,682,'#efad91',5)}if(boss.lunge>0&&rectsOverlap({x:player.x+5,y:player.y+8,w:player.w-10,h:player.h-8},{x:boss.x-30,y:605,w:60,h:80}))damage(false,boss.x);if(bossWave.active){if(bossWave.delay>0)bossWave.delay=Math.max(0,bossWave.delay-dt);else{const previousRadius=bossWave.r;bossWave.life-=dt;bossWave.r+=520*dt;const waveDistance=Math.abs(player.x+player.w/2-bossWave.x);if(!bossWave.hit&&player.grounded&&waveDistance>=previousRadius-35&&waveDistance<=bossWave.r+20){bossWave.hit=true;damage(false,bossWave.x)}if(bossWave.life<=0){if(bossWave.pulses>1){bossWave.pulses--;bossWave.r=18;bossWave.life=.72;bossWave.hit=false;bossWave.delay=.4;emit(bossWave.x,682,'#e7a08d',14)}else bossWave.active=false}}}}
  for(const cp of checkpoints){if(!cp.active&&player.grounded&&Math.abs(player.y+player.h-690)<8&&Math.abs(player.x-cp.x)<22)activateCheckpoint(cp)}
 for(const m of memories){if(!m.found&&Math.abs(player.x-m.x)<45&&Math.abs(player.y+35-m.y)<70){input.interact=true;}}
 const didInteract=input.interact;
 if(didInteract){input.interact=false;interact()}
 const scene=!didInteract&&ui.dialogue.hidden?echoScenes.find(v=>!v.seen&&Math.abs(player.x-v.x)<92&&Math.abs(player.y+player.h-646)<90):null;
 if(scene){scene.seen=true;emit(scene.x,625,'#b8a5e8',22);saveGame();showDialogue(scene.lines)}
 const count=memories.filter(m=>m.found).length;
 $('goal').textContent=count<3?'Anı parçalarını bul · '+count+'/3':!relays.every(r=>r.active)?'Sinyal düğümlerini etkinleştir · '+relays.filter(r=>r.active).length+'/3':enemies[2].alive?'Kalkanlı Muhafızı yen':boss.alive?'Gölgeyi yen ve çıkışa ulaş':'ÇIKIŞA ULAŞ';
 const zoneIndex=cameraZones.findIndex(z=>player.x+player.w/2>=z.x&&player.x+player.w/2<z.x+z.w);if(zoneIndex!==currentZone&&zoneIndex>=0&&noticeTimer<=0){currentZone=zoneIndex;showNotice('BÖLGE · '+zoneNames[zoneIndex])}
 camera=lerp(camera,clamp(player.x-W*.34,0,worldWidth-W),Math.min(1,dt*5));
 for(let i=particles.length-1;i>=0;i--){const p=particles[i];p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=450*dt;p.life-=dt;if(p.life<=0)particles.splice(i,1)}
 if(noticeTimer>0){noticeTimer-=dt;if(noticeTimer<=0)ui.notice.style.opacity='0'}
 if(flashTimer>0){flashTimer-=dt;ui.flash.style.opacity=String(Math.max(0,flashTimer/.22)*(player.hp<=1?.52:.28))}else ui.flash.style.opacity='0';
 if(player.x>4800&&memories.every(m=>m.found)&&relays.every(r=>r.active)&&!boss.alive){finishGame()}
}
function finishGame(){if(mode==='ending')return;gameCompleted=true;saveGame();const found=echoes.filter(e=>e.found).length+archives.filter(a=>a.read).length+fieldLogs.filter(a=>a.read).length+echoScenes.filter(a=>a.seen).length;const total=12;const perfect=found===total;const title=$('ending-title'),overline=$('ending-overline'),copy=$('ending-copy'),stats=$('ending-stats');if(perfect){overline.textContent='BÖLÜM 01 · TAM HAFIZA';title.innerHTML='Hiçbir şey<br><em>kaybolmadı.</em>';copy.textContent='Bütün yankıları, kayıtları ve anı izlerini bir araya getirdin. Gölge sustu; ama bu kez gerçeğin hiçbir parçası geride kalmadı.'}else if(echoMastery){overline.textContent='BÖLÜM 01 · YANKI USTASI';title.innerHTML='Sesini<br><em>hatırladın.</em>';copy.textContent='Üç gizli yankıyı da buldun. İstasyonun susturduğu sesler artık yalnızca karanlığın içinde değil.'}else{overline.textContent='BÖLÜM 01 · SON';title.innerHTML='Birisi<br><em>bekliyor.</em>';copy.textContent='Gölge sustu. Fakat istasyonun bütün sırları çözülmedi. Uzakta, senin sesinle konuşan sinyal hâlâ bekliyor.'}stats.textContent='KEŞİF · '+found+' / '+total+' İZ\nYANKI '+echoes.filter(e=>e.found).length+'/3 · ARŞİV '+archives.filter(a=>a.read).length+'/3\nSAHA '+fieldLogs.filter(a=>a.read).length+'/3 · ANI '+echoScenes.filter(a=>a.seen).length+'/3';stats.style.display='block';stats.style.whiteSpace='pre-line';stats.style.lineHeight='1.9';mode='ending';stopAmbience();sfx('relay');ui.touch.hidden=true;ui.ending.hidden=false}
function emit(x,y,color,n){for(let i=0;i<n&&particles.length<260;i++){const a=Math.random()*Math.PI*2,s=35+Math.random()*180;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.35+Math.random()*.55,color,size:2+Math.random()*4})}}
function drawBackground(){
 const sky=ctx.createLinearGradient(0,0,0,H);sky.addColorStop(0,'#132b36');sky.addColorStop(.55,'#0b1b26');sky.addColorStop(1,'#080f17');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 // distant station arches and columns
 for(let i=0;i<12;i++){const x=((i*260-camera*.22)% (W+300)+W+300)%(W+300)-100;ctx.fillStyle='#1b343d';ctx.fillRect(x,125,26,490);ctx.fillStyle='#29434a';ctx.fillRect(x-18,120,62,14);ctx.strokeStyle='#45615f';ctx.lineWidth=3;ctx.beginPath();ctx.arc(x+90,300,100,Math.PI,Math.PI*2);ctx.stroke()}
 // overhead cable lines
 for(let i=0;i<4;i++){line(0,90+i*23,W,90+i*23,'#263e46',2)}
 // distant lamps
 for(let i=0;i<7;i++){let x=((i*290-camera*.32)%W+W)%W;glow(x,185,120,'rgba(108,208,190,ALPHA)',.12);rounded(x-3,125,6,18,2,'#9bc7b8')}
 // signboards
 for(let i=0;i<5;i++){let x=((i*410-camera*.45)% (W+500)+W+500)%(W+500)-80;rounded(x,260,145,50,4,'#10232c');ctx.strokeStyle='#45615c';ctx.strokeRect(x,260,145,50);ctx.fillStyle='#d0b68e';ctx.font='600 12px DM Sans';ctx.fillText(i%2?'ÇIKIŞ  →':'HAT 09',x+17,290)}
}
function drawWorld(){
 ctx.save();ctx.translate(-camera,0);
 // back wall texture panels
 for(let x=0;x<worldWidth;x+=190){ctx.fillStyle=x%380?'#142a33':'#172f37';ctx.fillRect(x,405,180,220);line(x,410,x+170,410,'#355159',2);line(x+18,435,x+18,600,'#243f46',2)}
 // Three station wings have distinct wall signage and light signatures.
 const wingSigns=[
  {x:150,title:'01 / SERVİS TÜNELLERİ',sub:'ERİŞİM: SINIRLI',accent:'#d2a56e'},
  {x:1850,title:'02 / HAFIZA LABORATUVARI',sub:'ARŞİV SİSTEMİ: KARARSIZ',accent:'#83cdbb'},
  {x:3550,title:'03 / SİNYAL ÇEKİRDEĞİ',sub:'UYARI: YÜKSEK ENERJİ',accent:'#c88c91'}
 ];
 for(let i=0;i<wingSigns.length;i++){
  const sign=wingSigns[i],pulse=.72+Math.sin(time*2+i)*.08;
  rounded(sign.x,455,340,68,5,'#0b1b23');
  ctx.strokeStyle=sign.accent;ctx.globalAlpha=.7;ctx.lineWidth=2;ctx.strokeRect(sign.x,455,340,68);ctx.globalAlpha=1;
  ctx.fillStyle=sign.accent;ctx.fillRect(sign.x+13,468,4,40);
  ctx.globalAlpha=pulse;glow(sign.x+321,472,23,'rgba(132,225,195,ALPHA)',.24);ctx.globalAlpha=1;
  ctx.fillStyle='#e0e8dc';ctx.font='bold 15px DM Sans';ctx.fillText(sign.title,sign.x+27,482);
  ctx.fillStyle=sign.accent;ctx.font='bold 9px DM Sans';ctx.fillText(sign.sub,sign.x+27,502);
  for(let k=0;k<3;k++){ctx.fillStyle=k===i?'#e4c58e':'#40575a';ctx.fillRect(sign.x+278+k*13,498,7,4)}
 }
 // Residual memory projections: three fleeting figures embedded in the station.
 for(let i=0;i<echoScenes.length;i++){
  const scene=echoScenes[i],seen=scene.seen,flicker=.48+Math.sin(time*5+i*2)*.16+(Math.sin(time*13+i)*.06);
  ctx.globalAlpha=flicker;
  glow(scene.x,646,seen?24:52,'rgba(160,190,224,ALPHA)',seen?.07:.2);
  rounded(scene.x-13,596,26,48,10,'#7599b0');
  ctx.fillStyle='#b8d5e5';ctx.beginPath();ctx.arc(scene.x,584,11,0,Math.PI*2);ctx.fill();
  rounded(scene.x-23,624,46,7,3,'#9bbdca');
  ctx.globalAlpha=.34;
  line(scene.x-28,580,scene.x-28,651,'#a6c8dc',2);line(scene.x+28,580,scene.x+28,651,'#a6c8dc',2);
  ctx.globalAlpha=1;
  if(!seen){ctx.fillStyle='#c8deed';ctx.font='bold 9px DM Sans';ctx.fillText('ANI İZİ',scene.x-18,565)}
 }
 // platform surfaces
 for(const p of platforms){const gr=ctx.createLinearGradient(0,p.y,0,p.y+220);gr.addColorStop(0,'#52645e');gr.addColorStop(.035,'#283d40');gr.addColorStop(.3,'#172b34');gr.addColorStop(1,'#09131b');ctx.fillStyle=gr;ctx.fillRect(p.x,p.y,p.w,260);ctx.fillStyle='#8a9c89';ctx.fillRect(p.x,p.y,p.w,4);for(let x=p.x+10;x<p.x+p.w;x+=62){line(x,p.y+25,x+32,p.y+25,'#2c4549',2);line(x+9,p.y+42,x+9,p.y+68,'#223a40',2)}}
 // tracks and sleepers
 for(let x=0;x<worldWidth;x+=60){ctx.fillStyle='#4b4e49';ctx.fillRect(x,790,36,8)}line(0,785,worldWidth,785,'#7b8980',4);line(0,810,worldWidth,810,'#4a5b5a',4);
 // pillars and warning stripes
 for(let x=280;x<worldWidth;x+=620){ctx.fillStyle='#243d43';ctx.fillRect(x,455,52,235);ctx.fillStyle='#52645e';ctx.fillRect(x-7,450,66,12);for(let j=0;j<5;j++){ctx.fillStyle=j%2?'#d3a66e':'#26383b';ctx.fillRect(x+4+j*9,650,8,20)}}
 // Zone-specific architecture: each wing gets its own machinery language.
 // Service tunnels: exposed amber conduits, pressure gauges and heavy access ribs.
 for(let x=430;x<1580;x+=360){
  rounded(x,535,112,92,5,'#10242b');ctx.strokeStyle='#6c5943';ctx.lineWidth=3;ctx.strokeRect(x,535,112,92);
  line(x+12,551,x+100,551,'#bd8b58',5);line(x+12,560,x+12,612,'#53645a',3);line(x+100,560,x+100,612,'#53645a',3);
  for(let k=0;k<4;k++){ctx.fillStyle=k%2?'#d0a06b':'#293d3e';ctx.fillRect(x+18+k*21,575,13,34)}
  glow(x+56,547,27,'rgba(218,160,94,ALPHA)',.12);
  ctx.fillStyle='#d4ae7c';ctx.font='bold 8px DM Sans';ctx.fillText('BASINÇ HATTI',x+17,622);
 }
 // Memory laboratory: suspended archive capsules and cool cyan data columns.
 for(let x=2050;x<3250;x+=300){
  line(x+38,345,x+38,470,'#4c7c79',4);rounded(x,470,76,142,10,'#102b34');
  ctx.strokeStyle='#75cdbb';ctx.lineWidth=2;ctx.strokeRect(x+5,475,66,132);
  rounded(x+13,486,50,104,8,'#173f47');glow(x+38,535,46,'rgba(102,220,204,ALPHA)',.19);
  for(let k=0;k<5;k++){ctx.globalAlpha=.45+Math.sin(time*2+k+x)*.2;line(x+19+k*9,500,x+19+k*9,575,k%2?'#8ce5d2':'#477f85',2)}ctx.globalAlpha=1;
  ctx.fillStyle='#9bdccc';ctx.font='bold 8px DM Sans';ctx.fillText('ARŞİV PODU',x+8,624);
 }
 // Signal core: thick red power trunks, insulated couplers and reactor coils.
 for(let x=3740;x<4980;x+=310){
  line(x,350,x,495,'#633f49',13);line(x+8,350,x+8,495,'#c47778',3);
  for(let y=390;y<480;y+=30){rounded(x-14,y,36,12,3,'#29383e');line(x-9,y+6,x+17,y+6,'#d18a85',2)}
  rounded(x-48,510,104,112,8,'#12262f');ctx.strokeStyle='#a45f68';ctx.lineWidth=3;ctx.strokeRect(x-48,510,104,112);
  for(let k=0;k<3;k++){ctx.beginPath();ctx.ellipse(x+4,563,18+k*9,39,0,0,Math.PI*2);ctx.strokeStyle=k===1?'#e2a0a0':'#80515d';ctx.lineWidth=3;ctx.stroke()}
  glow(x+4,563,38,'rgba(218,113,126,ALPHA)',.13);
  ctx.fillStyle='#d59b9a';ctx.font='bold 8px DM Sans';ctx.fillText('GÜÇ AKTARIMI',x-39,636);
 }
 // Boss shockwave rendering belongs in the render pass, not update().
 if(bossWave.active){ctx.save();const warning=bossWave.delay>0;ctx.globalAlpha=(warning?.48+Math.sin(time*34)*.18:clamp(bossWave.life/.72,0,1))*.9;ctx.strokeStyle=warning?'#ffe0bd':'#f0a08d';ctx.lineWidth=warning?8:7;ctx.shadowColor='#ef8d82';ctx.shadowBlur=warning?28:20;ctx.beginPath();ctx.ellipse(bossWave.x,687,bossWave.r,13,0,0,Math.PI*2);ctx.stroke();ctx.strokeStyle='#ffe0bd';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(bossWave.x,687,Math.max(2,bossWave.r-9),7,0,0,Math.PI*2);ctx.stroke();if(warning){ctx.globalAlpha=.8;ctx.fillStyle='#ffe0bd';ctx.font='bold 13px DM Sans';ctx.textAlign='center';ctx.fillText('İKİNCİ DALGA',bossWave.x,650);ctx.textAlign='start'}ctx.restore()}
 // memories
 for(const m of memories){if(m.found)continue;const bob=Math.sin(time*2.3+m.x)*9;glow(m.x,m.y+bob,65,'rgba(238,190,119,ALPHA)',.35);ctx.save();ctx.translate(m.x,m.y+bob);ctx.rotate(time*.55);ctx.fillStyle='#f0c17d';ctx.beginPath();ctx.moveTo(0,-19);ctx.lineTo(13,0);ctx.lineTo(0,19);ctx.lineTo(-13,0);ctx.closePath();ctx.fill();ctx.strokeStyle='#fff0c9';ctx.lineWidth=2;ctx.stroke();ctx.restore()}
  // Hidden echo fragments reward players who explore beyond the main objectives.
 for(const e of echoes){if(e.found)continue;const bob=Math.sin(time*3+e.x)*6;glow(e.x,e.y+bob,52,'rgba(177,151,230,ALPHA)',.28);ctx.save();ctx.translate(e.x,e.y+bob);ctx.rotate(Math.sin(time*1.7)*.18);ctx.fillStyle='#b9a5ed';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(10,-3);ctx.lineTo(7,12);ctx.lineTo(-7,12);ctx.lineTo(-10,-3);ctx.closePath();ctx.fill();ctx.strokeStyle='#eee5ff';ctx.lineWidth=2;ctx.stroke();ctx.restore();ctx.fillStyle='#d9cdf8';ctx.font='bold 10px DM Sans';ctx.fillText('YANKI',e.x-16,e.y-24)}
 // Vertical service lifts: animated platforms with illuminated edges.
 for(const l of lifts){
  glow(l.x+l.w/2,l.y+5,64,'rgba(111,215,198,ALPHA)',.13);
  rounded(l.x,l.y,l.w,l.h,5,'#1a3038');rounded(l.x+5,l.y+3,l.w-10,4,2,'#7bb9a8');
  for(let k=0;k<6;k++){ctx.fillStyle=k%2?'#d5ac75':'#344e50';ctx.fillRect(l.x+10+k*16,l.y+9,10,5)}
  line(l.x+12,l.y+18,l.x+12,l.y+28,'#45645e',2);line(l.x+l.w-12,l.y+18,l.x+l.w-12,l.y+28,'#45645e',2);
 }
 // first-aid supplies are placed on raised side platforms.
 for(const m of medkits){if(m.used)continue;glow(m.x,m.y,54,'rgba(125,229,190,ALPHA)',.2);rounded(m.x-13,m.y-13,26,26,5,'#d7e6d8');rounded(m.x-4,m.y-10,8,20,2,'#4d9c83');rounded(m.x-10,m.y-4,20,8,2,'#4d9c83');ctx.fillStyle='#d4f4e5';ctx.font='bold 10px DM Sans';ctx.fillText('İLK YARDIM',m.x-34,m.y-23)}
 // optional story archives: glowing terminals reward exploration.
 for(let i=0;i<archives.length;i++){const a=archives[i];glow(a.x,618,a.read?28:58,a.read?'rgba(112,154,145,ALPHA)':'rgba(133,224,203,ALPHA)',a.read?.07:.2);rounded(a.x-22,548,44,88,5,'#192f38');rounded(a.x-16,558,32,29,3,a.read?'#405b58':'#4d8277');ctx.fillStyle=a.read?'#829b91':'#a8f0d8';ctx.fillRect(a.x-10,566,20,4);ctx.fillRect(a.x-10,576,13,3);line(a.x-15,614,a.x+15,614,'#6f958a',2);if(!a.read){ctx.strokeStyle='#a4e8d1';ctx.lineWidth=2;ctx.beginPath();ctx.arc(a.x,548,29+Math.sin(time*3+i)*3,Math.PI,Math.PI*2);ctx.stroke();ctx.fillStyle='#d5f7e8';ctx.font='bold 11px DM Sans';ctx.fillText('KAYIT',a.x-17,530)}}
 // Optional field recordings: small violet recorders, separate from mandatory archives.
 for(const log of fieldLogs){glow(log.x,616,log.read?22:46,'rgba(183,153,226,ALPHA)',log.read?.06:.2);rounded(log.x-15,578,30,52,5,'#25253b');rounded(log.x-10,584,20,20,3,log.read?'#55506b':'#8974b0');ctx.fillStyle=log.read?'#a39bb8':'#e0c9ff';ctx.beginPath();ctx.arc(log.x,594,5,0,Math.PI*2);ctx.fill();line(log.x-8,615,log.x+8,615,'#aaa0c8',2);if(!log.read){ctx.strokeStyle='#c9adf1';ctx.lineWidth=2;ctx.beginPath();ctx.arc(log.x,578,22+Math.sin(time*3+log.x)*2,Math.PI,Math.PI*2);ctx.stroke();ctx.fillStyle='#e3d5ff';ctx.font='bold 9px DM Sans';ctx.fillText('SAHA KAYDI',log.x-28,566)}}
 // sequential signal relay puzzle
 for(let i=0;i<relays.length;i++){const r=relays[i],ready=memories.every(m=>m.found)&&!r.active&&(i===0||relays[i-1].active);glow(r.x,622,r.active?82:ready?58:34,r.active?'rgba(132,232,195,ALPHA)':'rgba(210,166,112,ALPHA)',r.active?.34:ready?.22:.08);rounded(r.x-17,585,34,78,6,r.active?'#315d54':'#243b43');rounded(r.x-11,596,22,19,4,r.active?'#a3e8c7':'#526c6c');ctx.fillStyle=r.active?'#d8ffdf':'#d4ad78';ctx.fillRect(r.x-5,602,10,7);ctx.fillStyle='#c6d4c8';ctx.font='bold 12px DM Sans';ctx.fillText('S'+(i+1),r.x-8,578);if(ready){ctx.strokeStyle='#a4e8d1';ctx.lineWidth=2;ctx.beginPath();ctx.arc(r.x,622,29+Math.sin(time*4)*4,0,Math.PI*2);ctx.stroke()}}
 // station set dressing: benches, signal cabinets and cable trays
 for(let x=180;x<worldWidth;x+=880){
   rounded(x,610,150,12,3,'#263c40');rounded(x+8,622,10,38,2,'#172a31');rounded(x+132,622,10,38,2,'#172a31');
   rounded(x+190,500,42,120,4,'#1a3038');ctx.strokeStyle='#48645f';ctx.strokeRect(x+190,500,42,120);
   for(let k=0;k<3;k++){ctx.fillStyle=k===1?'#d4a56c':'#52736d';ctx.fillRect(x+200,515+k*18,20,5)}
   line(x+240,440,x+240,690,'#253e45',5);
 }
 // ceiling pipes and hanging lamps
 for(let x=0;x<worldWidth;x+=320){line(x,345,x+250,345,'#40575a',8);line(x+12,354,x+12,390,'#263d43',4);glow(x+128,405,76,'rgba(124,211,191,ALPHA)',.08);rounded(x+116,392,24,7,3,'#91b9a7')}
 // Maintenance panels permanently disable nearby steam lines after their archive is read.
 for(const p of maintenancePanels){const off=hazardBypasses[p.hazard];glow(p.x,615,off?38:58,off?'rgba(132,232,195,ALPHA)':'rgba(210,166,112,ALPHA)',off?.12:.22);rounded(p.x-18,570,36,66,5,'#1a3038');rounded(p.x-12,580,24,22,3,off?'#8ce5d2':'#a87852');ctx.fillStyle=off?'#d8ffdf':'#f0c17d';ctx.fillRect(p.x-6,587,12,5);line(p.x-10,615,p.x+10,615,off?'#8ce5d2':'#bd8e5f',3);ctx.fillStyle='#c6d4c8';ctx.font='bold 10px DM Sans';ctx.fillText(off?'KAPALI':'BAKIM',p.x-21,558)}
 // warning floor grates / steam hazards
 for(const h of hazards){
   const state=hazardState(h),pulse=.55+Math.sin(time*5+h.phase)*.25,cx=h.x+h.w/2;
   // Recessed industrial vent with clear state markings.
   rounded(h.x-9,674,h.w+18,25,4,'#101d22');ctx.fillStyle=state.disabled?'#285548':'#34464a';ctx.fillRect(h.x-5,678,h.w+10,13);
   ctx.fillStyle=state.disabled?'#65c5a0':state.active?'#e17b68':state.warning?'#e6bd78':'#637b78';ctx.fillRect(h.x-7,671,5,5);ctx.fillRect(h.x+h.w+2,671,5,5);
   for(let k=0;k<6;k++){ctx.fillStyle=state.disabled?'#39715c':(k%2?'#d4a66d':'#25383b');ctx.fillRect(h.x+k*(h.w/6),681,h.w/9,9)}
   // Raised warning pylons and a readable status lamp.
   for(const side of [-1,1]){const px=cx+side*(h.w/2+8);rounded(px-4,642,8,32,2,'#263b40');glow(px,649,16,state.disabled?'rgba(112,214,174,ALPHA)':state.active?'rgba(239,105,86,ALPHA)':state.warning?'rgba(232,189,128,ALPHA)':'rgba(113,151,145,ALPHA)',state.disabled?.2:state.active?.65:state.warning?.5:.14);ctx.fillStyle=state.disabled?'#83d6b3':state.active?'#f28b70':state.warning?'#f0ce91':'#829b94';ctx.fillRect(px-2,647,4,5)}
   glow(cx,660,48,state.disabled?'rgba(112,214,174,ALPHA)':state.active?'rgba(225,103,82,ALPHA)':'rgba(214,173,112,ALPHA)',state.disabled?.1:state.active?.5:state.warning?.3:.06);
   if(state.warning||state.active){ctx.globalAlpha=.55+Math.sin(time*18)*.3;ctx.strokeStyle=state.active?'#f18b72':'#e8bd80';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(h.x-4,668);ctx.lineTo(h.x+h.w+4,668);ctx.stroke();ctx.globalAlpha=1}
   if(state.active){for(let k=0;k<4;k++){const jetX=h.x+10+k*(h.w-20)/3,jetH=24+Math.sin(time*24+k)*7;ctx.globalAlpha=.7+Math.sin(time*30+k)*.2;ctx.fillStyle=k%2?'#efb27c':'#e77f69';ctx.beginPath();ctx.moveTo(jetX-5,675);ctx.lineTo(jetX,675-jetH);ctx.lineTo(jetX+5,675);ctx.closePath();ctx.fill();ctx.globalAlpha=1}}
   for(let k=0;k<4;k++){const rise=(time*75+k*24+h.phase*35)%70;ctx.globalAlpha=(1-rise/70)*(state.active?.38:state.warning?.13:.02);ctx.fillStyle=state.active?'#e7b18a':'#a5c6b7';ctx.beginPath();ctx.ellipse(h.x+12+k*17,655-rise,5+rise*.07,10+rise*.12,0,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
   ctx.fillStyle=state.disabled?'#8ed9b7':state.active?'#f09a7f':state.warning?'#f0cf96':'#809a92';ctx.font='bold 8px DM Sans';ctx.fillText(state.disabled?'BYPASS':state.active?'AKTİF':state.warning?'UYARI':'BASINÇ',h.x-3,637);
 }
 // checkpoints
 for(const cp of checkpoints){glow(cp.x,630,cp.active?70:38,'rgba(126,225,203,ALPHA)',cp.active?.24:.08);rounded(cp.x-8,632,16,58,3,cp.active?'#8ce5d2':'#526b69');}
 // final gate
 rounded(4840,465,30,220,5,boss.alive?'#263d42':'#6c927e');rounded(4830,455,50,14,4,'#b69a70');if(!boss.alive){glow(4855,570,100,'rgba(135,232,190,ALPHA)',.32);ctx.fillStyle='#d2f2d9';ctx.font='bold 16px DM Sans';ctx.fillText('ÇIKIŞ',4815,440)}
 // enemies
 if(boss.active&&boss.alive){ctx.save();ctx.translate(boss.x,0);glow(0,640,boss.lunge>0?132:boss.windup>0?115:82,'rgba(198,104,111,ALPHA)',boss.lunge>0?.52:boss.windup>0?.4:.24);if(boss.lunge>0){ctx.save();ctx.globalAlpha=.62;ctx.strokeStyle=boss.hp<=3?'#f28e7d':'#c9787d';ctx.lineWidth=boss.hp<=3?10:7;ctx.shadowColor='#ef8d82';ctx.shadowBlur=22;ctx.beginPath();ctx.moveTo(-boss.attackDir*18,638);ctx.lineTo(-boss.attackDir*112,638);ctx.stroke();ctx.restore()}if(boss.hp<=3){const rage=.5+Math.sin(time*9)*.18;ctx.globalAlpha=.35+rage*.28;ctx.strokeStyle='#ef9b86';ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,640,53+Math.sin(time*7)*5,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=.42+rage*.2;ctx.strokeStyle='#ffbd9b';ctx.lineWidth=2;for(let k=0;k<3;k++){const a=time*(1.8+k*.32)+k*Math.PI*2/3;ctx.beginPath();ctx.ellipse(Math.cos(a)*27,638+Math.sin(a)*19,31,9,a*.35,0,Math.PI*2);ctx.stroke();const ox=Math.cos(a)*58,oy=638+Math.sin(a)*34;glow(ox,oy,18,'rgba(255,139,119,ALPHA)',.42+rage*.2);ctx.fillStyle='#ffd0ad';ctx.beginPath();ctx.arc(ox,oy,3.5,0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1}if(boss.windup>0){const charge=clamp(1-boss.windup/(boss.hp<=3?.68:.92),0,1);ctx.globalAlpha=.5+Math.sin(time*22)*.3;ctx.strokeStyle=boss.hp<=3?'#ff9b83':'#f1b08d';ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,642,72,-Math.PI*.85,Math.PI*.85);ctx.stroke();ctx.globalAlpha=.9;ctx.lineWidth=4;ctx.beginPath();ctx.arc(0,642,82,-Math.PI/2,-Math.PI/2+charge*Math.PI*2);ctx.stroke();ctx.globalAlpha=1;ctx.strokeStyle='#efaa91';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(boss.attackDir*35,680);ctx.lineTo(boss.attackDir*190,680);ctx.stroke();ctx.fillStyle='#ffe0bd';ctx.beginPath();ctx.arc(boss.attackDir*190,680,7,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}if(boss.hit>0){const impact=clamp(boss.hit/.34,0,1);ctx.save();ctx.globalAlpha=impact*.85;ctx.strokeStyle='#ffe0c8';ctx.lineWidth=3+impact*3;ctx.shadowColor='#f2a18d';ctx.shadowBlur=18;ctx.beginPath();ctx.ellipse(0,638,43+impact*13,57+impact*8,0,0,Math.PI*2);ctx.stroke();ctx.restore();glow(0,638,88,'rgba(244,157,137,ALPHA)',impact*.38)}rounded(-30,590,60,92,13,boss.hit>0?'#d7b2a0':'#17252d');rounded(-25,605,50,38,9,'#35494d');ctx.fillStyle='#e4b17e';ctx.fillRect(-17,615,9,5);ctx.fillRect(8,615,9,5);line(-24,640,-47,670,'#263b40',12);line(24,640,47,670,'#263b40',12);rounded(-37,674,27,12,4,'#111c24');rounded(12,674,27,12,4,'#111c24');ctx.restore();ctx.save();ctx.translate(boss.x-70,525);rounded(0,0,140,10,4,'#1b2a30');rounded(2,2,136*(boss.hp/boss.maxHp),6,3,'#d78375');ctx.fillStyle='#f0d8b5';ctx.font='bold 13px DM Sans';ctx.fillText('GÖLGE',0,-9);ctx.restore()}
 for(let ei=0;ei<enemies.length;ei++){
  const e=enemies[ei];if(!e.alive)continue;
  ctx.save();ctx.translate(e.x,0);
  const ranged=ei===1,guardian=ei===2;
  const stride=Math.sin(time*8+e.x*.02)*((e.lunge>0||e.windup>0)?3:1);
  const recoil=e.hit>0?Math.sin((e.hit/.3)*Math.PI)*5:0;
  const accent=ranged?'#83dce8':guardian?'#c1d2d0':'#e9a477';
  glow(0,650,e.lunge>0?(guardian?104:72):e.windup>0?82:55,ranged?'rgba(112,185,207,ALPHA)':guardian?'rgba(151,183,185,ALPHA)':'rgba(216,111,103,ALPHA)',e.lunge>0?(guardian?.48:.32):e.windup>0?.38:.2);
  if(e.windup>0){const totalWindup=guardian?.86:ranged?.72:.58,remaining=clamp(e.windup/totalWindup,0,1),pulse=.5+Math.sin(time*28)*.22,targetX=e.attackDir*(ranged?430:guardian?170:92),targetY=ranged?637:680;ctx.globalAlpha=.3+pulse;ctx.strokeStyle=accent;ctx.lineWidth=3;ctx.beginPath();ctx.arc(0,650,42,-Math.PI*.9,Math.PI*.9);ctx.stroke();ctx.globalAlpha=.22;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,650,31,-Math.PI/2,Math.PI*1.5);ctx.stroke();ctx.globalAlpha=.9;ctx.strokeStyle=accent;ctx.lineWidth=5;ctx.beginPath();ctx.arc(0,650,31,-Math.PI/2,-Math.PI/2+(1-remaining)*Math.PI*2);ctx.stroke();ctx.globalAlpha=.65+pulse*.35;ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.attackDir*24,targetY);ctx.lineTo(targetX,targetY);ctx.stroke();ctx.beginPath();ctx.arc(targetX,targetY,8+pulse*3,0,Math.PI*2);ctx.stroke();ctx.beginPath();ctx.moveTo(targetX-12,targetY);ctx.lineTo(targetX+12,targetY);ctx.moveTo(targetX,targetY-12);ctx.lineTo(targetX,targetY+12);ctx.stroke();ctx.globalAlpha=1}
  ctx.translate(-recoil,0);ctx.rotate(e.lunge>0?(guardian?-.2:-.12)*e.attackDir:e.windup>0?.09*e.dir:0);
  if(ranged){
   // Slim signal hunter, shoulder receiver and energized arm cannon.
   rounded(-15,618,30,61,7,e.hit?'#c79a85':'#203c4a');rounded(-19,627,9,34,4,'#365b68');rounded(10,627,9,34,4,'#365b68');rounded(-11,633,22,23,5,'#315b68');
   line(-8,620,-18,603,'#7ba9b1',4);rounded(-22,594,12,20,4,'#263d4b');glow(-16,595,19,'rgba(105,216,235,ALPHA)',.28);ctx.fillStyle='#a5f2f4';ctx.beginPath();ctx.arc(-16,595,4,0,Math.PI*2);ctx.fill();
   line(13,639,28,626,'#6d9ba5',5);glow(31,621,22,'rgba(119,213,232,ALPHA)',.42);ctx.fillStyle='#b8f5fa';ctx.beginPath();ctx.arc(31,621,6,0,Math.PI*2);ctx.fill();
  }else if(guardian){
   // Heavy plated guardian; its shield stays on the side facing the player.
   rounded(-22,617,44,64,8,e.hit?'#c79a85':'#34464a');rounded(-18,625,36,27,5,'#657a78');rounded(-13,635,26,18,4,'#263b42');rounded(-25,610,16,16,4,'#526c6d');rounded(9,610,16,16,4,'#526c6d');
   line(-13,619,-21,603,'#a7b8ad',5);line(13,619,21,603,'#a7b8ad',5);
   ctx.save();ctx.translate(e.dir*25,648);rounded(-7,-25,14,50,4,e.windup>0?'#e0c08b':'#78969a');rounded(-4,-20,8,40,2,'#314d54');line(0,-16,0,16,'#d5e1d9',2);ctx.restore();
   if(e.hit>0){glow(e.dir*25,648,34,'rgba(157,226,220,ALPHA)',clamp(e.hit/.3,0,1)*.55);ctx.save();ctx.translate(e.dir*25,648);ctx.strokeStyle='rgba(205,250,241,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.roundRect(-10,-28,20,56,5);ctx.stroke();ctx.restore()}
   ctx.fillStyle='#d5e8dc';ctx.fillRect(-8,641,5,3);ctx.fillRect(4,641,5,3);
  }else{
   // Ragged tunnel stalker with hooked melee limb and exposed shoulder plates.
   rounded(-18,622,36,59,8,e.hit?'#c79a85':e.windup>0?'#69434a':'#382e38');rounded(-14,634,28,20,5,'#9b6460');rounded(-20,627,9,27,4,'#4d3940');rounded(11,627,9,27,4,'#4d3940');
   line(-12,627,-25,616,'#a16d61',7);line(12,640,29,620,'#bd9272',6);line(-18,624,-24,612,'#d18e72',3);line(18,627,27,612,'#d18e72',3);
   ctx.fillStyle='#ffca83';ctx.fillRect(-9,641,6,3);ctx.fillRect(4,641,6,3);
  }
  ctx.save();ctx.translate(-8,674);ctx.rotate(stride*.035);rounded(-7,0,12,16,3,'#172a32');ctx.restore();ctx.save();ctx.translate(8,674);ctx.rotate(-stride*.035);rounded(-5,0,12,16,3,'#172a32');ctx.restore();
  if(e.hit>0){const impact=clamp(e.hit/.3,0,1);ctx.globalAlpha=.78;ctx.strokeStyle='#fff0dc';ctx.lineWidth=2+impact*2;ctx.beginPath();ctx.arc(0,646,27+impact*8,-Math.PI*.8,Math.PI*.8);ctx.stroke();line(-22,648,-35,637,'#ffe0ce',2);line(20,650,34,640,'#ffe0ce',2);ctx.globalAlpha=1;glow(0,646,48,'rgba(255,210,180,ALPHA)',impact*.3)}
  if(e.windup>0){const totalWindup=guardian?.86:ranged?.72:.58;ctx.fillStyle='#e9b17b';ctx.fillRect(-20,604,40,3);ctx.fillStyle='#f7d7a6';ctx.fillRect(-20,604,40*clamp(1-e.windup/totalWindup,0,1),3)}
  ctx.fillStyle='rgba(5,12,17,.85)';ctx.fillRect(-23,592,46,5);ctx.fillStyle=accent;ctx.fillRect(-21,593,42*(e.hp/(ei===0?2:guardian?4:3)),3);
  ctx.fillStyle='#d7e3dc';ctx.font='bold 8px DM Sans';ctx.textAlign='center';ctx.fillText(ranged?'SİNYAL AVCISI':guardian?'KALKANLI MUHAFIZ':'TÜNEL AVCISI',0,584);ctx.textAlign='left';
  ctx.restore();
 }
 for(const p of projectiles){if(p.delay>0){const pulse=.45+.25*Math.sin(time*24);ctx.save();ctx.globalAlpha=pulse*.48;line(p.x,p.y,p.x+Math.sign(p.vx)*76,p.y,'#83dce8',2);ctx.restore();glow(p.x,p.y,24,'rgba(119,213,232,ALPHA)',pulse*.42);ctx.fillStyle='#b8f5fa';ctx.beginPath();ctx.arc(p.x,p.y,6+pulse*2,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e2ffff';ctx.lineWidth=1.5;ctx.stroke();continue}ctx.save();ctx.globalAlpha=.65;line(p.x-p.vx*.055,p.y,p.x,p.y,p.reflected?'#f4d58a':'#68bdcf',5);ctx.restore();glow(p.x,p.y,38,p.reflected?'rgba(244,213,138,ALPHA)':'rgba(119,213,232,ALPHA)',.42);ctx.fillStyle=p.reflected?'#ffe5a5':'#9be9ef';ctx.beginPath();ctx.arc(p.x,p.y,9,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e2ffff';ctx.lineWidth=2;ctx.stroke()}
 drawPlayer();
 for(const p of particles){const a=clamp(p.life,0,1),tail=clamp(Math.hypot(p.vx,p.vy)/220,.25,1);ctx.globalAlpha=a*.72;ctx.strokeStyle=p.color;ctx.lineWidth=Math.max(1,p.size*.62);ctx.beginPath();ctx.moveTo(p.x-p.vx*.045*tail,p.y-p.vy*.045*tail);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.globalAlpha=a;ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.size*(.45+.55*a),0,Math.PI*2);ctx.fill()}ctx.globalAlpha=1;
 ctx.restore();
}
function drawPlayer(){
 ctx.save();ctx.translate(player.x+player.w/2,player.y+player.h/2);
 if(player.invuln>0&&Math.floor(time*18)%2===0)ctx.globalAlpha=.28;
 ctx.scale(player.attackTime>0?player.attackDir:player.face,1);
 const moving=Math.abs(player.vx)>15&&player.grounded;
 const stride=moving?Math.sin(player.walk*1.8):0;
 const airborne=!player.grounded;const bob=player.grounded?(moving?Math.abs(stride)*2:Math.sin(time*2)*.8):0;
 const slash=player.attackTime>0;const attackPhase=slash?1-player.attackTime/.24:0;
 ctx.translate(slash?Math.sin(attackPhase*Math.PI)*3:0,bob);
 if(airborne)ctx.rotate(clamp(player.vy/1800,-.22,.28));
 // Ground shadow and soft flashlight spill
 ctx.save();ctx.scale(1,.22);glow(0,195,42,'rgba(0,0,0,ALPHA)',.65);ctx.restore();
 // Dash trail and glow
 if(player.dashTime>0){glow(-38,0,68,'rgba(116,220,202,ALPHA)',.38);line(-58,-15,-24,-15,'#9bf2dd',3);line(-52,0,-18,0,'#68c9b7',2);line(-45,14,-15,14,'#9bf2dd',2)}
 // backpack silhouette
 rounded(-22,-14,14,33,5,'#172c32');rounded(-21,-10,11,19,4,'#36534e');
 // legs with separate stride animation
 ctx.save();ctx.translate(-8,18);ctx.rotate(airborne?-.48:stride*.22);rounded(-5,0,11,25,4,'#25363a');rounded(-7,21,16,7,3,'#101b22');ctx.restore();
 ctx.save();ctx.translate(7,18);ctx.rotate(airborne?.42:-stride*.22);rounded(-5,0,11,25,4,'#1c3037');rounded(-6,21,16,7,3,'#101b22');ctx.restore();
 // coat body, collar and utility straps
 rounded(-19,-14,38,37,8,'#1d3c43');rounded(-16,-12,32,31,6,'#31575a');
 ctx.fillStyle='#d3a56e';ctx.fillRect(8,-7,7,9);
 line(-12,-9,10,12,'#a9b7a0',3);line(-11,11,13,-7,'#20383d',2);
 rounded(-4,-14,12,8,3,'#172c31');rounded(-18,-5,8,22,4,'#19343a');
 // left arm
 ctx.save();ctx.translate(-15,-7);ctx.rotate(-.12+stride*.12);rounded(-5,0,10,25,4,'#29484c');rounded(-5,19,10,7,3,'#b38b6e');ctx.restore();
 // flashlight arm and brass torch
 ctx.save();ctx.translate(15,-4);ctx.rotate(slash?-.75-Math.sin(attackPhase*Math.PI)*.72:airborne?-.18:stride*.08);rounded(-4,0,10,23,4,'#29484c');rounded(-3,18,9,7,3,'#b38b6e');ctx.translate(3,22);ctx.rotate(-.1);rounded(-3,-1,23,7,3,'#b89a68');rounded(15,-2,6,9,2,'#d9c18c');ctx.restore();
 // neck, head, hair and recognisable eyebrow bandage
 rounded(-7,-24,14,13,4,'#986f58');
 rounded(-14,-43,28,27,10,'#bd9272');
 ctx.fillStyle='#211f20';ctx.beginPath();ctx.moveTo(-15,-34);ctx.quadraticCurveTo(-17,-53,1,-52);ctx.quadraticCurveTo(18,-52,15,-34);ctx.lineTo(10,-39);ctx.lineTo(4,-44);ctx.lineTo(-3,-39);ctx.lineTo(-12,-37);ctx.closePath();ctx.fill();
 // fringe
 ctx.fillStyle='#292426';ctx.beginPath();ctx.moveTo(-14,-38);ctx.quadraticCurveTo(-4,-49,4,-43);ctx.lineTo(0,-34);ctx.lineTo(-8,-37);ctx.closePath();ctx.fill();
 // face details
 ctx.fillStyle='#392b28';ctx.fillRect(4,-31,4,2);ctx.fillStyle='#f2d0a6';ctx.fillRect(5,-30,2,2);
 line(-10,-24,-2,-23,'#815b4c',2);
 // small pale bandage above eyebrow
 ctx.save();ctx.translate(-7,-35);ctx.rotate(-.22);rounded(-5,-2,12,4,2,'#e6d4bb');line(-1,-2,1,2,'#b99d83',1);ctx.restore();
 // coat hem highlights and amber shoulder patch
 line(-13,17,13,17,'#66857a',2);rounded(10,-11,7,8,2,'#d3a56e');
 // torch beam is subtle, directional and visible against dark station
 glow(48,18,82,'rgba(241,207,143,ALPHA)',.17);
 if(slash){ctx.save();ctx.globalAlpha=Math.sin(attackPhase*Math.PI)*.95;ctx.strokeStyle='#d5fff0';ctx.lineWidth=5;ctx.shadowColor='#8ce5d2';ctx.shadowBlur=22;ctx.beginPath();ctx.arc(18,3,44,-1.12+attackPhase*.22,.78+attackPhase*.22);ctx.stroke();ctx.strokeStyle='#f4d39a';ctx.lineWidth=2;ctx.beginPath();ctx.arc(18,3,51,-.92+attackPhase*.22,.48+attackPhase*.22);ctx.stroke();ctx.restore()}
 if(airborne){ctx.strokeStyle='rgba(172,211,198,.55)';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-20,39);ctx.lineTo(-31,48);ctx.moveTo(-8,42);ctx.lineTo(-16,53);ctx.stroke()}
 ctx.restore();
}
function render(){ctx.clearRect(0,0,W,H);drawBackground();if(mode!=='title'){drawWorld()}if(mode==='title'){// subtle title background scene preview
 ctx.save();ctx.globalAlpha=.18;ctx.translate(-camera*.15,0);for(let i=0;i<9;i++){rounded(i*210+50,480,100,220,6,'#29434a')}ctx.restore()}}
function frame(ts){const dt=Math.min(.033,(ts-last)/1000||0);last=ts;if(mode==='play')update(dt);else time+=dt;render();requestAnimationFrame(frame)}requestAnimationFrame(frame);
if(readSave())$('continue-save').hidden=false;
// touch joystick
const stick=$('stick'),nub=$('nub');let stickPointer=null;function setStick(e){const r=stick.getBoundingClientRect(),portrait=innerHeight>innerWidth,dx=portrait?e.clientY-r.top-r.height/2:e.clientX-r.left-r.width/2,dy=portrait?-(e.clientX-r.left-r.width/2):e.clientY-r.top-r.height/2,max=Math.min(r.width,r.height)*.31,len=Math.hypot(dx,dy),dead=max*.14,mag=Math.min(1,Math.max(0,len-dead)/(max-dead)),scale=len>0?Math.min(1,max/len):0,x=dx*scale,y=dy*scale;input.move=Math.abs(mag)<.035?0:Math.sign(dx)*mag;nub.style.transform='translate('+x+'px,'+y+'px)'}
stick.addEventListener('pointerdown',e=>{e.preventDefault();if(stickPointer!==null)return;stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);setStick(e)});stick.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)setStick(e)});function releaseStick(e){if(e&&e.pointerId!==stickPointer)return;stickPointer=null;input.move=0;nub.style.transform=''}stick.addEventListener('pointerup',releaseStick);stick.addEventListener('pointercancel',releaseStick);stick.addEventListener('lostpointercapture',releaseStick);
document.querySelectorAll('[data-action]').forEach(b=>b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();try{b.setPointerCapture(e.pointerId)}catch(_){}const a=b.dataset.action;if(a==='jump')input.jump=true;if(a==='attack')input.attack=true;if(a==='dash')input.dash=true;if(a==='interact')interact()}));
const heldMoveKeys=new Set();
function refreshKeyboardMove(){const left=heldMoveKeys.has('ArrowLeft')||heldMoveKeys.has('a')||heldMoveKeys.has('A'),right=heldMoveKeys.has('ArrowRight')||heldMoveKeys.has('d')||heldMoveKeys.has('D');input.move=left===right?0:left?-1:1}
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();if(e.repeat)return;if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key)){heldMoveKeys.add(e.key);refreshKeyboardMove()}if([' ','ArrowUp','w','W'].includes(e.key))input.jump=true;if(e.key==='j'||e.key==='J')input.attack=true;if(e.key==='Shift')input.dash=true;if(e.key==='e'||e.key==='E'||e.key==='Enter')interact();if(e.key==='Escape'&&mode==='play')$('pause').click()});
addEventListener('keyup',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' '].includes(e.key))e.preventDefault();heldMoveKeys.delete(e.key);refreshKeyboardMove()});
addEventListener('blur',()=>{heldMoveKeys.clear();input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;stickPointer=null;nub.style.transform='';});
addEventListener('pagehide',()=>{if(mode==='play'&&player.grounded)saveGame()});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&mode==='play'){
  if(player.grounded)saveGame();
  mode='paused';stopAmbience();ui.pause.hidden=false;ui.touch.hidden=true;
  input.move=0;input.jump=false;input.attack=false;input.dash=false;input.interact=false;
  heldMoveKeys.clear();stickPointer=null;nub.style.transform='';
 }
});
