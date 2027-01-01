"use strict";
/* ================= FPS Of School デュエル（CP 1v1） =================
   学校マップはロビーから離れた場所（x+400）に建て、表示を切り替える。
   文章は翻訳調敬語。BGMなし、SEあり。 */
const Battle=(()=>{
const OX=400, FH=4.5; // 学校のオフセット / 1フロアの高さ
const $b=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rand=(a,b)=>a+Math.random()*(b-a);
const pick=arr=>arr[Math.floor(Math.random()*arr.length)];

/* ---------- 武器ステータス（数値はアシスタント決定） ---------- */
const WSTAT={
 assault:{name:"アサルトライフル",icon:"🔫",slot:"main",kind:"gun",dmg:9,rate:8,mag:30,reload:1.6,spread:0.016,auto:true,range:90},
 rpg:{name:"RPG",icon:"🚀",slot:"main",kind:"rocket",dmg:72,rate:0.55,mag:1,reload:2.4,spread:0.004,auto:false,range:90,splash:5.2,speed:34},
 pistol:{name:"拳銃",icon:"🔫",slot:"sub",kind:"gun",dmg:13,rate:4.5,mag:12,reload:1.1,spread:0.012,auto:false,range:80},
 revolver:{name:"リボルバー",icon:"🎯",slot:"sub",kind:"gun",dmg:36,rate:1.25,mag:6,reload:1.9,spread:0.004,auto:false,range:90},
 fist:{name:"拳",icon:"👊",slot:"melee",kind:"melee",dmg:18,rate:2.2,range:2.4},
 knife:{name:"ナイフ",icon:"🔪",slot:"melee",kind:"melee",dmg:32,rate:2.6,range:2.6},
 grenade:{name:"手榴弾",icon:"💣",slot:"utility",kind:"throw",dmg:68,rate:0.8,count:2,splash:5.0,speed:22},
 smoke:{name:"煙幕弾",icon:"🌫️",slot:"utility",kind:"smoke",dmg:0,rate:0.8,count:2,speed:22},
 vacuum:{name:"掃除機",icon:"🔌",slot:"main",kind:"beam",dmg:26,rate:10,range:8.5},
 pan:{name:"フライパン",icon:"🍳",slot:"main",kind:"melee",dmg:48,rate:1.1,range:2.9},
 broom:{name:"ほうき",icon:"🧹",slot:"sub",kind:"melee",dmg:25,rate:1.9,range:3.3},
 mop:{name:"モップ",icon:"🧹",slot:"sub",kind:"melee",dmg:21,rate:1.5,range:3.5,slow:2.2},
 eraser:{name:"黒板消し",icon:"🧽",slot:"melee",kind:"melee",dmg:17,rate:2.4,range:2.6,blind:0.9},
 candle:{name:"ろうそく",icon:"🕯️",slot:"melee",kind:"melee",dmg:15,rate:2.0,range:2.6,burn:3},
 rag:{name:"ぞうきん",icon:"🧺",slot:"utility",kind:"throw",dmg:8,rate:0.9,count:3,speed:24,blind:1.8,slow:2.5},
 chalk:{name:"チョーク",icon:"🖍️",slot:"utility",kind:"throw",dmg:6,rate:1.4,count:5,speed:30,blind:1.4},
 testtube:{name:"薬品の試験管",icon:"🧪",slot:"utility",kind:"throw",dmg:52,rate:0.8,count:2,splash:4.2,speed:23,burn:3}
};
const SLOT_ORDER=["main","sub","melee","utility"];
const SLOT_LABEL={main:"メイン",sub:"サブ",melee:"近接",utility:"ユーティリティ"};
const CP_NAMES=["xXShadowFoxXx","BuilderPro_07","NoobSlayer99","PixelKnight","DragonBuilder","CoolGamer_22","StarPlayer88","MegaBloxKing","TurboNinja_5","HappyBuilder"];
const CP_TYPES={
 rush:{label:"強い武器で攻めてきます",weapon:"rpg"},
 hide:{label:"隠れて待ち伏せします",weapon:"revolver"},
 dodge:{label:"避けるのが上手いです",weapon:"pistol"},
 aim:{label:"エイムが良いです",weapon:"assault"}
};

/* ---------- 状態 ---------- */
const B={
 active:false,phase:"idle", // loadout/countdown/fight/roundEnd/result
 loadout:{main:"assault",sub:"pistol",melee:"fist",utility:"grenade"},
 slotIdx:0,weapons:{},carried:null, // carried: {kind:"desk"|"chair"}
 scoreP:0,scoreC:0,timer:90,countdown:0,roundEndT:0,matchOver:false,
 hpP:150,hpC:150,deadP:false,deadC:false,
 yaw:0,pitch:0,ads:false,firing:false,fireCd:0,reloading:0,
 vy:0,onGround:true,sliding:0,slideUsed:false,walkPhase:0,emoteT:0,emoteId:null,
 blindP:0,slowP:0,burnP:0,blindC:0,slowC:0,burnC:0,burnTickP:0,burnTickC:0,
 roofUnlocked:false,hasKey:false,elevator:null,cp:null,cpChar:null,
 projectiles:[],smokes:[],tracers:[],built:false,shake:0,hitmarkT:0,dmgVinT:0,
 lobbyPos:null,statsCounted:false,spectate:false
};
const PPOS=()=>player.g.position;

/* ---------- DOM / CSS ---------- */
const css=document.createElement("style");
css.textContent=`
#battleUI{position:fixed;inset:0;z-index:30;pointer-events:none;display:none;font-family:inherit}
#vsCard{position:absolute;top:calc(8px + env(safe-area-inset-top));left:50%;transform:translateX(-50%);display:flex;align-items:stretch;gap:6px}
.vsSide{display:flex;align-items:center;gap:7px;background:rgba(16,19,35,.82);border:2px solid rgba(255,255,255,.3);border-radius:13px;padding:5px 10px;min-width:118px}
.vsSide.right{flex-direction:row-reverse}
.vsIcon{width:34px;height:34px;border-radius:9px;display:flex;align-items:center;justify-content:center;font-size:21px;flex:none;border:2px solid rgba(255,255,255,.5)}
.vsScore{font-size:27px;font-weight:900;line-height:1}
.vsHpWrap{flex:1;min-width:0}
.vsName{font-size:12px;font-weight:900;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:118px}
.vsSide.right .vsName{text-align:right}
.vsHpBar{height:9px;background:rgba(255,255,255,.18);border-radius:99px;overflow:hidden}
.vsHp{height:100%;background:linear-gradient(90deg,#5ee06e,#b6ff5e);border-radius:99px;transition:width .15s}
.vsHp.low{background:linear-gradient(90deg,#ff5a6e,#ffb03a)}
#vsTimer{display:flex;align-items:center;background:rgba(16,19,35,.9);border:2px solid rgba(255,255,255,.35);border-radius:13px;padding:5px 14px;font-size:24px;font-weight:900}
#crosshair{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:26px;height:26px}
#crosshair:before,#crosshair:after{content:"";position:absolute;background:rgba(255,255,255,.95);box-shadow:0 0 3px #000}
#crosshair:before{left:12px;top:0;width:2px;height:26px}
#crosshair:after{top:12px;left:0;height:2px;width:26px}
#hitmark{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) rotate(45deg);width:30px;height:30px;display:none}
#hitmark:before,#hitmark:after{content:"";position:absolute;background:#ffd83d;box-shadow:0 0 4px #000}
#hitmark:before{left:14px;top:0;width:3px;height:30px}
#hitmark:after{top:14px;left:0;height:3px;width:30px}
#battleHp{position:absolute;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));background:rgba(16,19,35,.82);border:2px solid rgba(255,255,255,.3);border-radius:15px;padding:8px 14px;min-width:190px}
#battleHp b{font-size:24px}
#battleHpBarWrap{height:13px;background:rgba(255,255,255,.18);border-radius:99px;overflow:hidden;margin-top:3px}
#battleHpBar{height:100%;background:linear-gradient(90deg,#5ee06e,#b6ff5e)}
#weaponSlots{position:absolute;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));display:flex;gap:6px}
.wSlot{background:rgba(16,19,35,.78);border:2px solid rgba(255,255,255,.28);border-radius:13px;padding:6px 9px;text-align:center;min-width:66px}
.wSlot.sel{border-color:#ffd83d;background:rgba(80,64,10,.85)}
.wSlot .wi{font-size:23px;display:block;line-height:1.1}
.wSlot .wn{font-size:10.5px;font-weight:900;display:block;white-space:nowrap}
.wSlot .wa{font-size:11px;font-weight:900;color:#ffd83d;display:block}
#battlePrompt{position:absolute;left:50%;bottom:21%;transform:translateX(-50%);background:rgba(16,19,35,.88);border:2px solid #ffd83d;border-radius:99px;padding:8px 18px;font-weight:900;font-size:15px;display:none;white-space:nowrap}
#battleBanner{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);text-align:center;display:none;text-shadow:0 4px 0 rgba(0,0,0,.45),0 8px 26px rgba(0,0,0,.6)}
#battleBanner .big{font-size:clamp(38px,9vw,76px);font-weight:900;letter-spacing:2px}
#battleBanner .sub{font-size:clamp(15px,3.4vw,22px);font-weight:900;color:#ffe9a8}
#dmgVin{position:absolute;inset:0;background:radial-gradient(circle,transparent 52%,rgba(255,30,50,.55));opacity:0}
#blindVin{position:absolute;inset:0;background:rgba(245,245,240,.92);opacity:0}
#minimap{position:absolute;left:14px;top:calc(64px + env(safe-area-inset-top));width:118px;height:118px;background:rgba(16,19,35,.72);border:2px solid rgba(255,255,255,.3);border-radius:14px}
#btnFire{position:absolute;right:26px;bottom:118px;width:82px;height:82px;border-radius:50%;background:rgba(255,60,80,.5);border:3px solid rgba(255,255,255,.65);color:#fff;font-size:34px;display:none;pointer-events:auto;touch-action:none;font-family:inherit}
#btnQuit{position:absolute;right:12px;top:calc(8px + env(safe-area-inset-top));background:rgba(16,19,35,.82);border:2px solid rgba(255,255,255,.35);color:#fff;font-weight:900;font-size:13px;padding:9px 13px;border-radius:12px;cursor:pointer;pointer-events:auto;font-family:inherit}
#btnSwap{position:absolute;right:122px;bottom:196px;width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.2);border:2px solid rgba(255,255,255,.5);color:#fff;font-size:23px;display:none;pointer-events:auto;touch-action:none;font-family:inherit}
#loadoutWrap{position:fixed;inset:0;z-index:45;background:rgba(5,7,16,.6);display:none;align-items:center;justify-content:center;padding:12px}
#loadoutPanel{background:linear-gradient(170deg,#232a4d,#151a33);border:3px solid rgba(255,255,255,.3);border-radius:24px;width:min(700px,97vw);max-height:92vh;overflow-y:auto;padding:18px 20px;box-shadow:0 24px 70px rgba(0,0,0,.65)}
#resultWrap{position:fixed;inset:0;z-index:45;display:none;align-items:center;justify-content:center;padding:12px;pointer-events:none}
#resultPanel{background:linear-gradient(170deg,rgba(35,42,77,.96),rgba(21,26,51,.96));border:3px solid #ffd83d;border-radius:24px;width:min(520px,96vw);padding:22px;text-align:center;box-shadow:0 24px 70px rgba(0,0,0,.65);pointer-events:auto}
body.battleOn #bottomMenu,body.battleOn #chatBar,body.battleOn #eventBanner,body.battleOn #chatLog,body.battleOn #topLeft{display:none!important}
body.battleOn #joyBase{bottom:96px}
body.battleOn #btnJump{bottom:212px}
body.battleOn #btnCrouch{bottom:96px;right:118px}
body.battleOn #btnEmote{bottom:286px}
body.battleOn #btnUse{bottom:286px;right:104px}
@media(max-height:500px){
 .vsSide{min-width:96px;padding:3px 8px}.vsIcon{width:27px;height:27px;font-size:17px}.vsScore{font-size:21px}
 #vsTimer{font-size:19px;padding:3px 10px}
 #minimap{width:84px;height:84px;top:54px}
 #battleHp{min-width:140px;padding:5px 10px}#battleHp b{font-size:18px}
 .wSlot{min-width:52px;padding:3px 6px}.wSlot .wi{font-size:17px}.wSlot .wn{font-size:9px}
 #btnFire{width:68px;height:68px;bottom:96px;right:18px}
 #btnSwap{right:104px;bottom:176px}
 body.battleOn #joyBase{width:104px;height:104px;bottom:78px;left:14px}
 body.battleOn #btnJump{bottom:176px}body.battleOn #btnEmote{bottom:240px}
 body.battleOn #btnUse{bottom:176px;right:186px}
 body.battleOn #btnCrouch{bottom:96px;right:186px}
 #battleHp{bottom:8px}.wSlot{ }#weaponSlots{bottom:8px}
}
@media(max-width:560px){
 #weaponSlots{bottom:78px;right:8px}.wSlot{min-width:50px;padding:3px 5px}
 #battleHp{min-width:132px;left:8px;bottom:8px}
 #btnQuit{top:56px}
 .vsSide{min-width:86px}
}
`;
document.head.appendChild(css);
const ui=document.createElement("div");
ui.id="battleUI";
ui.innerHTML=`
 <div id="dmgVin"></div><div id="blindVin"></div>
 <div id="vsCard">
  <div class="vsSide"><div class="vsIcon" id="vsIconP">🧍</div><div class="vsHpWrap"><div class="vsName" id="vsNameP">あなた</div><div class="vsHpBar"><div class="vsHp" id="vsHpP"></div></div></div><div class="vsScore" id="vsScoreP">0</div></div>
  <div id="vsTimer">1:30</div>
  <div class="vsSide right"><div class="vsIcon" id="vsIconC">🤖</div><div class="vsHpWrap"><div class="vsName" id="vsNameC"></div><div class="vsHpBar"><div class="vsHp" id="vsHpC"></div></div></div><div class="vsScore" id="vsScoreC">0</div></div>
 </div>
 <canvas id="minimap" width="236" height="236"></canvas>
 <div id="crosshair"></div><div id="hitmark"></div>
 <div id="battleHp"><b>❤️ <span id="battleHpVal">150</span></b><div id="battleHpBarWrap"><div id="battleHpBar"></div></div></div>
 <div id="weaponSlots"></div>
 <div id="battlePrompt"></div>
 <div id="battleBanner"><div class="big" id="bannerBig"></div><div class="sub" id="bannerSub"></div></div>
 <button id="btnFire">🔥</button><button id="btnSwap">🔄</button>
 <button id="btnQuit">🏠 ロビーへ戻ります</button>`;
document.body.appendChild(ui);
const loadoutWrap=document.createElement("div");
loadoutWrap.id="loadoutWrap";
loadoutWrap.innerHTML=`<div id="loadoutPanel"></div>`;
document.body.appendChild(loadoutWrap);
const resultWrap=document.createElement("div");
resultWrap.id="resultWrap";
resultWrap.innerHTML=`<div id="resultPanel"></div>`;
document.body.appendChild(resultWrap);

/* ---------- 学校構築の土台 ---------- */
const school=new THREE.Group();school.visible=false;scene.add(school);
const solids=[];const solidHash=new Map();
const CELL=8;
function hashKey(cx,cz){return cx+","+cz;}
function addSolid(x1,y1,z1,x2,y2,z2,tag){
 const s={minX:Math.min(x1,x2)+OX,minY:Math.min(y1,y2),minZ:Math.min(z1,z2),
          maxX:Math.max(x1,x2)+OX,maxY:Math.max(y1,y2),maxZ:Math.max(z1,z2),tag:tag||""};
 solids.push(s);
 const cx1=Math.floor(s.minX/CELL),cx2=Math.floor(s.maxX/CELL);
 const cz1=Math.floor(s.minZ/CELL),cz2=Math.floor(s.maxZ/CELL);
 for(let cx=cx1;cx<=cx2;cx++)for(let cz=cz1;cz<=cz2;cz++){
  const k=hashKey(cx,cz);
  if(!solidHash.has(k))solidHash.set(k,[]);
  solidHash.get(k).push(s);
 }
 return s;
}
function solidsNear(x,z){
 return solidHash.get(hashKey(Math.floor(x/CELL),Math.floor(z/CELL)))||[];
}
function solidsNearWide(x,z){ // セル境界でも取りこぼさない
 const cx=Math.floor(x/CELL),cz=Math.floor(z/CELL);
 const out=[];const seen=new Set();
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const arr=solidHash.get(hashKey(cx+i,cz+j));
  if(arr)for(const s of arr)if(!seen.has(s)){seen.add(s);out.push(s);}
 }
 return out;
}
const _gb=(rx,ry,s)=>window.__gfxBump?window.__gfxBump(rx,ry,s):null;
const SM={
 wall:new THREE.MeshStandardMaterial({color:0xf3ead8,roughness:.92,metalness:0,envMapIntensity:.4,bumpMap:_gb(10,3,"tile"),bumpScale:.018}),
 wallLow:new THREE.MeshStandardMaterial({color:0x9fc3a8,roughness:.85,metalness:0,envMapIntensity:.4}),
 floor:new THREE.MeshStandardMaterial({color:0xc9a06b,roughness:.62,metalness:.03,envMapIntensity:.55,bumpMap:_gb(8,8,"plank"),bumpScale:.02}),
 corr:new THREE.MeshStandardMaterial({color:0x8fa8c8,roughness:.55,metalness:.05,envMapIntensity:.6,bumpMap:_gb(12,12,"tile"),bumpScale:.015}),
 roof:new THREE.MeshStandardMaterial({color:0x7d8aa0,roughness:.85,metalness:0,envMapIntensity:.4,bumpMap:_gb(10,10,"tile"),bumpScale:.02}),
 white:new THREE.MeshStandardMaterial({color:0xf7fafc,roughness:.85,metalness:0,envMapIntensity:.45}),
 dark:new THREE.MeshStandardMaterial({color:0x2d3748,roughness:.6,metalness:.2,envMapIntensity:.5}),
 wood:new THREE.MeshStandardMaterial({color:0xa9743f,roughness:.8,metalness:0,envMapIntensity:.4,bumpMap:_gb(3,3,"plank"),bumpScale:.02}),
 deskTop:new THREE.MeshStandardMaterial({color:0xe3c493,roughness:.55,metalness:.02,envMapIntensity:.55}),
 chair:new THREE.MeshStandardMaterial({color:0x4a6fa5,roughness:.5,metalness:.1,envMapIntensity:.55}),
 board:new THREE.MeshStandardMaterial({color:0x1e5c46,roughness:.75,metalness:0,envMapIntensity:.4}),
 eboard:new THREE.MeshBasicMaterial({color:0x223a55,toneMapped:false}),
 glass:new THREE.MeshStandardMaterial({color:0x9fd4ef,transparent:true,opacity:0.5,roughness:.12,metalness:.1,envMapIntensity:1}),
 metal:new THREE.MeshStandardMaterial({color:0xb9c2d4,roughness:.32,metalness:.65,envMapIntensity:.9}),
 red:new THREE.MeshStandardMaterial({color:0xc81e3a,roughness:.55,metalness:.05,envMapIntensity:.5}),
 green:new THREE.MeshStandardMaterial({color:0x2e8b57,roughness:.8,metalness:0,envMapIntensity:.4}),
 grass:new THREE.MeshStandardMaterial({color:0x4da457,roughness:.95,metalness:0,envMapIntensity:.35,bumpMap:_gb(16,16,"noise"),bumpScale:.03}),
 dirt:new THREE.MeshStandardMaterial({color:0xcbb27f,roughness:.95,metalness:0,envMapIntensity:.35,bumpMap:_gb(10,10,"noise"),bumpScale:.03}),
 pave:new THREE.MeshStandardMaterial({color:0x98a4b8,roughness:.85,metalness:0,envMapIntensity:.45,bumpMap:_gb(14,14,"tile"),bumpScale:.02}),
 water:new THREE.MeshStandardMaterial({color:0x2fa8d8,transparent:true,opacity:0.72,roughness:.15,metalness:.05,envMapIntensity:1.1}),
 poolWall:new THREE.MeshStandardMaterial({color:0xe8f4fa,roughness:.7,metalness:0,envMapIntensity:.5,bumpMap:_gb(8,3,"tile"),bumpScale:.015}),
 yellow:new THREE.MeshBasicMaterial({color:0xffd83d,toneMapped:false}),
 black:new THREE.MeshStandardMaterial({color:0x1a1a1a,roughness:.6,metalness:.1,envMapIntensity:.4})
};
/* 学校のほこり（ボリューメトリック風・200点だけ） */
if(window.__gfxDust)window.__gfxDust(school,OX,.6,-5,88,12,80,200);
function sbox(w,h,d,mat,x,y,z,solid,parent){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 m.position.set(x+OX,y,z);m.castShadow=false;m.receiveShadow=true;
 (parent||school).add(m);
 if(solid)addSolid(x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2);
 return m;
}
function signB(lines,bg,fg,w,x,y,z,ry){
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w*0.375),
  new THREE.MeshBasicMaterial({map:signTexture(lines,bg,fg),color:0xadadad})); /* 看板文字はブルーム閾値(0.74)未満に暗くして白飛び防止 */
 m.position.set(x+OX,y,z);m.rotation.y=ry||0;school.add(m);return m;
}
/* 壁（x方向に伸びる、z固定）。gaps=[[a,b],...] はドア等の開口 */
function wallX(z,x1,x2,y,h,gaps,mat){
 gaps=(gaps||[]).slice().sort((a,b)=>a[0]-b[0]);
 let cur=x1;
 const seg=(a,b)=>{if(b-a<0.05)return;
  sbox(b-a,h,0.4,mat||SM.wall,(a+b)/2,y+h/2,z,true);
  sbox(b-a,1.1,0.44,SM.wallLow,(a+b)/2,y+0.55,z,false);};
 for(const g of gaps){
  seg(cur,g[0]);
  if(h>3.7)sbox(g[1]-g[0],h-3.6,0.4,mat||SM.wall,(g[0]+g[1])/2,y+3.6+(h-3.6)/2,z,true);
  cur=g[1];
 }
 seg(cur,x2);
}
function wallZ(x,z1,z2,y,h,gaps,mat){
 gaps=(gaps||[]).slice().sort((a,b)=>a[0]-b[0]);
 let cur=z1;
 const seg=(a,b)=>{if(b-a<0.05)return;
  sbox(0.4,h,b-a,mat||SM.wall,x,y+h/2,(a+b)/2,true);
  sbox(0.44,1.1,b-a,SM.wallLow,x,y+0.55,(a+b)/2,false);};
 for(const g of gaps){
  seg(cur,g[0]);
  if(h>3.7)sbox(0.4,h-3.6,g[1]-g[0],mat||SM.wall,x,y+3.6+(h-3.6)/2,(g[0]+g[1])/2,true);
  cur=g[1];
 }
 seg(cur,z2);
}
/* 穴あきスラブ */
function slab(x1,x2,z1,z2,yTop,holes,mat){
 const hole=(holes||[]).find(h=>h[0]<x2&&h[1]>x1&&h[2]<z2&&h[3]>z1);
 if(!hole){
  if(x2-x1>0.05&&z2-z1>0.05)
   sbox(x2-x1,0.4,z2-z1,mat||SM.floor,(x1+x2)/2,yTop-0.2,(z1+z2)/2,true);
  return;
 }
 const rest=holes.filter(h=>h!==hole);
 slab(x1,Math.max(x1,hole[0]),z1,z2,yTop,rest,mat);
 slab(Math.min(x2,hole[1]),x2,z1,z2,yTop,rest,mat);
 slab(Math.max(x1,hole[0]),Math.min(x2,hole[1]),z1,Math.max(z1,hole[2]),yTop,rest,mat);
 slab(Math.max(x1,hole[0]),Math.min(x2,hole[1]),Math.min(z2,hole[3]),z2,yTop,rest,mat);
}

/* ---------- 部屋・ドア・拾い物 ---------- */
const rooms=[],doors=[],pickups=[],deskRegistry=[];
let deskMeshes=null,keyPickup=null,healthPad=null,roofDoor=null;
const SEGS=[[-34,-22],[-22,-10],[-10,2],[2,14],[14,26]];
function addRoom(name,floor,x1,x2,z1,z2,type,door){
 const r={name,floor,x1,x2,z1,z2,type,door,cx:(x1+x2)/2,cz:(z1+z2)/2,y:floor*FH};
 rooms.push(r);return r;
}
function buildRooms(){
 const gradeName=["3年","2年","1年"];
 for(let f=0;f<4;f++){
  // 左翼 A〜E
  SEGS.forEach((s,i)=>{
   if(f===0)addRoom("教室",f,-38,-29,s[0],s[1],"classroom",{side:"E",at:(s[0]+s[1])/2});
   else addRoom(gradeName[f-1]+(f===1&&i===0?"1組":"ABCDE"[i]+"組"),f,-38,-29,s[0],s[1],"classroom",{side:"E",at:(s[0]+s[1])/2});
  });
  // 右翼
  if(f===0){
   addRoom("教室",f,29,38,SEGS[2][0],SEGS[2][1],"passage",{side:"W",at:-4});
   addRoom("トイレ・手洗い場",f,29,34.6,SEGS[3][0],SEGS[3][1],"toilet",{side:"W",at:8});
   addRoom("準備室",f,29,38,SEGS[4][0],SEGS[4][1],"prep",{side:"W",at:20});
  }else{
   addRoom(gradeName[f-1]+"F組",f,29,38,SEGS[2][0],SEGS[2][1],"classroom",{side:"W",at:-4});
   if(f===1)addRoom("図書室",f,29,38,2,26,"library",{side:"W",at:8});
   if(f===2){addRoom("音楽室",f,29,38,SEGS[3][0],SEGS[3][1],"music",{side:"W",at:8});
             addRoom("理科室1",f,29,38,SEGS[4][0],SEGS[4][1],"science",{side:"W",at:20});}
   if(f===3){addRoom("調理室",f,29,38,SEGS[3][0],SEGS[3][1],"cooking",{side:"W",at:8});
             addRoom("英語準備室",f,29,38,SEGS[4][0],SEGS[4][1],"english",{side:"W",at:20});}
  }
  addRoom("トイレ・手洗い場",f,29,34.6,SEGS[1][0],SEGS[1][1],"toilet",{side:"W",at:-16});
  // 下の横棒
  const bx=[[-25,-12.5],[-12.5,0],[0,12.5],[12.5,18]];
  const bdef=f===0?[["職員室","staff"],["保健室","health"],["玄関","entrance"],["下駄箱・階段","shoe"]]
   :f===1?[["準備室","prep"],["トイレ・手洗い場","toilet"],["教室","classroom"],["階段","shoe"]]
   :f===2?[["理科室2","science"],["トイレ・手洗い場","toilet"],["準備室","prep"],["階段","shoe"]]
   :[["準備室","prep"],["トイレ・手洗い場","toilet"],["教室","classroom"],["階段","shoe"]];
  bx.forEach((b,i)=>addRoom(bdef[i][0],f,b[0],b[1],30,40,bdef[i][1],{side:"N",at:(b[0]+b[1])/2}));
 }
}
function doorGapsFor(f,side){
 return rooms.filter(r=>r.floor===f&&r.door.side===side).map(r=>[r.door.at-1.05,r.door.at+1.05]);
}
function makeDoor(x,y,z,ry,label){
 const pivot=new THREE.Group();pivot.position.set(x+OX,y,z);pivot.rotation.y=ry;school.add(pivot);
 const panel=box(2.0,3.55,0.14,new THREE.MeshLambertMaterial({color:0xb5834d}),1.0,1.78,0,pivot);
 panel.castShadow=true;
 const win=box(0.7,0.9,0.18,SM.glass,1.0,2.55,0,pivot);win.castShadow=false;
 const knob=new THREE.Mesh(new THREE.SphereGeometry(0.11,10,10),SM.metal);
 knob.position.set(1.78,1.5,0.16);pivot.add(knob);
 const d={pivot,x:x+OX,y,z,ry,angle:0,target:0,label:label||"",wasOpen:false};
 doors.push(d);return d;
}
function emojiSprite(emoji,scale){
 const c=document.createElement("canvas");c.width=c.height=128;
 const g=c.getContext("2d");g.font="96px sans-serif";g.textAlign="center";g.textBaseline="middle";
 g.fillText(emoji,64,70);
 const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),transparent:true,color:0xadadad})); /* 絵文字表示はブルームで光らせない */
 sp.scale.set(scale||1.15,scale||1.15,1);return sp;
}
function addPickup(itemId,x,y,z){
 const st=WSTAT[itemId];
 const g=new THREE.Group();g.position.set(x+OX,y,z);school.add(g);
 const col={main:0xff5a6e,sub:0x5a8bff,melee:0xffb03a,utility:0x5ee06e}[st.slot];
 const base=new THREE.Mesh(new THREE.CylinderGeometry(0.55,0.65,0.18,18),
  new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:0.85}));
 base.position.y=0.1;g.add(base);
 const sp=emojiSprite(st.icon,1.25);sp.position.y=1.05;g.add(sp);
 const p={itemId,slot:st.slot,x:x+OX,y,z,mesh:g,taken:false,label:st.name,phase:Math.random()*6.28};
 pickups.push(p);return p;
}
function addKeyPickup(x,y,z){
 const g=new THREE.Group();g.position.set(x+OX,y,z);school.add(g);
 const sp=emojiSprite("🗝️",1.5);sp.position.y=1.1;g.add(sp);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(0.6,0.7,0.18,18),
  new THREE.MeshBasicMaterial({color:0xffd83d}));
 base.position.y=0.1;g.add(base);
 keyPickup={x:x+OX,y,z,mesh:g,taken:false,label:"屋上への扉の鍵"};
 return keyPickup;
}

/* ---------- 机・椅子（インスタンス） ---------- */
const deskTransforms=[];
function collectDesks(r){
 // 黒板の方向: 左翼=西、右翼=東、下の横棒=南
 const facing=r.x2<=-29?-Math.PI/2:(r.x1>=29?Math.PI/2:Math.PI);
 const cols=8,rows=5;
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  let x,z;
  if(r.x2<=-29||r.x1>=29){ // 翼の教室: 奥行き方向に5列、横に8（中央に通路）
   const frontX=r.x2<=-29?r.x1+2.2:r.x2-2.2;
   const dirX=r.x2<=-29?1:-1;
   x=frontX+dirX*j*1.45;
   z=r.z1+1.15+i*1.18+(i>=4?1.55:0); // 中央通路（ドアの前）を空ける
  }else{
   x=r.x1+1.35+i*1.18+(i>=4?1.55:0);
   z=r.z2-2.4-j*1.55;
  }
  deskTransforms.push({x,y:r.y,z,rot:facing,room:r});
 }
}
function buildDesks(){
 const n=deskTransforms.length;
 const parts=[
  {geo:new THREE.BoxGeometry(1.15,0.09,0.75),mat:SM.deskTop,off:[0,0.92,0]},
  {geo:new THREE.BoxGeometry(1.0,0.85,0.6),mat:SM.metal,off:[0,0.45,0]},
  {geo:new THREE.BoxGeometry(0.62,0.08,0.58),mat:SM.chair,off:[0,0.52,-0.78]},
  {geo:new THREE.BoxGeometry(0.62,0.62,0.08),mat:SM.chair,off:[0,0.88,-1.05]}
 ];
 deskMeshes=parts.map(p=>{
  const im=new THREE.InstancedMesh(p.geo,p.mat,n);
  im.castShadow=false;im.receiveShadow=true;school.add(im);return im;
 });
 const m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),
       v=new THREE.Vector3(),sc=new THREE.Vector3(1,1,1),off=new THREE.Vector3();
 deskTransforms.forEach((d,i)=>{
  e.set(0,d.rot,0);q.setFromEuler(e);
  parts.forEach((p,pi)=>{
   off.set(p.off[0],p.off[1],p.off[2]).applyQuaternion(q);
   v.set(d.x+OX+off.x,d.y+off.y,d.z+off.z);
   m.compose(v,q,sc);deskMeshes[pi].setMatrixAt(i,m);
  });
  const wing=Math.abs(Math.sin(d.rot))>0.5;
  const hx=wing?0.34:0.5,hz=wing?0.5:0.34; // 向きに合わせた小さめの当たり判定
  addSolid(d.x-hx,d.y,d.z-hz,d.x+hx,d.y+0.95,d.z+hz,"desk");
  deskRegistry.push({x:d.x+OX,y:d.y,z:d.z,rot:d.rot,index:i,active:true,kind:"desk"});
 });
 deskMeshes.forEach(im=>im.instanceMatrix.needsUpdate=true);
}
function setDeskVisible(entry,vis){
 if(!deskMeshes)return;
 const d=deskTransforms[entry.index];
 const m=new THREE.Matrix4(),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(0,d.rot,0));
 const parts=[[0,0.92,0],[0,0.45,0],[0,0.52,-0.78],[0,0.88,-1.05]];
 parts.forEach((o,pi)=>{
  const off=new THREE.Vector3(o[0],o[1],o[2]).applyQuaternion(q);
  const s=vis?1:0.0001;
  m.compose(new THREE.Vector3(d.x+OX+off.x,d.y+off.y,d.z+off.z),q,new THREE.Vector3(s,s,s));
  deskMeshes[pi].setMatrixAt(entry.index,m);
  deskMeshes[pi].instanceMatrix.needsUpdate=true;
 });
 entry.active=vis;
}

/* ---------- 部屋の内装 ---------- */
function roomProps(r){
 const y=r.y,cx=r.cx,cz=r.cz;
 // ドアと看板
 if(r.door.side==="E"){
  makeDoor(-29,y,r.door.at+1.05,Math.PI/2,r.name);
  signB([r.name],"#1d2547","#ffffff",3.4,-28.7,y+3.55,r.door.at,Math.PI/2);
 }else if(r.door.side==="W"){
  makeDoor(29,y,r.door.at-1.05,-Math.PI/2,r.name);
  signB([r.name],"#1d2547","#ffffff",3.4,28.7,y+3.55,r.door.at,-Math.PI/2);
 }else{
  makeDoor(r.door.at-1.05,y,30,0,r.name);
  signB([r.name],"#1d2547","#ffffff",3.4,r.door.at,y+3.55,29.7,0);
 }
 const boardRoom=["classroom","science","music","english","cooking","prep"].includes(r.type);
 if(boardRoom){
  // 黒板 + 電子黒板（外壁側）
  let bx,bz,bry;
  if(r.x2<=-29){bx=-37.7;bz=cz;bry=Math.PI/2;}
  else if(r.x1>=29){bx=37.7;bz=cz;bry=-Math.PI/2;}
  else{bx=cx;bz=39.7;bry=Math.PI;}
  const board=new THREE.Mesh(new THREE.PlaneGeometry(6.4,2.2),SM.board);
  board.position.set(bx+OX,y+2.1,bz);board.rotation.y=bry;school.add(board);
  const eb=new THREE.Mesh(new THREE.PlaneGeometry(2.6,1.7),SM.eboard);
  const side=r.x2<=-29?1:(r.x1>=29?-1:0);
  if(side!==0){eb.position.set(bx+OX,y+2.05,bz+4.6);eb.rotation.y=bry;}
  else{eb.position.set(bx+4.8+OX,y+2.05,bz);eb.rotation.y=bry;}
  school.add(eb);
  // 黒板消しクリーナー（飾り）
  sbox(0.7,0.9,0.35,SM.metal,bx+(side?0: -4.6),y+1.5,bz+(side?-4.4:0),false);
  if(r.type==="classroom"){
   const inX=r.x2<=-29?-36.6:(r.x1>=29?36.6:cx+4.8);
   const inZ=r.x2<=-29||r.x1>=29?cz+4.6:38.6;
   addPickup("vacuum",inX,y,inZ);
   addPickup("chalk",r.x2<=-29?-36.8:(r.x1>=29?36.8:cx-1.5),y,r.x2<=-29||r.x1>=29?cz-2:38.8);
   addPickup("eraser",r.x2<=-29?-36.8:(r.x1>=29?36.8:cx+1.5),y,r.x2<=-29||r.x1>=29?cz+2:38.8);
  }
 }
 if(r.type==="classroom")collectDesks(r);
 else if(r.type==="library"){
  for(let i=0;i<4;i++){
   const sx=31.2+i*1.9;
   sbox(0.7,3.1,17,SM.wood,sx,y+1.55,cz,true);
   for(let j=0;j<7;j++)for(let k=0;k<3;k++){
    const cols=[0xc81e3a,0x3355d6,0x1e7d46,0xf0a020,0x8b7bff];
    sbox(0.76,0.62,0.5,new THREE.MeshLambertMaterial({color:cols[(i+j+k)%5]}),
     sx,y+0.65+k*0.95,cz-7.5+j*2.4,false);
   }
  }
  sbox(4.5,0.12,1.6,SM.deskTop,33.5,y+0.95,cz-9.5,true);
 }
 else if(r.type==="science"){
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)
   sbox(2.6,0.95,1.3,SM.white,r.x1+2.6+i*3.1,y+0.48,r.z1+3+j*5.4,true);
  addPickup("testtube",cx-1.5,y,cz);
  addPickup("candle",cx+1.5,y,cz);
  sbox(7,1.0,1.0,SM.metal,cx,y+0.5,r.z2-0.8,true);
 }
 else if(r.type==="cooking"){
  for(let i=0;i<4;i++){
   sbox(1.9,1.05,1.1,SM.white,r.x1+1.6+i*2.3,y+0.53,r.z2-0.9,true);
   sbox(1.4,0.08,0.8,SM.black,r.x1+1.6+i*2.3,y+1.1,r.z2-0.9,false);
  }
  sbox(4.6,0.95,1.7,SM.deskTop,cx,y+0.48,cz,true);
  addPickup("pan",cx,y,cz+1.8);
 }
 else if(r.type==="music"){
  sbox(2.6,1.25,1.5,SM.black,cx,y+0.63,r.z2-1.6,true);
  sbox(2.2,0.1,0.5,SM.white,cx,y+1.05,r.z2-2.55,false);
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)
   sbox(0.62,0.55,0.62,SM.chair,r.x1+2+i*1.9,y+0.28,r.z1+2.6+j*2.6,false);
 }
 else if(r.type==="staff"){
  for(let i=0;i<3;i++)for(let j=0;j<2;j++)
   sbox(2.7,0.95,1.4,SM.deskTop,r.x1+2.8+i*3.6,y+0.48,33.5+j*3.6,true);
  sbox(5.5,2.6,0.7,SM.wood,cx,y+1.3,39.4,true); // 奥の棚
  addKeyPickup(r.x1+1.6,y+1.0,38.6);           // 職員室の奥
  signB(["職員室"],"#1d2547","#ffd83d",4,cx,y+3.6,29.7,0);
 }
 else if(r.type==="health"){
  sbox(1.5,0.75,3.4,SM.white,r.x1+1.6,y+0.38,36.5,true);
  sbox(1.5,0.75,3.4,SM.white,r.x2-1.6,y+0.38,36.5,true);
  sbox(1.3,0.22,1.0,new THREE.MeshLambertMaterial({color:0xffd6de}),r.x1+1.6,y+0.85,35.2,false);
  const pad=sbox(2.6,0.16,2.6,new THREE.MeshBasicMaterial({color:0x5ee06e}),cx,y+0.09,33.6,false);
  pad.castShadow=false;
  const cross1=sbox(1.5,0.06,0.45,new THREE.MeshBasicMaterial({color:0xffffff}),cx,y+0.2,33.6,false);
  const cross2=sbox(0.45,0.06,1.5,new THREE.MeshBasicMaterial({color:0xffffff}),cx,y+0.2,33.6,false);
  cross1.castShadow=cross2.castShadow=false;
  healthPad={x:cx+OX,y,z:33.6,r:1.7};
  signB(["保健室","回復パッド"],"#0f5132","#ffffff",4.4,cx,y+3.6,29.7,0);
 }
 else if(r.type==="entrance"||r.type==="shoe"){
  for(let i=0;i<8;i++){
   sbox(1.15,2.1,0.55,SM.wood,r.x1+1.1+i*1.28,y+1.05,39.55,true);
   sbox(0.95,0.08,0.06,SM.dark,r.x1+1.1+i*1.28,y+1.45,39.24,false);
  }
  if(r.type==="entrance")sbox(6,0.06,3.4,new THREE.MeshLambertMaterial({color:0x3355d6}),cx,y+0.04,37.6,false);
 }
 else if(r.type==="toilet"){
  for(let i=0;i<3;i++){
   sbox(0.18,2.5,2.2,SM.white,r.x1+1.7+i*1.9,y+1.25,r.z2-1.3,true);
   sbox(0.75,0.62,0.95,SM.white,r.x1+2.6+i*1.9,y+0.31,r.z2-1.2,true);
  }
  for(let i=0;i<3;i++){ // 手洗い場
   sbox(0.95,0.9,0.7,SM.white,r.x1+1.2+i*1.5,y+0.45,r.z1+0.7,true);
   sbox(0.8,0.12,0.55,SM.glass,r.x1+1.2+i*1.5,y+0.95,r.z1+0.7,false);
  }
 }
 else if(r.type==="prep"||r.type==="english"){
  for(let i=0;i<3;i++)sbox(0.7,3.0,3.4,SM.wood,r.x2-0.7,y+1.5,r.z1+2.4+i*4.2,true);
  sbox(3.2,0.95,1.5,SM.deskTop,cx,y+0.48,cz,true);
 }
 else if(r.type==="passage"){
  signB(["東口","体育館・プール"],"#1d2547","#3ec6e0",5.5,33,y+3.7,1.7,0);
 }
}

/* ---------- 校舎・屋外の構築 ---------- */
function buildSchool(){
 buildRooms();
 // 地面・中庭・グラウンド
 const ground=sbox(150,0.3,140,SM.grass,20,-0.16,-10,false);ground.castShadow=false;
 sbox(50,0.1,60,SM.pave,0,0.03,-4,false).castShadow=false;          // 中庭
 sbox(76,0.1,40,SM.dirt,0,0.03,-54,false).castShadow=false;          // グラウンド
 for(let i=-2;i<=2;i++)sbox(0.35,0.05,36,SM.white,i*14,0.1,-54,false).castShadow=false;
 sbox(30,0.1,7,SM.pave,45,0.03,7,false).castShadow=false;            // 東への道
 sbox(10,0.1,44,SM.pave,45,0.03,-2,false).castShadow=false;
 sbox(26,0.1,12,SM.pave,0,0.03,46,false).castShadow=false;           // 正門前
 // 外周フェンス
 wallX(54,-52,92,0,2.2,[],SM.metal);wallX(-74,-52,92,0,2.2,[],SM.metal);
 wallZ(-52,-74,54,0,2.2,[],SM.metal);wallZ(92,-74,54,0,2.2,[],SM.metal);
 // 木
 [[-18,-26],[18,-26],[-18,18],[18,18],[-30,-52],[30,-52],[0,-66]].forEach(([x,z])=>{
  sbox(0.55,2.6,0.55,SM.wood,x,1.3,z,true);
  const c=new THREE.Mesh(new THREE.ConeGeometry(2.1,4.4,10),SM.green);
  c.position.set(x+OX,4.6,z);c.castShadow=true;school.add(c);
 });
 const holes=[[18,25,30,40],[29,38,-31,-22],[34.6,38,-20.2,-16.8]];
 for(let f=0;f<4;f++){
  const y=f*FH;
  // 床スラブ
  if(f>0){
   slab(-38,-25,-34,40,y,[],SM.floor);
   slab(25,38,-34,40,y,holes,SM.floor);
   slab(-25,25,26,40,y,holes,SM.floor);
  }else{
   slab(-38,-25,-34,40,0.02,[],SM.corr);
   slab(25,38,-34,40,0.02,holes.slice(2),SM.corr);
   slab(-25,25,26,40,0.02,[],SM.corr);
  }
  // 外壁
  wallX(40,-38,38,y,FH,f===0?[[-2.2,2.2]]:[],SM.wall);
  wallZ(-38,-34,40,y,FH,[],SM.wall);
  wallZ(38,-34,40,y,FH,f===0?[[4,10]]:[],SM.wall);
  wallX(-34,-38,-25,y,FH,[],SM.wall);
  wallX(-34,25,38,y,FH,[],SM.wall);
  // 窓帯（見た目）
  for(let i=0;i<9;i++){
   sbox(4.6,1.5,0.12,SM.glass,-32+i*8,y+3.1,40.25,false).castShadow=false;
   sbox(0.12,1.5,4.6,SM.glass,-38.25,y+3.1,-28+i*8,false).castShadow=false;
   sbox(0.12,1.5,4.6,SM.glass,38.25,y+3.1,-28+i*8,false).castShadow=false;
  }
  // 廊下と教室の間の壁（ドア開口つき）
  wallZ(-29,-34,26,y,FH,doorGapsFor(f,"E"));
  wallZ(29,-34,26,y,FH,doorGapsFor(f,"W").concat([[-24,-21.8],[-33.4,-31.6]]));
  wallX(30,-38,38,y,FH,doorGapsFor(f,"N").concat([[25.8,28.4]]));
  // 中庭側の壁（ベランダ／中庭へのドア）
  const courtGaps=[[-29.1,-26.9],[-17.1,-14.9],[-5.1,-2.9],[6.9,9.1],[18.9,21.1]];
  wallZ(-25,-34,26,y,FH,courtGaps);
  wallZ(25,-34,26,y,FH,courtGaps);
  wallX(26,-25,25,y,FH,[[-21.1,-18.9],[-11.1,-8.9],[-1.1,1.1],[8.9,11.1],[18.9,21.1]]);
  // 教室の仕切り
  [-22,-10,2,14].forEach(z=>{
   wallX(z,-38,-29,y,FH,[]);
   if(!(f===1&&(z===14)))wallX(z,29,38,y,FH,z===-22?[]:[]); // 図書室は仕切りなし(z=14)
  });
  [-12.5,0,12.5].forEach(x=>wallZ(x,30,40,y,FH,[]));
  wallZ(18,30,40,y,FH,[[33,37]]);            // 階段1への入口
  wallZ(29,30,40,y,FH,[]);                   // 階段1踊り場の東側を閉じる
  wallX(26,-38,-29,y,FH,[]);wallX(26,29,38,y,FH,[]);
  // ベランダ（2階以上）
  if(f>0){
   slab(-25,-22.7,-34,26,y,[],SM.corr);
   slab(22.7,25,-34,26,y,[],SM.corr);
   slab(-25,25,23.7,26,y,[],SM.corr);
   wallZ(-22.7,-34,26,y,1.05,[],SM.metal);
   wallZ(22.7,-34,26,y,1.05,[],SM.metal);
   wallX(23.7,-25,25,y,1.05,[],SM.metal);
   // ベランダにかけてあるぞうきん
   addPickup("rag",-23.6,y,-28);
   sbox(0.15,0.9,1.1,new THREE.MeshLambertMaterial({color:0xf7fafc}),-22.7,y+0.75,-26.6,false);
  }
  // 掃除用具入れ（ほうき・モップ）
  sbox(2.6,2.9,0.9,SM.wood,-23.4,y+1.45,26.9,true);
  signB(["掃除用具入れ"],"#1d2547","#ffffff",3.2,-23.4,y+3.35,27.4,0);
  addPickup("broom",-22.2,y,28.6);
  addPickup("mop",-24.6,y,28.6);
  // 廊下の手洗い場（見た目）
  for(let i=0;i<3;i++)sbox(0.95,0.9,0.7,SM.white,24.2,y+0.45,-12+i*1.6,true);
  signB([(f+1)+"F"],"#3355d6","#ffffff",2.6,0,y+3.5,25.7,0);
 }
 // 屋上スラブとフェンス
 slab(-38,-25,-34,40,18,[],SM.roof);
 slab(25,38,-34,40,18,[[29,38,-31,-22]],SM.roof);
 slab(-25,25,26,40,18,[],SM.roof);
 wallX(40,-38,38,18,1.3,[],SM.metal);wallZ(-38,-34,40,18,1.3,[],SM.metal);
 wallZ(38,-34,40,18,1.3,[],SM.metal);
 wallX(-34,-38,-25,18,1.3,[],SM.metal);wallX(-34,25,38,18,1.3,[],SM.metal);
 wallZ(-25,-34,26,18,1.3,[],SM.metal);wallZ(25,-34,26,18,1.3,[],SM.metal);
 wallX(26,-25,25,18,1.3,[],SM.metal);
 signB(["屋上"],"#1d2547","#ffd83d",4,0,19.6,39.7,Math.PI);
 // 階段1（横棒の右側）: x18→25 を上がる
 for(let f=0;f<3;f++)for(let i=0;i<10;i++){
  const topY=f*FH+(i+1)*0.45;
  sbox(0.74,0.45,6,SM.corr,18.37+i*0.7,topY-0.225,35,true);
 }
 wallX(32,18,25,0,1.0,[],SM.metal);wallX(38,18,25,0,1.0,[],SM.metal);
 // 階段2（右縦棒の端）: z-22→-31.5 を上がる（屋上まで）
 for(let f=0;f<4;f++)for(let i=0;i<10;i++){
  const topY=f*FH+(i+1)*0.45;
  sbox(6,0.45,0.97,SM.corr,33,topY-0.225,-22.5-i*0.95,true);
 }
 // 屋上への扉（鍵）
 roofDoor=makeDoor(29,18,-33.4,-Math.PI/2,"屋上への扉");
 roofDoor.locked=true;
 signB(["屋上への扉","鍵が必要です"],"#7d0f26","#ffd83d",4.2,28.7,21.4,-32.4,-Math.PI/2);
 // エレベーター（右縦棒の階段の近く、1人乗り）
 for(let f=0;f<4;f++){
  wallZ(34.6,-22,-20.2,f*FH,FH,[]);   // シャフト脇の隙間を塞ぐ
  wallZ(34.6,-16.8,-10,f*FH,FH,[]);
  wallZ(34.6,-20.2,-16.8,f*FH,FH,[[-19.6,-17.4]]);
  signB(["エレベーター"],"#1d2547","#3ec6e0",3.6,34.3,f*FH+3.55,-18.5,-Math.PI/2);
 }
 const cab=new THREE.Group();school.add(cab);
 const cabFloor=box(3.2,0.25,3.4,SM.metal,0,0.12,0,cab);cabFloor.castShadow=false;
 box(0.18,3.4,3.4,SM.white,1.55,1.7,0,cab);
 box(3.2,3.4,0.18,SM.white,0,1.7,-1.65,cab);
 box(3.2,3.4,0.18,SM.white,0,1.7,1.65,cab);
 box(3.2,0.25,3.4,SM.gray,0,3.5,0,cab);
 const cabDoorL=box(0.14,3.1,1.05,SM.metal,-1.55,1.55,-0.55,cab);
 const cabDoorR=box(0.14,3.1,1.05,SM.metal,-1.55,1.55,0.55,cab);
 const cabSign=new THREE.Mesh(new THREE.PlaneGeometry(1.7,0.64),
  new THREE.MeshBasicMaterial({map:signTexture(["1F"],"#141a33","#3ec6e0"),color:0xadadad}));
 cabSign.position.set(-1.66,2.9,0);cabSign.rotation.y=-Math.PI/2;cab.add(cabSign);
 cab.position.set(36.3+OX,0,-18.5);
 B.elevator={cab,cabDoorL,cabDoorR,cabSign,y:0,floor:0,target:0,dir:1,wait:0,moving:false,door:1,
             x1:34.9+OX,x2:37.7+OX,z1:-20.1,z2:-16.9};
 // 部屋の内装
 rooms.forEach(roomProps);
 buildDesks();
 buildGymPool();
 buildGraph();
 const dynamicRoots=new Set([...doors.map(d=>d.pivot),...pickups.map(p=>p.mesh),
  keyPickup?keyPickup.mesh:null,B.elevator?B.elevator.cab:null]);
 mergeStaticBoxes(dynamicRoots);
 (function freeze(o){
  if(dynamicRoots.has(o))return;
  o.matrixAutoUpdate=false;o.updateMatrix();
  o.children.forEach(freeze);
 })(school);
}
/* 静的な箱メッシュをマテリアルごとに1つへ結合して描画を軽くする */
function mergeStaticBoxes(dynamicRoots){
 school.updateMatrixWorld(true);
 const groups=new Map();const remove=[];
 (function walk(o,inDynamic){
  const dyn=inDynamic||dynamicRoots.has(o);
  if(!dyn&&o.isMesh&&o.geometry&&o.geometry.type==="BoxGeometry"&&!o.isInstancedMesh){
   const m=o.material;
   const key=[m.type,m.color?m.color.getHexString():"",m.transparent?1:0,m.opacity].join("|");
   if(!groups.has(key))groups.set(key,{mat:m,geos:[]});
   const g=o.geometry.clone();g.applyMatrix4(o.matrixWorld);
   groups.get(key).geos.push(g);remove.push(o);return;
  }
  o.children.slice().forEach(c=>walk(c,dyn));
 })(school,false);
 remove.forEach(o=>{if(o.parent)o.parent.remove(o);});
 groups.forEach(({mat,geos})=>{
  let vTotal=0,iTotal=0;
  geos.forEach(g=>{vTotal+=g.attributes.position.count;iTotal+=g.index.count;});
  const pos=new Float32Array(vTotal*3),nor=new Float32Array(vTotal*3),uv=new Float32Array(vTotal*2);
  const idx=new (vTotal>65535?Uint32Array:Uint16Array)(iTotal);
  let vo=0,io=0;
  geos.forEach(g=>{
   pos.set(g.attributes.position.array,vo*3);
   nor.set(g.attributes.normal.array,vo*3);
   if(g.attributes.uv)uv.set(g.attributes.uv.array,vo*2);
   const gi=g.index.array;
   for(let i=0;i<gi.length;i++)idx[io+i]=gi[i]+vo;
   vo+=g.attributes.position.count;io+=gi.length;
  });
  const geo=new THREE.BufferGeometry();
  geo.setAttribute("position",new THREE.BufferAttribute(pos,3));
  geo.setAttribute("normal",new THREE.BufferAttribute(nor,3));
  geo.setAttribute("uv",new THREE.BufferAttribute(uv,2));
  geo.setIndex(new THREE.BufferAttribute(idx,1));
  const mesh=new THREE.Mesh(geo,mat);
  mesh.castShadow=false;mesh.receiveShadow=true;
  school.add(mesh);
 });
}
function buildGymPool(){
 // 体育館（開けていて2階ギャラリーから下が見れる）
 slab(48,78,-34,-2,0.05,[],SM.floor);
 wallX(-34,48,78,0,9,[],SM.wall);
 wallX(-2,48,78,0,9,[],SM.wall);
 wallZ(48,-34,-2,0,9,[[-20,-16]],SM.wall);
 wallZ(78,-34,-2,0,9,[],SM.wall);
 slab(48,78,-34,-2,9.4,[],SM.roof);
 for(let i=0;i<6;i++)sbox(0.15,2.2,3.6,SM.glass,48.1,6.4,-30+i*5.2,false).castShadow=false;
 // コートラインとゴール
 sbox(24,0.05,0.35,SM.white,63,0.1,-18,false).castShadow=false;
 sbox(0.35,0.05,26,SM.white,63,0.1,-18,false).castShadow=false;
 [[50.5,Math.PI/2],[75.5,-Math.PI/2]].forEach(([x])=>{
  sbox(0.35,3.9,0.35,SM.metal,x,1.95,-18,true);
  sbox(1.7,1.15,0.12,SM.white,x+(x<63?0.9:-0.9),3.6,-18,false);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(0.42,0.05,8,20),SM.red);
  ring.position.set(x+(x<63?1.6:-1.6)+OX,3.15,-18);ring.rotation.x=Math.PI/2;school.add(ring);
 });
 // ギャラリー（南側2階）と階段
 slab(48,78,-8,-2,4.5,[],SM.corr);
 wallX(-8,48,70.75,4.5,1.05,[],SM.metal); // 階段の入口は開ける
 for(let i=0;i<10;i++)sbox(3.5,0.45,1.0,SM.corr,72.5,(i+1)*0.45-0.225,-17.5+i,true); // ギャラリーへ上がる階段（ゴール柱を避ける）
 signB(["体育館"],"#1d2547","#ffffff",6,47.7,6.8,-18,-Math.PI/2);
 // プール（泳げる）
 slab(48,52,6,34,0.15,[],SM.pave);slab(74,78,6,34,0.15,[],SM.pave);
 slab(52,74,6,10,0.15,[],SM.pave);slab(52,74,30,34,0.15,[],SM.pave);
 sbox(22,0.3,20,SM.poolWall,63,-2.35,20,true);                 // 底
 wallX(10,52,74,-2.2,2.35,[],SM.poolWall);
 wallX(30,52,74,-2.2,2.35,[],SM.poolWall);
 wallZ(52,10,30,-2.2,2.35,[],SM.poolWall);
 wallZ(74,10,30,-2.2,2.35,[],SM.poolWall);
 // プールから上がる階段（西・東）
 for(let i=0;i<5;i++){
  const top=-0.25-i*0.43; // デッキ側が高く、プール中心側が低い
  sbox(1.1,top+2.2,4.4,SM.poolWall,52.55+i*1.1,(top-2.2)/2,20,true);
  sbox(1.1,top+2.2,4.4,SM.poolWall,73.45-i*1.1,(top-2.2)/2,20,true);
 }
 const water=sbox(21.6,0.18,19.6,SM.water,63,-0.55,20,false);
 water.castShadow=false;
 for(let i=0;i<5;i++)sbox(21,0.05,0.3,SM.dark,63,-2.15,12.4+i*3.8,false).castShadow=false;
 wallX(6,48,78,0,1.6,[],SM.metal);wallX(34,48,78,0,1.6,[],SM.metal);
 wallZ(48,6,34,0,1.6,[[18,22]],SM.metal);wallZ(78,6,34,0,1.6,[],SM.metal);
 signB(["プール"],"#0b4f6c","#ffffff",5.5,47.7,3.4,20,-Math.PI/2);
 B.pool={x1:52+OX,x2:74+OX,z1:10,z2:30,surface:-0.46};
}

/* ---------- CP用経路グラフ ---------- */
const graph={nodes:[],edges:new Map()};
function gNode(x,y,z){
 const id=graph.nodes.length;
 graph.nodes.push({id,x:x+OX,y,z});
 graph.edges.set(id,[]);
 return id;
}
function gEdge(a,b,cond){
 graph.edges.get(a).push({to:b,cond});
 graph.edges.get(b).push({to:a,cond});
}
function buildGraph(){
 const corr={};
 for(let f=0;f<5;f++){ // 4=屋上
  const y=f*FH;corr[f]={};
  corr[f].B=[-20,-10,0,10,20].map(x=>gNode(x,y,28));
  corr[f].L=[-28,-16,-4,8,20].map(z=>gNode(-27,y,z));
  corr[f].R=[-28,-16,-4,8,20].map(z=>gNode(27,y,z));
  corr[f].cBL=gNode(-27,y,28);corr[f].cBR=gNode(27,y,28);
  const seq=a=>{for(let i=0;i<a.length-1;i++)gEdge(a[i],a[i+1]);};
  seq(corr[f].B);seq(corr[f].L);seq(corr[f].R);
  gEdge(corr[f].L[4],corr[f].cBL);gEdge(corr[f].cBL,corr[f].B[0]);
  gEdge(corr[f].R[4],corr[f].cBR);gEdge(corr[f].cBR,corr[f].B[4]);
  // ベランダ経由の近道は使わない（廊下のみ）
 }
 for(let f=0;f<3;f++){ // 階段1（ドアの正面を通る）
  const doorOut=gNode(15.25,f*FH,28),hall=gNode(15.25,f*FH,35),
        bot=gNode(19.5,f*FH,35),top=gNode(27,(f+1)*FH,35);
  gEdge(corr[f].B[4],doorOut);gEdge(doorOut,hall);gEdge(hall,bot);gEdge(bot,top);gEdge(top,corr[f+1].cBR);
 }
 for(let f=0;f<4;f++){ // 階段2（屋上まで）
  const entry=gNode(27,f*FH,-23),bot=gNode(33,f*FH,-23),
        top=gNode(33,(f+1)*FH,-32.6),exit=gNode(27,(f+1)*FH,-32.6);
  gEdge(corr[f].R[0],entry);gEdge(entry,bot);
  gEdge(bot,top,f===3?()=>B.roofUnlocked:null);
  gEdge(top,exit,f===3?()=>B.roofUnlocked:null);
  gEdge(exit,corr[f+1].R[0]);
 }
 // 部屋ノード
 rooms.forEach(r=>{
  r.node=gNode(r.cx,r.y,r.cz);
  let near=null,bd=1e9;
  const pool=[...corr[r.floor].B,...corr[r.floor].L,...corr[r.floor].R,corr[r.floor].cBL,corr[r.floor].cBR];
  pool.forEach(id=>{
   const n=graph.nodes[id];
   const d=Math.hypot(n.x-(r.cx+OX),n.z-r.cz);
   if(d<bd){bd=d;near=id;}
  });
  const dx=r.door.side==="E"?-29:(r.door.side==="W"?29:r.door.at);
  const dz=r.door.side==="N"?30:r.door.at;
  const dn=gNode(dx,r.y,dz);
  // ドアの廊下側にもノードを置き、壁を斜めに横切らないようにする
  const cn=r.door.side==="E"?gNode(-27,r.y,r.door.at)
          :r.door.side==="W"?gNode(27,r.y,r.door.at)
          :gNode(r.door.at,r.y,28);
  gEdge(r.node,dn);gEdge(dn,cn);gEdge(cn,near);
 });
 // 屋外
 const court=[gNode(0,0,-20),gNode(0,0,-4),gNode(0,0,12),gNode(0,0,22)];
 for(let i=0;i<3;i++)gEdge(court[i],court[i+1]);
 gEdge(court[3],corr[0].B[2]);
 gEdge(court[1],corr[0].L[2]);gEdge(court[1],corr[0].R[2]);
 const ground=gNode(0,0,-52);gEdge(court[0],ground);
 const east=gNode(44,0,8),gym=gNode(63,0,-18),pool=gNode(50,0,20);
 gEdge(corr[0].R[3],east);gEdge(east,gym);gEdge(east,pool);
 // 同じ場所にあるノード同士を接続する（遠回り防止）
 for(let i=0;i<graph.nodes.length;i++)for(let j=i+1;j<graph.nodes.length;j++){
  const a=graph.nodes[i],b=graph.nodes[j];
  if(Math.abs(a.y-b.y)<0.1&&Math.hypot(a.x-b.x,a.z-b.z)<0.7)gEdge(i,j);
 }
 B.graphCorr=corr;
}
function nearestNode(x,y,z){
 let best=0,bd=1e18;
 graph.nodes.forEach(n=>{
  const d=(n.x-x)**2+(n.z-z)**2+((n.y-y)*2.2)**2;
  if(d<bd){bd=d;best=n.id;}
 });
 return best;
}
function nearestVisibleNode(x,y,z){
 const sorted=graph.nodes.slice().sort((a,b)=>
  ((a.x-x)**2+(a.z-z)**2+((a.y-y)*2.2)**2)-((b.x-x)**2+(b.z-z)**2+((b.y-y)*2.2)**2));
 for(const n of sorted.slice(0,14)){
  if(Math.hypot(n.x-x,n.z-z)<2.2&&Math.abs(n.y-y)<2.4)return n.id;
  if(losClear(new THREE.Vector3(x,y+2.6,z),new THREE.Vector3(n.x,n.y+2.0,n.z)))return n.id;
 }
 return sorted[0].id;
}
function findPath(sx,sy,sz,tx,ty,tz){
 const start=nearestVisibleNode(sx,sy,sz),goal=nearestNode(tx,ty,tz);
 if(start===goal)return[graph.nodes[goal]];
 const open=new Map([[start,0]]),came=new Map(),gs=new Map([[start,0]]);
 const h=id=>{const n=graph.nodes[id],g=graph.nodes[goal];
  return Math.hypot(n.x-g.x,n.z-g.z)+Math.abs(n.y-g.y)*2;};
 while(open.size){
  let cur=null,bf=1e18;
  open.forEach((f,id)=>{if(f<bf){bf=f;cur=id;}});
  if(cur===goal){
   const path=[];let c=cur;
   while(c!==undefined){path.unshift(graph.nodes[c]);c=came.get(c);}
   return path;
  }
  open.delete(cur);
  for(const e of graph.edges.get(cur)){
   if(e.cond&&!e.cond())continue;
   const a=graph.nodes[cur],b=graph.nodes[e.to];
   const ng=gs.get(cur)+Math.hypot(a.x-b.x,a.z-b.z)+Math.abs(a.y-b.y)*1.6;
   if(ng<(gs.get(e.to)??1e18)){
    gs.set(e.to,ng);came.set(e.to,cur);open.set(e.to,ng+h(e.to));
   }
  }
 }
 return null; // 到達できない（鍵のかかった屋上など）
}

/* ---------- 物理・当たり判定 ---------- */
function supportHeight(x,y,z){
 let best=-50;
 const r=0.32;
 for(const s of solidsNearWide(x,z)){
  if(x>s.minX-r&&x<s.maxX+r&&z>s.minZ-r&&z<s.maxZ+r&&s.maxY<=y+0.58&&s.maxY>best)best=s.maxY;
 }
 // エレベーターの床
 const el=B.elevator;
 if(el&&x>el.x1&&x<el.x2&&z>el.z1&&z<el.z2){
  if(el.y+0.25<=y+0.58)best=Math.max(best,el.y+0.25);       // かごの床
  if(el.y+3.65<=y+0.58)best=Math.max(best,el.y+3.65);       // かごの屋根
 }
 if(best===-50){
  // 屋外の地面（プールの底はsolidで処理）
  if(B.pool&&x>B.pool.x1&&x<B.pool.x2&&z>B.pool.z1&&z<B.pool.z2)best=-2.2;
  else best=0;
 }
 return best;
}
function actorCollides(pos,height){
 const r=0.45;
 // 鍵がかかっている屋上への扉の前は通れない（横をすり抜けられない）
 if(!B.roofUnlocked&&pos.y>16.5&&pos.x>28.4+OX&&pos.x<29.6+OX&&pos.z>-34.2&&pos.z<-31.4)return roofDoor||true;
 for(const s of solidsNearWide(pos.x,pos.z)){
  if(s.maxY<=pos.y+0.56)continue;                 // 段差は乗り越える
  if(s.minY>=pos.y+height)continue;
  if(pos.x>s.minX-r&&pos.x<s.maxX+r&&pos.z>s.minZ-r&&pos.z<s.maxZ+r)return s;
 }
 // 閉まっているドア
 for(const d of doors){
  if(Math.abs(d.angle)>0.35)continue;
  if(Math.abs(pos.y-d.y)>2.6)continue;
  const dx=pos.x-d.x,dz=pos.z-d.z;
  if(dx*dx+dz*dz<1.15)return d;
 }
 return null;
}
function moveActor(pos,dx,dz,height){
 // すでに埋まっている場合は、埋まりが増えない移動を許可して脱出できるようにする
 const embedded=!!actorCollides(pos,height);
 if(dx!==0){pos.x+=dx;if(actorCollides(pos,height)&&!embedded)pos.x-=dx;}
 if(dz!==0){pos.z+=dz;if(actorCollides(pos,height)&&!embedded)pos.z-=dz;}
 pos.x=clamp(pos.x,OX-51,OX+91);pos.z=clamp(pos.z,-73,53);
}
function inPool(pos){
 return B.pool&&pos.x>B.pool.x1+0.4&&pos.x<B.pool.x2-0.4&&
        pos.z>B.pool.z1+0.4&&pos.z<B.pool.z2-0.4&&pos.y<0.25;
}
function rayBox(o,d,s){
 let tmin=0,tmax=1e9;
 const axes=[["x","minX","maxX"],["y","minY","maxY"],["z","minZ","maxZ"]];
 for(const[a,mn,mx]of axes){
  if(Math.abs(d[a])<1e-8){if(o[a]<s[mn]||o[a]>s[mx])return null;}
  else{
   let t1=(s[mn]-o[a])/d[a],t2=(s[mx]-o[a])/d[a];
   if(t1>t2)[t1,t2]=[t2,t1];
   tmin=Math.max(tmin,t1);tmax=Math.min(tmax,t2);
   if(tmin>tmax)return null;
  }
 }
 return tmin;
}
function raycastSolids(o,d,maxDist){
 let best=maxDist;const seen=new Set();
 const steps=Math.ceil(maxDist/4);
 for(let i=0;i<=steps;i++){
  const px=o.x+d.x*i*4,pz=o.z+d.z*i*4;
  for(const s of solidsNear(px,pz)){
   if(seen.has(s))continue;seen.add(s);
   const t=rayBox(o,d,s);
   if(t!==null&&t>0.05&&t<best)best=t;
  }
 }
 return best;
}
function losClear(a,b){
 const d=new THREE.Vector3().subVectors(b,a);
 const dist=d.length();d.normalize();
 if(raycastSolids(a,d,dist)<dist-0.4)return false;
 for(const sm of B.smokes){
  const toC=new THREE.Vector3().subVectors(sm.pos,a);
  const proj=toC.dot(d);
  if(proj>0&&proj<dist){
   const closest=a.clone().addScaledVector(d,proj);
   if(closest.distanceTo(sm.pos)<sm.r)return false;
  }
 }
 return true;
}
function eyePos(pos){return new THREE.Vector3(pos.x,pos.y+3.05,pos.z);}
function chestPos(pos){return new THREE.Vector3(pos.x,pos.y+2.0,pos.z);}

/* ---------- 武器・ダメージ ---------- */
function curWeaponId(){return SLOT_ORDER[B.slotIdx]==="carried"?null:B.weapons[SLOT_ORDER[B.slotIdx]]?.id;}
function curStat(){
 if(B.carried)return{name:B.carried.kind==="desk"?"机":"椅子",icon:"🪑",kind:"carried",dmg:36,rate:0.8,range:60};
 const w=B.weapons[SLOT_ORDER[B.slotIdx]];
 return w?WSTAT[w.id]:null;
}
function seShot(kind){
 if(kind==="rocket"||kind==="throw")se(140,0.35,"sawtooth");
 else if(kind==="melee")se(300,0.08,"triangle");
 else se(190,0.07,"square");
}
function tracer(a,b,color){
 const geo=new THREE.BufferGeometry().setFromPoints([a,b]);
 const line=new THREE.Line(geo,new THREE.LineBasicMaterial({color:color||0xffd83d,transparent:true,opacity:0.9}));
 scene.add(line);B.tracers.push({line,t:0.07});
}
function burst(pos,color,n,speed){
 for(let i=0;i<(n||14);i++){
  const m=new THREE.Mesh(new THREE.BoxGeometry(0.14,0.14,0.14),
   new THREE.MeshBasicMaterial({color}));
  m.position.copy(pos);scene.add(m);
  B.projectiles.push({mesh:m,vel:new THREE.Vector3(rand(-1,1),rand(0.2,1.4),rand(-1,1)).multiplyScalar(speed||5),
   grav:14,life:0.55,particle:true});
 }
}
function damageCP(amount,opts){
 opts=opts||{};
 if(B.deadC||B.phase!=="fight")return;
 B.hpC=Math.max(0,B.hpC-amount);
 B.hitmarkT=0.16;se(1200,0.05);
 if(B.cp){B.cp.alert=6;B.cp.lastKnown=PPOS().clone();}
 if(opts.blind)B.blindC=Math.max(B.blindC,opts.blind);
 if(opts.slow)B.slowC=Math.max(B.slowC,opts.slow);
 if(opts.burn)B.burnC=Math.max(B.burnC,opts.burn);
 burst(chestPos(B.cpChar.g.position),0xff5a6e,8,4);
 if(B.hpC<=0)killCP();
 updateBattleHUD();
}
function damagePlayer(amount,opts){
 opts=opts||{};
 if(B.deadP||B.phase!=="fight")return;
 B.hpP=Math.max(0,B.hpP-amount);
 B.dmgVinT=0.55;B.shake=Math.max(B.shake,0.22);se(160,0.14,"sawtooth");
 if(opts.blind)B.blindP=Math.max(B.blindP,opts.blind);
 if(opts.slow)B.slowP=Math.max(B.slowP,opts.slow);
 if(opts.burn)B.burnP=Math.max(B.burnP,opts.burn);
 if(B.hpP<=0)killPlayer();
 updateBattleHUD();
}
function explode(pos,dmg,splash,fromPlayer,burn){
 burst(pos,0xff8a3d,26,9);burst(pos,0x555555,14,5);
 se(90,0.5,"sawtooth");B.shake=Math.max(B.shake,0.35);
 // 自分の武器では自分にダメージを受けない（CPの自爆もなし）。相手にだけ効く
 const targets=fromPlayer
  ?[{pos:chestPos(B.cpChar.g.position),apply:(d,o)=>damageCP(d,o)}]
  :[{pos:chestPos(PPOS()),apply:(d,o)=>damagePlayer(d,o)}];
 targets.forEach(t=>{
  const dist=t.pos.distanceTo(pos);
  if(dist<splash+1.2&&(dist<1.6||losClear(pos,t.pos))){ // 壁の向こうには効かない
   const fall=clamp(1-dist/(splash+1.2),0.15,1);
   t.apply(Math.round(dmg*fall),{burn:burn||0});
  }
 });
}
function spawnProjectile(origin,dir,st,fromPlayer,extra){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(extra&&extra.big?0.42:0.17,10,10),
  new THREE.MeshBasicMaterial({color:(extra&&extra.color)||0xffd83d}));
 mesh.position.copy(origin);scene.add(mesh);
 B.projectiles.push({mesh,vel:dir.clone().multiplyScalar(st.speed||24),
  grav:st.kind==="rocket"?0:17,life:4,st,fromPlayer,extra:extra||{}});
}
function playerShoot(){
 const st=curStat();if(!st||B.phase!=="fight"||B.deadP)return;
 if(B.fireCd>0||B.reloading>0)return;
 const slot=SLOT_ORDER[B.slotIdx];
 const w=B.weapons[slot];
 if(!B.carried&&w){
  if(st.mag!==undefined&&w.ammo<=0){startReload();return;}
  if(st.count!==undefined&&w.count<=0){seBad();toast("もう持っていません。",1200);B.fireCd=0.3;return;}
 }
 B.fireCd=1/st.rate;
 const eye=eyePos(PPOS());
 const dir=new THREE.Vector3(Math.sin(B.yaw)*Math.cos(B.pitch),-Math.sin(B.pitch),Math.cos(B.yaw)*Math.cos(B.pitch));
 recoil=st.kind==="melee"?0.5:1;
 seShot(st.kind);
 if(B.carried){
  const kind=B.carried.kind;B.carried=null;
  spawnProjectile(eye.clone().addScaledVector(dir,0.8),dir,
   {kind:"throw",dmg:36,speed:26,splash:0},true,{big:true,color:0xe3c493,deskKind:kind});
  updateBattleHUD();return;
 }
 if(st.kind==="melee"||st.kind==="beam"){
  const range=st.range;
  const cpPos=chestPos(B.cpChar.g.position);
  const toCP=cpPos.clone().sub(eye);
  const dist=toCP.length();
  const wallDist=raycastSolids(eye,dir,range);
  if(st.kind==="beam")tracer(eye.clone().addScaledVector(dir,0.7),
   eye.clone().addScaledVector(dir,Math.min(range,wallDist)),0x3ec6e0);
  if(dist<range+0.7&&toCP.normalize().dot(dir)>0.86&&dist<wallDist+0.8){
   damageCP(st.kind==="beam"?st.dmg/st.rate:st.dmg,
    {blind:st.blind,slow:st.slow,burn:st.burn});
   if(st.id==="vacuum"||w.id==="vacuum"){
    const p=B.cpChar.g.position,pp=PPOS();
    const pull=new THREE.Vector3(pp.x-p.x,0,pp.z-p.z).normalize().multiplyScalar(0.35);
    moveActor(p,pull.x,pull.z,2.7);
   }
  }
  return;
 }
 if(w){
  if(st.mag!==undefined)w.ammo--;
  if(st.count!==undefined)w.count--;
 }
 if(st.kind==="gun"){
  const spread=st.spread*(B.ads?0.35:1);
  const d=dir.clone();
  d.x+=rand(-spread,spread);d.y+=rand(-spread,spread);d.z+=rand(-spread,spread);d.normalize();
  const wallDist=raycastSolids(eye,d,st.range);
  const cpPos=chestPos(B.cpChar.g.position);
  const toCP=cpPos.clone().sub(eye);
  const proj=toCP.dot(d);
  let hitDist=Math.min(wallDist,st.range),hitCP=false;
  if(proj>0&&proj<st.range){
   const closest=eye.clone().addScaledVector(d,proj);
   const headDist=closest.distanceTo(new THREE.Vector3(cpPos.x,cpPos.y+1.05,cpPos.z));
   if(closest.distanceTo(cpPos)<0.85||headDist<0.62){
    if(proj<wallDist+0.6){hitCP=true;hitDist=proj;}
   }
  }
  const end=eye.clone().addScaledVector(d,hitDist);
  tracer(eye.clone().addScaledVector(d,0.7).add(new THREE.Vector3(0,-0.18,0)),end);
  burst(end,hitCP?0xff5a6e:0xffd83d,hitCP?10:5,3.5);
  if(hitCP){
   const headshot=end.y>B.cpChar.g.position.y+2.65;
   damageCP(Math.round(st.dmg*(headshot?1.6:1)),{});
   if(headshot)toast("🎯 ヘッドショット！",900);
  }
  if(w&&w.ammo<=0)startReload();
 }else{ // rocket / throw / smoke
  spawnProjectile(eye.clone().addScaledVector(dir,0.9),dir,st,true,{});
 }
 updateBattleHUD();
}
let recoil=0;
function startReload(){
 const w=B.weapons[SLOT_ORDER[B.slotIdx]];if(!w)return;
 const st=WSTAT[w.id];
 if(st.mag===undefined||w.ammo>=st.mag||B.reloading>0)return;
 B.reloading=st.reload;B.reloadSlot=SLOT_ORDER[B.slotIdx];se(420,0.12,"triangle");
 toast("リロードしています…",Math.min(1600,st.reload*1000));
}
function switchSlot(i){
 if(i<0)i=SLOT_ORDER.length-1;if(i>=SLOT_ORDER.length)i=0;
 B.slotIdx=i;seClick();buildViewModel();updateBattleHUD(); // 机・椅子は持ち替えても持ったまま
}
function updateProjectiles(dt){
 for(let i=B.projectiles.length-1;i>=0;i--){
  const p=B.projectiles[i];
  p.life-=dt;
  const pos=p.mesh.position;
  const swimming=B.pool&&pos.x>B.pool.x1&&pos.x<B.pool.x2&&pos.z>B.pool.z1&&pos.z<B.pool.z2&&pos.y<B.pool.surface;
  if(swimming)p.vel.multiplyScalar(Math.max(0,1-dt*3.2)); // 水中は弾速が遅くなる
  p.vel.y-=(p.grav||0)*dt*(swimming?0.25:1);
  pos.addScaledVector(p.vel,dt);
  let dead=p.life<=0;
  if(!p.particle&&!dead){
   const hitSolid=solidsNear(pos.x,pos.z).some(s=>
    pos.x>s.minX&&pos.x<s.maxX&&pos.y>s.minY&&pos.y<s.maxY&&pos.z>s.minZ&&pos.z<s.maxZ);
   const cpD=pos.distanceTo(chestPos(B.cpChar.g.position));
   const plD=pos.distanceTo(chestPos(PPOS()));
   const hitActor=p.fromPlayer?cpD<1.0:plD<1.0;
   if(hitSolid||hitActor||pos.y<supportHeight(pos.x,pos.y+0.4,pos.z)-0.05){
    dead=true;
    const st=p.st||{};
    if(swimming){
     burst(pos,0x9fd4ef,10,3); // 水中では爆発しない
    }else if(st.kind==="smoke"){
     spawnSmoke(pos.clone());
    }else if(st.splash){
     explode(pos.clone(),st.dmg,st.splash,p.fromPlayer,st.burn);
    }else{
     burst(pos,0xffd83d,10,4);
     if(hitActor){
      const opts={blind:st.blind,slow:st.slow,burn:st.burn};
      if(p.fromPlayer)damageCP(st.dmg||10,opts);else damagePlayer(st.dmg||10,opts);
     }
    }
   }
  }
  if(dead){scene.remove(p.mesh);B.projectiles.splice(i,1);}
 }
 for(let i=B.tracers.length-1;i>=0;i--){
  B.tracers[i].t-=dt;
  if(B.tracers[i].t<=0){scene.remove(B.tracers[i].line);B.tracers.splice(i,1);}
 }
 for(let i=B.smokes.length-1;i>=0;i--){
  const sm=B.smokes[i];sm.t-=dt;
  sm.mesh.material.opacity=Math.min(0.82,sm.t/2);
  if(sm.t<=0){scene.remove(sm.mesh);B.smokes.splice(i,1);}
 }
}
function spawnSmoke(pos){
 const mesh=new THREE.Mesh(new THREE.SphereGeometry(3.4,16,12),
  new THREE.MeshLambertMaterial({color:0xdfe6ee,transparent:true,opacity:0.82}));
 mesh.position.copy(pos).y+=1.2;scene.add(mesh);
 B.smokes.push({mesh,pos:mesh.position.clone(),r:3.4,t:9});
 se(300,0.3,"sine");
}

/* ---------- CP ---------- */
function makeCP(){
 const type=pick(Object.keys(CP_TYPES));
 const name=pick(CP_NAMES);
 const colors=pick([
  {head:"#f5cd30",torso:"#c81e3a",arms:"#f5cd30",legs:"#2d3748"},
  {head:"#ff8a5c",torso:"#1e7d46",arms:"#ff8a5c",legs:"#2b6cb0"},
  {head:"#3ec6e0",torso:"#8b7bff",arms:"#3ec6e0",legs:"#2d3748"},
  {head:"#f7fafc",torso:"#f0a020",arms:"#f7fafc",legs:"#7d0f26"}]);
 const app=pick([
  {hairStyle:"spiky",hairColor:"#1a1a1a",eyes:"normal",mouth:"smile",pattern:"stripe"},
  {hairStyle:"cap",hairColor:"#3355d6",eyes:"happy",mouth:"open",pattern:"star"},
  {hairStyle:"long",hairColor:"#c81e3a",eyes:"wink",mouth:"cat",pattern:"tie"},
  {hairStyle:"mohawk",hairColor:"#5ee06e",eyes:"sleepy",mouth:"flat",pattern:"check"}]);
 if(B.cpChar)scene.remove(B.cpChar.g);
 B.cpChar=makeCharacter(colors,app);
 // 手に武器
 const wg=new THREE.Group();wg.position.set(0,-1.15,0.35);B.cpChar.armR.add(wg);
 const wid=CP_TYPES[type].weapon;
 if(wid==="rpg"){box(0.34,0.34,1.7,SM.dark,0,0,0.3,wg);box(0.5,0.5,0.5,SM.red,0,0,1.15,wg);}
 else if(wid==="assault"){box(0.18,0.3,1.35,SM.dark,0,0,0.35,wg);box(0.14,0.42,0.2,SM.dark,0,-0.32,0.15,wg);}
 else{box(0.16,0.26,0.72,SM.dark,0,0,0.2,wg);}
 B.cp={type,name,icon:pick(["🤖","🦊","🐉","⭐","🥷","🎮"]),weapon:wid,
  path:[],pathI:0,repath:0,fireCd:rand(0.6,1.4),burstLeft:0,burstPause:0,
  alert:0,lastKnown:null,hideRoom:null,hideT:0,strafeDir:1,strafeT:0,
  vy:0,onGround:true,walkPhase:0,stuckT:0,lastPos:new THREE.Vector3()};
 return B.cp;
}
function cpShoot(){
 const cp=B.cp,st=WSTAT[cp.weapon];
 const from=eyePos(B.cpChar.g.position);
 const target=chestPos(PPOS());
 const dist=from.distanceTo(target);
 const acc={rush:0.34,hide:0.5,dodge:0.42,aim:0.72}[cp.type];
 const blindFactor=B.blindC>0?0.25:1;
 seShot(st.kind);
 if(st.kind==="rocket"){
  const dir=target.clone().sub(from).normalize();
  dir.x+=rand(-0.03,0.03);dir.y+=rand(-0.02,0.03);dir.z+=rand(-0.03,0.03);dir.normalize();
  spawnProjectile(from.clone().addScaledVector(dir,0.9),dir,
   Object.assign({},st,{dmg:46,speed:27}),false,{});
  return;
 }
 const dmg={assault:5,pistol:8,revolver:17}[cp.weapon]||6;
 const hit=Math.random()<acc*blindFactor*clamp(1.15-dist/70,0.35,1);
 const end=hit?target.clone():target.clone().add(new THREE.Vector3(rand(-2.2,2.2),rand(-1.2,1.6),rand(-2.2,2.2)));
 tracer(from.clone().add(new THREE.Vector3(0,-0.25,0)),end,0xff8a5c);
 burst(end,hit?0xff5a6e:0xffd83d,hit?8:4,3);
 if(hit)damagePlayer(dmg,{});
}
function updateCP(dt){
 const cp=B.cp;if(!cp||B.deadC)return;
 const pos=B.cpChar.g.position,pp=PPOS();
 const distP=Math.hypot(pp.x-pos.x,pp.z-pos.z);
 const seePlayer=B.phase==="fight"&&!B.deadP&&distP<52&&
  losClear(eyePos(pos),chestPos(pp));
 if(seePlayer){cp.alert=5;cp.lastKnown=pp.clone();}
 else if(cp.alert>0)cp.alert-=dt;
 // 目標決定
 cp.repath-=dt;
 let target=null;
 if(cp.type==="hide"&&cp.alert<=0){
  if(!cp.hideRoom||cp.hideT<=0){
   const cand=rooms.filter(r=>r.floor<=2&&["classroom","library","prep"].includes(r.type));
   cp.hideRoom=pick(cand);cp.hideT=rand(14,24);
  }
  cp.hideT-=dt;
  target=new THREE.Vector3(cp.hideRoom.cx+OX,cp.hideRoom.y,cp.hideRoom.cz);
 }else if(cp.lastKnown&&(cp.alert>0||cp.type!=="hide")){
  target=cp.lastKnown.clone();
 }else{
  target=pp.clone(); // 探しに行く
 }
 if(cp.repath<=0||!cp.path.length){
  cp.repath=cp.type==="rush"?1.1:1.8;
  cp.path=findPath(pos.x,pos.y,pos.z,target.x,target.y,target.z);
  if(!cp.path){ // 到達できない場所へは直進せず、同じ階の廊下で待つ
   const f=clamp(Math.round(pos.y/FH),0,4);
   const corr=B.graphCorr[f];
   const nodes=[...corr.B,...corr.L,...corr.R,corr.cBL,corr.cBR].map(id=>graph.nodes[id]);
   nodes.sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z));
   cp.path=[nodes[0]];
  }else cp.path.push({x:target.x,y:target.y,z:target.z});
  cp.pathI=0;
 }
 // 移動
 let mx=0,mz=0,moving=false;
 const combat=seePlayer&&distP<34;
 if(!(cp.type==="hide"&&!seePlayer&&distP>9&&cp.pathI>=cp.path.length-1)){
  while(cp.pathI<cp.path.length){
   const n=cp.path[cp.pathI];
   if(Math.hypot(n.x-pos.x,n.z-pos.z)<1.5&&Math.abs(n.y-pos.y)<2.4)cp.pathI++;
   else break;
  }
  const n=cp.path[Math.min(cp.pathI,cp.path.length-1)];
  if(n){
   const dx=n.x-pos.x,dz=n.z-pos.z,d=Math.hypot(dx,dz);
   if(d>0.5&&!(combat&&distP<7&&cp.type!=="rush")){
    mx=dx/d;mz=dz/d;moving=true;
   }
  }
 }
 // 戦闘中の動き（個性）
 if(combat){
  const toP=new THREE.Vector3(pp.x-pos.x,0,pp.z-pos.z).normalize();
  const side=new THREE.Vector3(-toP.z,0,toP.x);
  cp.strafeT-=dt;
  if(cp.strafeT<=0){cp.strafeT=rand(0.5,1.3);cp.strafeDir*=-1;}
  if(cp.type==="dodge"){
   mx+=side.x*cp.strafeDir*1.15;mz+=side.z*cp.strafeDir*1.15;moving=true;
   if(cp.onGround&&Math.random()<dt*0.9){cp.vy=9.5;cp.onGround=false;}
  }else if(cp.type==="aim"){
   mx+=side.x*cp.strafeDir*0.35;mz+=side.z*cp.strafeDir*0.35;moving=true;
  }else if(cp.type==="rush"&&distP>6){
   mx=toP.x;mz=toP.z;moving=true;
  }else if(cp.type==="hide"){
   mx=0;mz=0;moving=false;
  }
 }
 const speed=(cp.type==="rush"?9.8:8.6)*(B.slowC>0?0.55:1)*(inPool(pos)?1.25:1);
 if(moving){
  const len=Math.hypot(mx,mz);mx/=len;mz/=len;
  moveActor(pos,mx*speed*dt,mz*speed*dt,2.7);
  cp.walkPhase+=dt*11;
 }
 // 向き
 const faceTarget=seePlayer||cp.alert>0?pp:(cp.path[cp.pathI]||pp);
 const targetRot=Math.atan2(faceTarget.x-pos.x,faceTarget.z-pos.z);
 let diff=targetRot-B.cpChar.g.rotation.y;
 while(diff>Math.PI)diff-=Math.PI*2;
 while(diff<-Math.PI)diff+=Math.PI*2;
 B.cpChar.g.rotation.y+=diff*Math.min(1,dt*9);
 // 重力・地面
 const ground=supportHeight(pos.x,pos.y,pos.z);
 if(inPool(pos)&&ground<=-2){
  pos.y+=( -1.85-pos.y)*Math.min(1,dt*4);cp.vy=0;cp.onGround=true;
 }else if(pos.y>ground+0.03||!cp.onGround){
  cp.vy-=26*dt;pos.y+=cp.vy*dt;
  if(pos.y<=ground){pos.y=ground;cp.vy=0;cp.onGround=true;}
 }else{pos.y=ground;cp.onGround=true;}
 // アニメーション
 const sw=moving&&cp.onGround?Math.sin(cp.walkPhase)*0.8:0;
 B.cpChar.legL.rotation.x=-sw;B.cpChar.legR.rotation.x=sw;
 B.cpChar.armL.rotation.x=sw;
 B.cpChar.armR.rotation.x=combat?-1.45:-sw; // 武器を構える
 B.cpChar.g.scale.y=(cp.type==="hide"&&!seePlayer)?0.74:1;
 // 射撃
 cp.fireCd-=dt;
 if(combat&&B.phase==="fight"){
  if(cp.burstLeft>0){
   if(cp.fireCd<=0){
    cpShoot();cp.burstLeft--;
    cp.fireCd=cp.weapon==="assault"?0.16:(cp.weapon==="revolver"?0.85:0.42);
    if(cp.burstLeft<=0)cp.fireCd=rand(0.9,1.7)/(cp.type==="aim"?1.35:1);
   }
  }else if(cp.fireCd<=0){
   cp.burstLeft=cp.weapon==="assault"?rand(4,8)|0:(cp.weapon==="rpg"?1:rand(2,4)|0);
   cp.fireCd=0.05;
  }
 }
 // 詰まり検知で再経路
 cp.stuckT+=dt;
 if(cp.stuckT>1.6){
  if(moving&&pos.distanceTo(cp.lastPos)<2.0){ // 壁際で往復している場合も詰まりとみなす
   cp.stuckCount=(cp.stuckCount||0)+1;cp.repath=0;
   if(cp.stuckCount>=3){ // 詰まり続けたら経路の次の地点へ移動する
    const n=cp.path[Math.min(cp.pathI,cp.path.length-1)];
    if(n){pos.set(n.x,n.y,n.z);cp.vy=0;}
    cp.stuckCount=0;
   }
  }else cp.stuckCount=0;
  cp.lastPos.copy(pos);cp.stuckT=0;
 }
}

/* ---------- ビューモデル（一人称の武器） ---------- */
let viewModel=null;
function buildViewModel(){
 if(viewModel){camera.remove(viewModel);}
 viewModel=new THREE.Group();
 viewModel.position.set(0.42,-0.4,-0.85);viewModel.scale.set(0.78,0.78,0.78);
 viewModel.rotation.y=0.06;
 camera.add(viewModel);
 if(!scene.children.includes(camera))scene.add(camera);
 const st=curStat();if(!st)return;
 const dark=new THREE.MeshStandardMaterial({color:0x232838,roughness:.45,metalness:.5,envMapIntensity:.8});
 const wood=new THREE.MeshStandardMaterial({color:0xa9743f,roughness:.7,metalness:0,envMapIntensity:.5});
 const add=(w,h,d,mat,x,y,z,rx,rz)=>{
  const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  m.position.set(x,y,z);if(rx)m.rotation.x=rx;if(rz)m.rotation.z=rz;
  viewModel.add(m);return m;
 };
 const id=B.carried?B.carried.kind:B.weapons[SLOT_ORDER[B.slotIdx]].id;
 if(id==="assault"){add(0.13,0.22,0.95,dark,0,0,-0.25);add(0.1,0.34,0.16,dark,0,-0.26,-0.05,0.25);add(0.08,0.16,0.3,dark,0,0.17,-0.3);}
 else if(id==="rpg"){const tube=new THREE.Mesh(new THREE.CylinderGeometry(0.17,0.17,1.15,14),new THREE.MeshLambertMaterial({color:0x3f5a36}));
  tube.rotation.x=Math.PI/2;tube.position.set(0,0.08,-0.3);viewModel.add(tube);
  add(0.12,0.3,0.18,dark,0,-0.22,0.05);}
 else if(id==="pistol"||id==="revolver"){add(0.11,0.17,0.55,dark,0,0.02,-0.2);add(0.1,0.34,0.15,wood,0,-0.22,0.02,0.3);
  if(id==="revolver"){const cyl=new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.11,0.14,12),SM.metal);
   cyl.rotation.z=Math.PI/2;cyl.position.set(0,0.02,-0.12);viewModel.add(cyl);}}
 else if(id==="fist"){const hc=AVATAR?avatarArmColors(AVATAR,AVATAR.name):null;
  add(0.24*(hc?hc.thick:1),0.24*(hc?hc.thick:1),0.28,
   new THREE.MeshLambertMaterial({color:hc?hc.hand:S.colors.arms,transparent:!!hc&&hc.alpha<1,opacity:hc?hc.alpha:1}),0,-0.05,-0.25);}
 else if(id==="knife"){add(0.07,0.09,0.3,wood,0,-0.05,-0.05);add(0.03,0.16,0.52,SM.metal,0,0.02,-0.45);}
 else if(id==="grenade"||id==="smoke"){const s=new THREE.Mesh(new THREE.SphereGeometry(0.19,14,12),
   new THREE.MeshLambertMaterial({color:id==="grenade"?0x3f5a36:0xb9c2d4}));
  s.position.set(0,-0.02,-0.3);viewModel.add(s);add(0.08,0.14,0.08,SM.metal,0,0.2,-0.3);}
 else if(id==="vacuum"){add(0.34,0.4,0.62,new THREE.MeshLambertMaterial({color:0xc81e3a}),0,-0.08,-0.15);
  add(0.13,0.13,0.85,SM.metal,0,0.08,-0.75);}
 else if(id==="pan"){const p=new THREE.Mesh(new THREE.CylinderGeometry(0.34,0.3,0.09,20),SM.dark);
  p.position.set(0,0.02,-0.62);viewModel.add(p);add(0.08,0.06,0.55,SM.black,0,-0.02,-0.2);}
 else if(id==="broom"||id==="mop"){add(0.07,0.07,1.25,wood,0,0,-0.45,0.5);
  add(0.34,0.42,0.16,new THREE.MeshLambertMaterial({color:id==="broom"?0xd9a441:0xe8edf5}),0,-0.34,-0.95);}
 else if(id==="eraser"){add(0.34,0.16,0.2,new THREE.MeshLambertMaterial({color:0x3355d6}),0,-0.02,-0.4);}
 else if(id==="candle"){add(0.15,0.42,0.15,SM.white,0,-0.05,-0.4);
  const flame=new THREE.Mesh(new THREE.ConeGeometry(0.07,0.24,8),new THREE.MeshBasicMaterial({color:0xffb03a}));
  flame.position.set(0,0.28,-0.4);viewModel.add(flame);}
 else if(id==="rag"){add(0.4,0.1,0.4,SM.white,0,-0.05,-0.4,0.4);}
 else if(id==="chalk"){add(0.07,0.07,0.34,SM.white,0,0,-0.4,Math.PI/2.4);}
 else if(id==="testtube"){const t=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.46,12),
   new THREE.MeshLambertMaterial({color:0x7CFC00,transparent:true,opacity:0.85}));
  t.position.set(0,0,-0.4);t.rotation.x=0.5;viewModel.add(t);}
 else if(id==="desk"){add(0.85,0.08,0.58,SM.deskTop,0,-0.12,-0.55);add(0.7,0.5,0.45,SM.metal,0,-0.42,-0.55);}
 else if(id==="chair"){add(0.52,0.07,0.48,SM.chair,0,-0.18,-0.55);add(0.52,0.55,0.07,SM.chair,0,0.12,-0.78);}
 /* アバター適用時：一人称の腕（袖→前腕→手）。色はコーデの袖・長袖/半袖・ボディの上書き通り、
    太さもボディ通り（マッチョ太く、スケルトン細く等）。拳は拳自体が手なので手は重ねない */
 if(AVATAR){
  const ac=avatarArmColors(AVATAR,AVATAR.name),th=ac.thick;
  const armMat=c=>new THREE.MeshLambertMaterial({color:c,transparent:ac.alpha<1,opacity:ac.alpha});
  add(0.3*th,0.3*th,0.44,armMat(ac.sleeve),0.27,-0.47,0.3,-0.5,-0.38);   // 袖（肩側）
  add(0.26*th,0.26*th,0.55,armMat(ac.lower),0.15,-0.31,0.03,-0.5,-0.3); // 前腕
  if(AVATAR.body==="robot"){
   const joint=new THREE.Mesh(new THREE.SphereGeometry(0.17*th,14,10),armMat(0x475569));
   joint.position.set(0.05,-0.2,-0.1);viewModel.add(joint);
  }
  if(id!=="fist")add(0.24*th,0.24*th,0.28,armMat(ac.hand),0.03,-0.17,-0.04); // 手
 }
}

/* ---------- HUD ---------- */
function fmtTime(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");}
function updateBattleHUD(){
 if(!B.active)return;
 const hudSig=[B.scoreP,B.scoreC,B.phase==="countdown"?Math.ceil(B.countdown):fmtTime(B.timer),
  Math.ceil(B.hpP),Math.ceil(B.hpC)].join("|");
 if(hudSig!==updateBattleHUD._hudSig){
  updateBattleHUD._hudSig=hudSig;
  $b("vsScoreP").textContent=B.scoreP;
  $b("vsScoreC").textContent=B.scoreC;
  $b("vsTimer").textContent=B.phase==="countdown"?Math.ceil(B.countdown):fmtTime(B.timer);
  const hpP=$b("vsHpP"),hpC=$b("vsHpC");
  hpP.style.width=clamp(B.hpP/150*100,0,100)+"%";
  hpC.style.width=clamp(B.hpC/150*100,0,100)+"%";
  hpP.className="vsHp"+(B.hpP<45?" low":"");
  hpC.className="vsHp"+(B.hpC<45?" low":"");
  $b("battleHpVal").textContent=Math.ceil(B.hpP);
  $b("battleHpBar").style.width=clamp(B.hpP/150*100,0,100)+"%";
 }
 const sig=SLOT_ORDER.map(s=>{const w=B.weapons[s];return w?w.id+":"+w.ammo+":"+w.count:"";}).join("|")+
   B.slotIdx+(B.carried?B.carried.kind:"");
 if(sig===updateBattleHUD._sig)return;
 updateBattleHUD._sig=sig;
 $b("weaponSlots").innerHTML=SLOT_ORDER.map((slot,i)=>{
  const w=B.weapons[slot];if(!w)return"";
  const st=WSTAT[w.id];
  const ammo=st.mag!==undefined?w.ammo+" / "+st.mag:(st.count!==undefined?"× "+w.count:"∞");
  const carriedHere=B.carried&&i===B.slotIdx;
  return `<div class="wSlot ${i===B.slotIdx?"sel":""}">
   <span class="wi">${carriedHere?"🪑":st.icon}</span>
   <span class="wn">${carriedHere?(B.carried.kind==="desk"?"机":"椅子"):st.name}</span>
   <span class="wa">${carriedHere?"投げます":ammo}</span></div>`;
 }).join("");
}
let bannerTimer=null;
function showBanner(big,sub,ms){
 $b("bannerBig").textContent=big;
 $b("bannerSub").textContent=sub||"";
 $b("battleBanner").style.display="block";
 clearTimeout(bannerTimer);
 if(ms)bannerTimer=setTimeout(()=>$b("battleBanner").style.display="none",ms);
}
function hideBanner(){$b("battleBanner").style.display="none";}

/* ---------- ロードアウト / 開始 ---------- */
function validateLoadout(){
 const initial={main:"assault",sub:"pistol",melee:"fist",utility:"grenade"};
 SLOT_ORDER.forEach(slot=>{
  if(!S.weaponsOwned.includes(B.loadout[slot]))B.loadout[slot]=initial[slot];
 });
}
function openLoadout(){
 if(!B.built){buildSchool();B.built=true;}
 validateLoadout();
 makeCP();
 renderLoadout();
}
function renderLoadout(){
 B.phase="loadout";
 closePanel();
 let h=`<h2 style="font-size:26px;margin-bottom:4px">⚔️ デュエル（CP 1v1）</h2>
  <p class="note">5点マッチです。1ラウンドは1分30秒、HPは150です。
  あなたは1年A組（4階）、相手は3年1組（2階）から開始します。</p>
  ${AVATAR?`<div class="card"><div class="ci" style="background:${avatarCss(AVATAR.outfit!=="plain"?avOutfitDef(AVATAR.outfit).shirt:AVATAR.shirt)}">🧍</div><div class="ct">
   <b>${escapeHtml(AVATAR.name)}</b><span>${escapeHtml(AVATAR.message||"ブロライプロフィールのアバターで参加します。")}</span></div></div>`:""}
  <div class="card"><div class="ci">${B.cp.icon}</div><div class="ct">
   <b>相手：${B.cp.name}</b><span>${CP_TYPES[B.cp.type].label}</span></div></div>
  <h3>武器を選択してください（所持している武器のみ）</h3>`;
 SLOT_ORDER.forEach(slot=>{
  h+=`<p class="note" style="margin-top:10px">${SLOT_LABEL[slot]}</p><div class="optRow">`;
  WEAPONS[slot].items.forEach(w=>{
   const owned=S.weaponsOwned.includes(w.id);
   h+=`<button class="optBtn ${B.loadout[slot]===w.id?"sel":""}" ${owned?"":"disabled style='opacity:.4'"}
     onclick="Battle.setLoadout('${slot}','${w.id}')">${w.icon} ${w.name}${owned?"":"（未所持）"}</button>`;
  });
  h+=`</div>`;
 });
 h+=`<div class="row" style="margin-top:18px">
   <button class="btn gray" onclick="Battle.cancelLoadout()">戻ります</button>
   <button class="btn" style="flex:1;font-size:18px;padding:14px" onclick="Battle.startMatch()">デュエルを開始します！</button>
  </div>`;
 $b("loadoutPanel").innerHTML=h;
 loadoutWrap.style.display="flex";
}
function setLoadout(slot,id){
 if(!S.weaponsOwned.includes(id))return;
 B.loadout[slot]=id;seClick();renderLoadout();
}
function cancelLoadout(){
 loadoutWrap.style.display="none";B.phase="idle";seClick();
}
function resetRound(){
 B.hpP=150;B.hpC=150;B.deadP=false;B.deadC=false;B.spectate=false;
 B.timer=90;B.slotIdx=0;B.carried=null;B.reloading=0;B.fireCd=0;B.firing=false;
 B.blindP=B.slowP=B.burnP=B.blindC=B.slowC=B.burnC=0;
 B.weapons={};
 SLOT_ORDER.forEach(slot=>{
  const id=B.loadout[slot],st=WSTAT[id];
  B.weapons[slot]={id,ammo:st.mag,count:st.count};
 });
 pickups.forEach(p=>{p.taken=false;p.mesh.visible=true;});
 deskRegistry.forEach(d=>setDeskVisible(d,true));
 if(keyPickup){keyPickup.taken=B.roofUnlocked;keyPickup.mesh.visible=!B.roofUnlocked;}
 B.projectiles.forEach(p=>scene.remove(p.mesh));B.projectiles=[];
 B.smokes.forEach(s=>scene.remove(s.mesh));B.smokes=[];
 B.tracers.forEach(t=>scene.remove(t.line));B.tracers=[];
 doors.forEach(d=>{d.angle=0;d.target=0;d.pivot.rotation.y=d.ry;});
 if(B.elevator){B.elevator.y=0;B.elevator.floor=0;B.elevator.target=0;B.elevator.moving=false;B.elevator.wait=0;}
 const pp=PPOS();
 pp.set(-36.9+OX,13.5,-28);player.g.rotation.set(0,Math.PI/2,0);player.g.scale.y=1;
 B.yaw=Math.PI/2;B.pitch=0;B.vy=0;B.onGround=true;B.emoteId=null;
 const cp=B.cpChar.g.position;
 cp.set(-36.9+OX,4.5,-28);B.cpChar.g.rotation.set(0,Math.PI/2,0);B.cpChar.g.scale.y=1;
 B.cpChar.g.visible=true;
 B.cp.path=[];B.cp.pathI=0;B.cp.repath=0;B.cp.alert=0;B.cp.lastKnown=null;
 B.cp.hideRoom=null;B.cp.fireCd=1.2;B.cp.burstLeft=0;B.cp.vy=0;B.cp.onGround=true;
 buildViewModel();updateBattleHUD();
}
function startMatch(){
 validateLoadout();
 if(document.activeElement&&document.activeElement.blur)document.activeElement.blur();
 loadoutWrap.style.display="none";resultWrap.style.display="none";
 if(!B.active){
  B.lobbyPos={pos:PPOS().clone(),rot:player.g.rotation.y,camYaw,camPitch};
 }
 B.active=true;B.scoreP=0;B.scoreC=0;B.matchOver=false;
 B.roofUnlocked=false;B.hasKey=false;B.statsCounted=false;
 S.stats.duelsPlayed++;save();
 school.visible=true;
 scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=0.38;});
 npcs.forEach(n=>n.c.g.visible=false);
 scene.background=new THREE.Color(0x9fd4ef);
 scene.fog=new THREE.Fog(0xcfe8f7,90,240);
 sun.position.set(OX+45,70,35);
 sun.shadow.camera.left=-95;sun.shadow.camera.right=95;
 sun.shadow.camera.top=95;sun.shadow.camera.bottom=-95;
 sun.target.position.set(OX,0,-5);scene.add(sun.target);
 sun.shadow.camera.updateProjectionMatrix();
 document.body.classList.add("battleOn");
 $b("battleUI").style.display="block";
 $b("vsIconP").textContent="🧍";
 $b("vsIconP").style.background=AVATAR?avatarCss(AVATAR.outfit!=="plain"?avOutfitDef(AVATAR.outfit).shirt:AVATAR.shirt):S.colors.torso;
 $b("vsNameP").textContent=AVATAR?AVATAR.name:"あなた";
 $b("vsNameP").title=AVATAR?AVATAR.name:"";
 $b("vsIconC").textContent=B.cp.icon;
 $b("vsNameC").textContent=B.cp.name;
 $b("vsNameC").title=B.cp.name;
 $b("btnFire").style.display=isTouch?"block":"none";
 $b("btnSwap").style.display=isTouch?"block":"none";
 resetRound();
 B.phase="countdown";B.countdown=3.2;
 showBanner("VS",(AVATAR?AVATAR.name+" vs ":"")+B.cp.icon+" "+B.cp.name+"（"+CP_TYPES[B.cp.type].label+"）");
 seOpen();
}
function killCP(){
 B.deadC=true;B.scoreP++;
 S.stats.eliminations++;save();
 B.cpChar.g.rotation.x=-1.35; // その場で硬直して倒れる
 burst(chestPos(B.cpChar.g.position),0xffd83d,30,8);
 showBanner("エリミネーション！","あなたがポイントを獲得しました。",2600);
 seBuy();endRound();
}
function killPlayer(){
 B.deadP=true;B.scoreC++;B.spectate=true;
 showBanner("やられました…","相手の視点で観戦します。",2600);
 seBad();endRound();
}
function endRound(){
 B.phase="roundEnd";B.roundEndT=3.0;B.firing=false;
 updateBattleHUD();
}
function finishMatch(){
 B.phase="result";B.matchOver=true;
 const win=B.scoreP>B.scoreC;
 if(win&&!B.statsCounted){
  B.statsCounted=true;
  S.stats.duelsWon++;S.level++;save();
 }
 player.g.visible=true;
 hideBanner();
 showBanner(win?"VICTORY":"DEFEAT",win?"勝利しました！レベルが1上がりました。":"敗北しました。もう一度挑戦してください。");
 if(win){emoteAnim=S.emoteEquipped;emoteTime=0;}
 const panel=$b("resultPanel");
 panel.innerHTML=`
  <div style="font-size:54px">${win?"🏆":"💀"}</div>
  <h2 style="font-size:34px">${win?"勝利しました！":"敗北しました…"}</h2>
  <p style="font-size:22px;font-weight:900;margin:8px 0">${escapeHtml(AVATAR?AVATAR.name:"あなた")} ${B.scoreP} - ${B.scoreC} ${escapeHtml(B.cp.name)}</p>
  <p class="note">相手：${B.cp.icon} ${B.cp.name}（${CP_TYPES[B.cp.type].label}）<br>
  デュエル勝利数：${S.stats.duelsWon}　エリミネーション：${S.stats.eliminations}　レベル：${S.level}</p>
  <div class="row" style="margin-top:16px">
   <button class="btn gray" style="flex:1" onclick="Battle.exitToLobby()">ロビーへ戻ります</button>
   <button class="btn" style="flex:1" onclick="Battle.rematch()">もう一度デュエルします</button>
  </div>`;
 resultWrap.style.display="none";
 clearTimeout(finishMatch._t);
 finishMatch._t=setTimeout(()=>{if(B.phase==="result")resultWrap.style.display="flex";},1500);
 if(document.pointerLockElement)document.exitPointerLock();
}
function rematch(){
 clearTimeout(finishMatch._t);
 resultWrap.style.display="none";hideBanner();
 makeCP();
 $b("vsIconC").textContent=B.cp.icon;
 startMatch();
}
function exitToLobby(){
 clearTimeout(finishMatch._t);
 B.active=false;B.phase="idle";B.firing=false;B.ads=false;
 B.projectiles.forEach(p=>scene.remove(p.mesh));B.projectiles=[];
 B.smokes.forEach(s=>scene.remove(s.mesh));B.smokes=[];
 B.tracers.forEach(t=>scene.remove(t.line));B.tracers=[];
 resultWrap.style.display="none";loadoutWrap.style.display="none";
 hideBanner();
 $b("battleUI").style.display="none";
 document.body.classList.remove("battleOn");
 school.visible=false;
 scene.traverse(o=>{if(o.isHemisphereLight)o.intensity=0.55;});
 if(B.cpChar)B.cpChar.g.visible=false;
 npcs.forEach(n=>n.c.g.visible=true);
 scene.background=new THREE.Color(0xdfe9f5);
 scene.fog=new THREE.Fog(0xdfe9f5,55,110);
 sun.position.set(18,30,12);
 sun.shadow.camera.left=-34;sun.shadow.camera.right=34;
 sun.shadow.camera.top=34;sun.shadow.camera.bottom=-34;
 sun.target.position.set(0,0,0);sun.shadow.camera.updateProjectionMatrix();
 if(B.lobbyPos){
  PPOS().copy(B.lobbyPos.pos);
  player.g.rotation.set(0,B.lobbyPos.rot,0);
  camYaw=B.lobbyPos.camYaw;camPitch=B.lobbyPos.camPitch;
 }
 player.g.visible=true;player.g.scale.y=1;
 if(viewModel)viewModel.visible=false;
 if(document.pointerLockElement)document.exitPointerLock();
 toast("ロビーへ戻りました。",1800);
 updateHUD();
}

/* ---------- インタラクト（E） ---------- */
function nearestInteract(){
 const pp=PPOS();
 let best=null,bd=3.0;
 if(keyPickup&&!keyPickup.taken){
  const d=Math.hypot(pp.x-keyPickup.x,pp.z-keyPickup.z)+Math.abs(pp.y-keyPickup.y)*1.5;
  if(d<bd){bd=d;best={kind:"key",label:"屋上への扉の鍵を回収します"};}
 }
 for(const p of pickups){
  if(p.taken)continue;
  const d=Math.hypot(pp.x-p.x,pp.z-p.z)+Math.abs(pp.y-p.y)*1.5;
  if(d<bd){bd=d;best={kind:"pickup",p,label:p.label+"を回収します（"+SLOT_LABEL[p.slot]+"）"};}
 }
 if(!B.carried){
  for(const d of deskRegistry){
   if(!d.active||Math.abs(pp.y-d.y)>3)continue;
   const dist=Math.hypot(pp.x-d.x,pp.z-d.z)+Math.abs(pp.y-d.y)*1.5;
   if(dist<2.6&&dist<bd+0.4){
    const chairOff=new THREE.Vector3(0,0,-0.85).applyAxisAngle(new THREE.Vector3(0,1,0),d.rot);
    const chairDist=Math.hypot(pp.x-(d.x+chairOff.x),pp.z-(d.z+chairOff.z));
    const deskDist=Math.hypot(pp.x-d.x,pp.z-d.z);
    best={kind:"desk",d,chair:chairDist<deskDist,
          label:(chairDist<deskDist?"椅子":"机")+"を持ちます"};
    bd=dist;
   }
  }
 }
 const el=B.elevator;
 if(el){
  const inside=pp.x>el.x1&&pp.x<el.x2&&pp.z>el.z1&&pp.z<el.z2&&Math.abs(pp.y-el.y)<2.6;
  const nearDoor=Math.hypot(pp.x-(34.6+OX),pp.z+18.5)<3.4&&Math.abs(pp.y-el.y)<7;
  if(inside)best={kind:"elevator",label:"エレベーターで移動します（現在"+(el.floor+1)+"F）"};
  else if(nearDoor&&Math.abs(pp.y-el.y)>2.6)
   best={kind:"elevatorCall",label:"エレベーターを呼びます"};
 }
 if(roofDoor&&!B.roofUnlocked){
  const d=Math.hypot(pp.x-roofDoor.x,pp.z-roofDoor.z)+Math.abs(pp.y-roofDoor.y)*1.5;
  if(d<3.4)best={kind:"roofDoor",label:B.hasKey?"鍵で屋上への扉を開けます":"屋上への扉は鍵がかかっています"};
 }
 return best;
}
function interact(){
 if(!B.active||B.phase!=="fight"||B.deadP)return;
 const it=nearestInteract();if(!it)return;
 if(it.kind==="key"){
  keyPickup.taken=true;keyPickup.mesh.visible=false;B.hasKey=true;
  seBuy();toast("🗝️ 屋上への扉の鍵を回収しました！屋上への扉は階段2の上です。",3400);
 }else if(it.kind==="pickup"){
  const p=it.p;p.taken=true;p.mesh.visible=false;
  const st=WSTAT[p.itemId];
  B.weapons[p.slot]={id:p.itemId,ammo:st.mag,count:st.count};
  B.slotIdx=SLOT_ORDER.indexOf(p.slot);
  if(B.carried){setDeskVisible(B.carried.entry,true);B.carried=null;} // 持っていた机・椅子は戻す
  seBuy();toast(st.icon+" "+st.name+"を回収しました！",1800);
  buildViewModel();
 }else if(it.kind==="desk"){
  B.carried={kind:it.chair?"chair":"desk",entry:it.d};
  setDeskVisible(it.d,false);
  seClick();toast((it.chair?"椅子":"机")+"を持ちました。左クリックで投げます。",1800);
  buildViewModel();
 }else if(it.kind==="elevator"){
  const el=B.elevator;
  if(el.moving||el.wait>0)return;
  let next=el.floor+el.dir;
  if(next>3){el.dir=-1;next=el.floor-1;}
  if(next<0){el.dir=1;next=el.floor+1;}
  el.target=next;el.wait=1; // 待ち時間1秒
  seClick();toast("エレベーターが移動します。お待ちください。",1400);
 }else if(it.kind==="elevatorCall"){
  const el=B.elevator;
  if(el.moving||el.wait>0)return;
  el.target=clamp(Math.round(PPOS().y/FH),0,3);el.wait=1;
  seClick();toast("エレベーターを呼びました。",1400);
 }else if(it.kind==="roofDoor"){
  if(B.hasKey){
   B.roofUnlocked=true;seBuy();
   toast("🗝️ 屋上への扉を開けました！マッチ終了まで有効です。",3200);
  }else{seBad();toast("鍵がかかっています。鍵は職員室の奥にあります。",2600);}
 }
 updateBattleHUD();
}

/* ---------- ドア・エレベーター更新 ---------- */
function updateDoors(dt){
 const pp=PPOS(),cp=B.cpChar?B.cpChar.g.position:null;
 for(const d of doors){
  const nearP=Math.hypot(pp.x-d.x,pp.z-d.z)<3.4&&Math.abs(pp.y-d.y)<2.6;
  const nearC=cp&&Math.hypot(cp.x-d.x,cp.z-d.z)<3.4&&Math.abs(cp.y-d.y)<2.6;
  let open=nearP||nearC;
  if(d===roofDoor&&!B.roofUnlocked)open=false;
  d.target=open?-1.85:0;
  const prev=d.angle;
  d.angle+=(d.target-d.angle)*Math.min(1,dt*7);
  d.pivot.rotation.y=d.ry+d.angle;
  if(Math.abs(prev)<0.25&&Math.abs(d.angle)>=0.25&&nearP)se(340,0.16,"triangle");
 }
}
function updateElevator(dt){
 const el=B.elevator;if(!el)return;
 if(el.wait>0){
  el.wait-=dt;
  if(el.wait<=0&&el.target!==el.floor)el.moving=true;
 }
 if(el.moving){
  const targetY=el.target*FH;
  const dy=targetY-el.y;
  const step=clamp(dy,-3.4*dt,3.4*dt);
  el.y+=step;
  const pp=PPOS();
  if(pp.x>el.x1&&pp.x<el.x2&&pp.z>el.z1&&pp.z<el.z2&&Math.abs(pp.y-(el.y-step))<2.6){
   pp.y=el.y+0.25;B.vy=0;B.onGround=true;
  }
  if(Math.abs(dy)<0.02){
   el.y=targetY;el.floor=el.target;el.moving=false;
   el.cabSign.material.map=signTexture([(el.floor+1)+"F"],"#141a33","#3ec6e0");
   el.cabSign.material.needsUpdate=true;
   se(880,0.16);
  }
 }
 const doorTarget=el.moving||el.wait>0?0:1;
 el.door+=(doorTarget-el.door)*Math.min(1,dt*5);
 el.cabDoorL.position.z=-0.55-el.door*0.85;
 el.cabDoorR.position.z=0.55+el.door*0.85;
 el.cab.position.y=el.y;
}

/* ---------- ミニマップ ---------- */
let minimapT=0,cpVisibleT=0;
function drawMinimap(){
 const cv=$b("minimap"),g=cv.getContext("2d");
 const W=cv.width,H=cv.height;
 g.clearRect(0,0,W,H);
 const sx=x=>(x-OX+46)/132*W, sz=z=>(z+72)/126*H;
 g.fillStyle="rgba(255,255,255,.55)";
 // U字校舎
 g.fillRect(sx(-38),sz(26),(76)/132*W,(14)/126*H);
 g.fillRect(sx(-38),sz(-34),(13)/132*W,(74)/126*H);
 g.fillRect(sx(25),sz(-34),(13)/132*W,(74)/126*H);
 g.fillStyle="rgba(62,198,224,.5)";
 g.fillRect(sx(48),sz(6),(30)/132*W,(28)/126*H);   // プール
 g.fillStyle="rgba(255,216,61,.45)";
 g.fillRect(sx(48),sz(-34),(30)/132*W,(32)/126*H); // 体育館
 const pp=PPOS();
 g.fillStyle="#5ee06e";
 g.beginPath();g.arc(sx(pp.x),sz(pp.z),7,0,6.29);g.fill();
 g.strokeStyle="#5ee06e";g.lineWidth=4;g.beginPath();
 g.moveTo(sx(pp.x),sz(pp.z));
 g.lineTo(sx(pp.x)+Math.sin(B.yaw)*17,sz(pp.z)+Math.cos(B.yaw)*17);g.stroke();
 if(cpVisibleT>0&&B.cpChar){
  const cp=B.cpChar.g.position;
  g.fillStyle="#ff3355";
  g.beginPath();g.arc(sx(cp.x),sz(cp.z),7,0,6.29);g.fill();
 }
 g.fillStyle="#fff";g.font="900 19px sans-serif";
 g.fillText((clamp(Math.round(pp.y/FH),0,4)+1)+"F",8,24);
}

/* ---------- バトル更新 ---------- */
function battleJump(){
 if(!B.active||B.phase!=="fight"||B.deadP||panelOpen)return;
  if(B.onGround||inPool(PPOS())){B.vy=inPool(PPOS())?9.5:10.5;B.onGround=false;seJump();}
}
function update(dt,t){
 if(!B.active)return;
 const pp=PPOS();
 updateDoors(dt);updateElevator(dt);updateProjectiles(dt);
 pickups.forEach(p=>{
  if(p.taken)return;
  p.mesh.rotation.y+=dt*2.2;
  p.mesh.position.y=p.y+Math.sin(t*3+p.phase)*0.12;
 });
 if(keyPickup&&!keyPickup.taken){
  keyPickup.mesh.rotation.y+=dt*2.6;
  keyPickup.mesh.position.y=keyPickup.y+Math.sin(t*3.4)*0.14;
 }
 B.fireCd-=dt;B.hitmarkT-=dt;B.dmgVinT-=dt;cpVisibleT-=dt;
 $b("hitmark").style.display=B.hitmarkT>0?"block":"none";
 $b("dmgVin").style.opacity=clamp(B.dmgVinT,0,0.85);
 $b("blindVin").style.opacity=clamp(B.blindP*0.75,0,0.92);
 if(B.reloading>0){
  B.reloading-=dt;
  if(B.reloading<=0){
   const w=B.weapons[B.reloadSlot||SLOT_ORDER[B.slotIdx]];
   if(w&&WSTAT[w.id].mag!==undefined)w.ammo=WSTAT[w.id].mag;
   se(760,0.1,"triangle");updateBattleHUD();
  }
 }
 // フェーズ
 if(B.phase==="countdown"){
  B.countdown-=dt;
  if(B.countdown>0.2)showBanner(Math.ceil(B.countdown-0.2)+"","準備してください。");
  if(B.countdown<=0){
   B.phase="fight";showBanner("デュエル開始！","5点先取です。",1300);se(1040,0.22);
  }
 }else if(B.phase==="fight"){
  B.timer-=dt;
  if(B.timer<=0){
   B.timer=0;
   let winner;
   if(B.hpP===B.hpC)winner=Math.random()<0.5?"P":"C";
   else winner=B.hpP>B.hpC?"P":"C";
   const tie=B.hpP===B.hpC;
   if(winner==="P"){B.scoreP++;showBanner("時間切れ",tie?"HPが同じため、ランダムであなたの勝ちです。":"HPが多いあなたの勝ちです。",2600);}
   else{B.scoreC++;showBanner("時間切れ",tie?"HPが同じため、ランダムで相手の勝ちです。":"HPが多い相手の勝ちです。",2600);}
   endRound();
  }
 }else if(B.phase==="roundEnd"){
  B.roundEndT-=dt;
  if(B.roundEndT<=0){
   hideBanner();
   if(B.scoreP>=5||B.scoreC>=5)finishMatch();
   else{
    resetRound();B.phase="countdown";B.countdown=3.2;
    showBanner("次のラウンド","スコア "+B.scoreP+" - "+B.scoreC);
   }
  }
 }
 // 状態異常
 B.blindP=Math.max(0,B.blindP-dt);B.slowP=Math.max(0,B.slowP-dt);
 B.blindC=Math.max(0,B.blindC-dt);B.slowC=Math.max(0,B.slowC-dt);
 if(B.burnP>0){B.burnP-=dt;B.burnTickP+=dt;
  if(B.burnTickP>0.5){B.burnTickP=0;damagePlayer(2,{}) ;}}
 if(B.burnC>0){B.burnC-=dt;B.burnTickC+=dt;
  if(B.burnTickC>0.5){B.burnTickC=0;damageCP(2,{});}}
 // 保健室パッド（1ずつ回復）
 if(healthPad&&B.phase==="fight"&&!B.deadP&&B.hpP<150&&
    Math.hypot(pp.x-healthPad.x,pp.z-healthPad.z)<healthPad.r&&Math.abs(pp.y-healthPad.y)<2){
  B.healAcc=(B.healAcc||0)+dt;
  if(B.healAcc>=0.15){B.healAcc=0;B.hpP=Math.min(150,B.hpP+1);updateBattleHUD();}
 }
 // プレイヤー移動
 const canMove=B.phase==="fight"&&!B.deadP&&!panelOpen;
 let mx=0,mz=0;
 if(canMove){
  if(keys.KeyW||keys.ArrowUp)mz-=1;
  if(keys.KeyS||keys.ArrowDown)mz+=1;
  if(keys.KeyA||keys.ArrowLeft)mx-=1;
  if(keys.KeyD||keys.ArrowRight)mx+=1;
  if(joy.active){mx+=joy.x;mz+=joy.y;}
 }
 const moving=Math.hypot(mx,mz)>0.12;
 crouching=!!keys.KeyC&&B.onGround&&canMove;
 if(!keys.KeyC)B.slideUsed=false;
 if(crouching&&moving&&B.sliding<=0&&!B.slideUsed){B.sliding=0.55;B.slideUsed=true;}
 if(B.sliding>0)B.sliding-=dt;
 const swimming=inPool(pp);
 let speed=B.sliding>0?14:crouching?4.2:9.5; // 常にダッシュ速度
 if(swimming)speed=12.5;                      // 泳ぎは通常より速い
 if(B.slowP>0)speed*=0.55;
 if(B.ads)speed*=0.55;
 if(moving){
  const len=Math.hypot(mx,mz);mx/=len;mz/=len;
  const sin=Math.sin(B.yaw),cos=Math.cos(B.yaw);
  const wx=-mx*cos-mz*sin,wz=mx*sin-mz*cos;   // カメラ基準（画面通り）
  moveActor(pp,wx*speed*dt,wz*speed*dt,crouching?1.9:2.7);
  B.walkPhase+=dt*(B.sliding>0?4:11);
  if(emoteAnim)emoteAnim=null;
 }
 player.g.rotation.y=B.yaw;
 // 重力・地面
 const ground=supportHeight(pp.x,pp.y,pp.z);
 if(swimming&&B.vy<=0&&ground<=-2){ // プールの階段の上では沈まない
  pp.y+=(-1.85-pp.y)*Math.min(1,dt*4);B.vy=0;B.onGround=true;
 }else if(pp.y>ground+0.03||!B.onGround){
  B.vy-=26*dt;pp.y+=B.vy*dt;
  if(pp.y<=ground){pp.y=ground;B.vy=0;B.onGround=true;}
 }else{pp.y=ground;B.onGround=true;}
 // エレベーター内では落下しない
 const el=B.elevator;
 if(el&&pp.x>el.x1&&pp.x<el.x2&&pp.z>el.z1&&pp.z<el.z2&&Math.abs(pp.y-el.y)<2.8){
  pp.y=Math.max(pp.y,el.y+0.25);
  if(!el.moving&&Math.abs(pp.y-(el.y+0.25))<0.4){pp.y=el.y+0.25;B.onGround=true;B.vy=0;}
 }
 // 射撃（自動武器）
 if(B.firing&&canMove){
  const st=curStat();
  if(st&&(st.auto||st.kind==="beam"))playerShoot();
 }
 // CP
 if(B.phase==="fight"||B.phase==="countdown"){
  if(B.phase==="fight")updateCP(dt);
 }
 // インタラクト表示（毎フレーム全机を調べない）
 B.interactT=(B.interactT||0)-dt;
 if(B.interactT<=0){B.interactT=0.12;B.interactCache=B.phase==="fight"&&!B.deadP?nearestInteract():null;}
 const it=B.interactCache;
 const prompt=$b("battlePrompt");
 if(it&&!panelOpen){
  prompt.textContent=(isTouch?"✋ ":"Eキー：")+it.label;
  prompt.style.display="block";
 }else prompt.style.display="none";
 if(isTouch)$("btnUse").style.display=it&&!panelOpen?"flex":"none";
 // エモート（三人称）
 const emoting=!!emoteAnim;
 if(emoting){
  emoteTime+=dt;const et=emoteTime;
  if(player.rig){player.rig.state="idle";applyAvatarPose(player.rig,performance.now());}
  if(!String(emoteAnim).startsWith("rx:")){
   player.armL.rotation.x=0;player.armR.rotation.x=0;
   player.legL.rotation.x=0;player.legR.rotation.x=0;
  }
  if(emoteAnim==="brush"){
   player.armR.rotation.z=-2.4+Math.sin(et*10)*0.45;player.armR.rotation.x=-0.6;
  }else if(emoteAnim==="ltake"){
   player.armR.rotation.z=-2.9;player.armL.rotation.z=1.45;
   player.g.rotation.y=B.yaw+et*2.2;
  }else if(emoteAnim==="inmu"){
   player.armL.rotation.z=2.9;player.armR.rotation.z=-2.9;
  }
  if(et>2.2){emoteAnim=null;player.armL.rotation.z=0.08;player.armR.rotation.z=-0.08;}
 }
 // カメラ
 recoil=Math.max(0,recoil-dt*7);
 B.shake=Math.max(0,B.shake-dt*1.6);
 const shakeX=rand(-1,1)*B.shake*0.14,shakeY=rand(-1,1)*B.shake*0.14;
 const targetFov=B.ads?47:62;
 camera.fov+=(targetFov-camera.fov)*Math.min(1,dt*12);
 camera.updateProjectionMatrix();
 if(B.phase==="result"){
  if(player.rig&&!emoting){player.rig.state="idle";applyAvatarPose(player.rig,performance.now());}
  player.g.visible=true;
  if(viewModel)viewModel.visible=false;
  const a=t*0.55;
  camera.position.set(pp.x+Math.sin(a)*8.5,pp.y+3.6,pp.z+Math.cos(a)*8.5);
  camera.lookAt(pp.x,pp.y+2.1,pp.z);
 }else if(B.spectate&&B.cpChar){
  player.g.visible=false;
  if(viewModel)viewModel.visible=false;
  const cp=B.cpChar.g.position;
  const back=new THREE.Vector3(Math.sin(B.cpChar.g.rotation.y),0,Math.cos(B.cpChar.g.rotation.y));
  camera.position.set(cp.x-back.x*7.5,cp.y+4.6,cp.z-back.z*7.5);
  camera.lookAt(cp.x+back.x*6,cp.y+2.2,cp.z+back.z*6);
 }else if(emoting){
  player.g.visible=true;
  if(viewModel)viewModel.visible=false;
  const back=new THREE.Vector3(Math.sin(B.yaw),0,Math.cos(B.yaw));
  camera.position.set(pp.x-back.x*8,pp.y+4.4,pp.z-back.z*8);
  camera.lookAt(pp.x,pp.y+2.2,pp.z);
 }else{
  player.g.visible=false; // 基本一人称
  if(viewModel){
   viewModel.visible=true;
   const bob=moving&&B.onGround?Math.sin(B.walkPhase)*0.035:0;
   viewModel.position.set(B.ads?0:0.42,(B.ads?-0.3:-0.4)+bob,-0.85+recoil*0.09);
   viewModel.rotation.x=recoil*0.16;
  }
  const eyeY=pp.y+(crouching?2.25:3.05)+(swimming?0.25:0);
  camera.position.set(pp.x+shakeX,eyeY+shakeY,pp.z);
  const dir=new THREE.Vector3(
   Math.sin(B.yaw)*Math.cos(B.pitch),-Math.sin(B.pitch),Math.cos(B.yaw)*Math.cos(B.pitch));
  camera.lookAt(camera.position.clone().add(dir));
 }
 player.g.scale.y=crouching?0.72:1;
 minimapT-=dt;
 if(minimapT<=0){minimapT=0.12;drawMinimap();}
 updateBattleHUD();
}

/* ---------- 入力 ---------- */
addEventListener("keydown",e=>{
 if(!B.active||e.target.tagName==="INPUT")return;
 if((e.code==="Enter"||e.code==="Space")&&e.target.tagName==="BUTTON")e.preventDefault(); // フォーカス中のボタン誤発動防止
 if(e.code.startsWith("Digit")){
  const n=+e.code.slice(5);
  if(n>=1&&n<=4)switchSlot(n-1);
 }
});
renderer.domElement.addEventListener("mousedown",e=>{
 if(!B.active||B.phase!=="fight"||panelOpen)return;
 if(e.button===0){
  B.firing=true;playerShoot();
  if(!isTouch&&document.pointerLockElement!==renderer.domElement)
   renderer.domElement.requestPointerLock&&renderer.domElement.requestPointerLock();
 }
 if(e.button===2)B.ads=true;
});
addEventListener("mouseup",e=>{
 if(e.button===0)B.firing=false;
 if(e.button===2)B.ads=false;
});
addEventListener("contextmenu",e=>{if(B.active)e.preventDefault();});
addEventListener("mousemove",e=>{
 if(!B.active||document.pointerLockElement!==renderer.domElement)return;
 B.yaw-=e.movementX*0.0026;
 B.pitch=clamp(B.pitch+e.movementY*0.0026,-1.25,1.25);
});
$b("btnFire").addEventListener("pointerdown",e=>{
 e.preventDefault();
 try{$b("btnFire").setPointerCapture(e.pointerId);}catch(err){}
 B.firing=true;playerShoot();
});
$b("btnFire").addEventListener("pointerup",()=>B.firing=false);
$b("btnFire").addEventListener("pointercancel",()=>B.firing=false);
$b("btnFire").addEventListener("lostpointercapture",()=>B.firing=false);
$b("btnQuit").addEventListener("click",()=>{seClick();exitToLobby();});
$b("btnSwap").addEventListener("pointerdown",e=>{
 e.preventDefault();switchSlot(B.slotIdx+1);
});

/* ---------- テスト用フック（?test=1 の時だけ） ---------- */
if(new URLSearchParams(location.search).get("test")==="1"){
 window.__fpsTest={
  B,state:()=>({active:B.active,phase:B.phase,scoreP:B.scoreP,scoreC:B.scoreC,
   hpP:B.hpP,hpC:B.hpC,timer:B.timer,roofUnlocked:B.roofUnlocked,hasKey:B.hasKey,
   carried:B.carried?B.carried.kind:null,slot:SLOT_ORDER[B.slotIdx],
   weapon:B.weapons[SLOT_ORDER[B.slotIdx]]?.id,
   cpType:B.cp?.type,cpName:B.cp?.name,
   player:{x:PPOS().x-OX,y:PPOS().y,z:PPOS().z},
   cp:B.cpChar?{x:B.cpChar.g.position.x-OX,y:B.cpChar.g.position.y,z:B.cpChar.g.position.z}:null,
   stats:JSON.parse(JSON.stringify(S.stats)),level:S.level}),
  openLoadout,startMatch,exitToLobby,interact,shoot:playerShoot,
  teleport:(x,y,z)=>{PPOS().set(x+OX,y,z);B.vy=0;},
  teleportCP:(x,y,z)=>{B.cpChar.g.position.set(x+OX,y,z);B.cp.path=[];B.cp.repath=0;},
  setYaw:(y,p)=>{B.yaw=y;B.pitch=p||0;},
  damageCP:(n)=>damageCP(n,{}),damagePlayer:(n)=>damagePlayer(n,{}),
  setTimer:s=>{B.timer=s;},setScore:(p,c)=>{B.scoreP=p;B.scoreC=c;},
  giveKey:()=>{B.hasKey=true;},
  setLoadout:(slot,id)=>{B.loadout[slot]=id;},
  switchSlot,
  elevator:()=>({floor:B.elevator.floor,y:B.elevator.y,moving:B.elevator.moving}),
  debugSolids:(x,y,z)=>solidsNear(x+OX,z).filter(s=>x+OX>s.minX-1&&x+OX<s.maxX+1&&z>s.minZ-1&&z<s.maxZ+1&&s.maxY>y-1&&s.minY<y+3)
   .map(s=>({x1:+(s.minX-OX).toFixed(2),x2:+(s.maxX-OX).toFixed(2),y1:+s.minY.toFixed(2),y2:+s.maxY.toFixed(2),z1:+s.minZ.toFixed(2),z2:+s.maxZ.toFixed(2),tag:s.tag})),
  meshCount:()=>{let n=0;scene.traverse(()=>n++);return n;}
 };
}

return{
 get active(){return B.active;},
 openLoadout,setLoadout,cancelLoadout,startMatch,rematch,exitToLobby,
 interact,jump:battleJump,update,
 wheel(dy){if(B.active)switchSlot(B.slotIdx+(dy>0?1:-1));},
 onDrag(dx,dy){
  B.yaw-=dx*0.005;
  B.pitch=clamp(B.pitch+dy*0.004,-1.25,1.25);
 },
 state:B
};
})();
