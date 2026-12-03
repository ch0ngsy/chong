
(()=>{
const q=new URLSearchParams(location.search),FR=q.has('t')?parseFloat(q.get('t')):null;
const bg=document.getElementById('bg'),fg=document.getElementById('fg'),b=bg.getContext('2d'),f=fg.getContext('2d');
let W,H,dpr;function rs(){const r=bg.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;for(const c of [bg,fg]){c.width=W*dpr;c.height=H*dpr}b.setTransform(dpr,0,0,dpr,0,0);f.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',rs);rs();
const R=(()=>{let s=7;return()=>(s=(s*16807)%2147483647)/2147483647})();
const CH='0123456789[](){}<>/\\|+-=:;.,#%&*ｱｲｳｴｵｶｷｸｹｺ';
const PARA=['THE CHIP IS A DOOR, NOT A DECORATION. THAT DOOR OPENS ON YOUR SKIN. BUT WHEN YOU ARE INSIDE, YOU CAN NOT UNSEE IT.','MINDS OF THE FEW WE INK, WE PIERCE, WE FIRE WITH LIGHT. BUT UNTIL WE DO, THESE PEOPLE ARE STILL','OF THESE PEOPLE ARE NOT READY TO BE UNPLUGGED. AND MANY OF THEM ARE SO INURED, SO HOPELESSLY'];
const CMDS=['> nfc.write --id 001 --owner chong','> implant.scan --zone hand.L','> chip.handshake ........ OK','> laser.calibrate 810nm','> piercing.queue --bcn','> sys.mount /skin/ink','> uplink 34619969686 :: READY','> auth chong_inkhunter ✔'];
// bloques de terminal: cada uno se refresca por tramos
const blocks=[];function mk(){blocks.length=0;const cols=Math.floor((W-80)/8.4);
 const defs=[[.07,.035,cols>40?40:cols,3,'p'],[.145,.07,24,2,'o'],[.23,.34,22,14,'g'],[.50,.05,24,5,'c']];
 for(const [yy,hh,cc,rr,k] of defs){const x=k==='g'&&yy>.5?W*.5:40;blocks.push({x:k==='g'&&yy>.5?W-40-cc*8.4:x,y:H*yy,cc,rr,k,g:[],t:R()*3,ph:R()*6.28});for(let r=0;r<rr;r++)blocks[blocks.length-1].g.push(Array.from({length:cc},()=>CH[(R()*CH.length)|0]))}}
mk();addEventListener('resize',mk);
function drawBG(t){b.clearRect(0,0,W,H);
 // base fondo con viñeta y humo
 const g=b.createRadialGradient(W*.5,H*.42,10,W*.5,H*.42,H*.7);g.addColorStop(0,'#1a150b');g.addColorStop(.6,'#0b0a07');g.addColorStop(1,'#030302');b.fillStyle=g;b.fillRect(0,0,W,H);
 for(let i=0;i<4;i++){const x=W*(.2+.25*i)+Math.sin(t*.15+i)*30,y=H*(.25+.12*((i*7)%4))+Math.cos(t*.12+i*2)*20,r=W*.35;const s=b.createRadialGradient(x,y,0,x,y,r);s.addColorStop(0,'rgba(120,105,70,.10)');s.addColorStop(1,'rgba(0,0,0,0)');b.fillStyle=s;b.fillRect(0,0,W,H)}
 // franjas peligro (rojo) lateral derecha abajo
 b.save();b.beginPath();b.rect(W*.62,H*.36,W*.38,H*.34);b.clip();b.globalAlpha=.55;for(let i=-20;i<40;i++){b.fillStyle=i%2?'#7a1311':'#0a0707';b.beginPath();const x=W*.55+i*16+((t*6)%32);b.moveTo(x,H*.7);b.lineTo(x+16,H*.7);b.lineTo(x+16+H*.34,H*.36);b.lineTo(x+H*.34,H*.36);b.fill()}b.restore();
 const fade=b.createLinearGradient(0,H*.36,0,H*.7);fade.addColorStop(0,'#070605');fade.addColorStop(.25,'rgba(7,6,5,0)');fade.addColorStop(.75,'rgba(7,6,5,0)');fade.addColorStop(1,'#070605');b.fillStyle=fade;b.fillRect(W*.6,H*.36,W*.4,H*.34);
 // anillo dorado fino detrás de la cabeza
 const cx=W*.5,cy=H*.4,Rr=W*.47;b.lineWidth=1;b.strokeStyle='rgba(224,166,52,.5)';b.beginPath();b.arc(cx,cy,Rr,0,7);b.stroke();b.strokeStyle='rgba(224,166,52,.22)';b.beginPath();b.arc(cx,cy,Rr*1.08,0,7);b.stroke();
 for(let i=0;i<90;i++){const a=i/90*6.2832+t*.03,l=i%5?4:10;b.strokeStyle='rgba(224,166,52,.55)';b.beginPath();b.moveTo(cx+Math.cos(a)*Rr,cy+Math.sin(a)*Rr);b.lineTo(cx+Math.cos(a)*(Rr-l),cy+Math.sin(a)*(Rr-l));b.stroke()}
 // diagonales olivas
 b.strokeStyle='rgba(190,175,60,.55)';b.beginPath();b.moveTo(W*.1,H*.5);b.lineTo(W*.38,H*.3);b.moveTo(W*.55,H*.62);b.lineTo(W*.88,H*.45);b.stroke();b.fillStyle='rgba(190,175,60,.8)';b.font='12px JBM';b.fillText('×',W*.17,H*.33);
 // rótulo contorno
 {const px=Math.round(W*.2);b.font='700 '+px+'px CP,sans-serif';const mw=b.measureText('INKHUNTER').width,tw=W*.8,fs2=Math.round(px*Math.min(1,tw/mw));b.font='700 '+fs2+'px CP,sans-serif';b.strokeStyle='rgba(235,225,200,.28)';b.lineWidth=1;b.strokeText('INKHUNTER',W*.1,H*.205);}
 // bloques
 b.textBaseline='top';
 for(const k of blocks){const fs=k.k==='p'?7.3:10.5;b.font=fs+'px JBM,monospace';const step=Math.floor(t*(k.k==='p'?.8:5)+k.ph);
  for(let r=0;r<k.g.length;r++){let line;if(k.k==='p'){const s=PARA[r%3];const n=Math.min(s.length,Math.floor(((t*22+k.ph*10)%(s.length+40))));line=s.slice(0,n)+(((t*3)|0)%2?'▌':'')}else if(k.k==='c'){const s=CMDS[(r+Math.floor(t/2.2))%CMDS.length];const n=Math.min(s.length,Math.floor((t%2.2)*16)+ (r<4?99:0));line=r<4||true?s.slice(0,r===4?n:99):s}else{const row=k.g[r];if(((step*7+r*3)%5)===0)for(let i=0;i<3;i++)row[(R()*row.length)|0]=CH[(R()*CH.length)|0];if(r%4===0&&((step+r)%9)<2)for(let i=0;i<row.length;i++)if(R()<.5)row[i]=CH[(R()*CH.length)|0];line=row.join('')}
   const y=k.y+r*(k.k==='p'?10:13);const glow=k.k==='g'?(.55+.35*Math.sin(t*2+r)):.7;b.shadowColor='rgba(255,236,190,.8)';b.shadowBlur=k.k==='g'?7:3;b.fillStyle=k.k==='c'?'rgba(232,169,46,'+glow+')':k.k==='p'?'rgba(200,190,160,.55)':'rgba(240,232,210,'+glow*.75+')';b.fillText(line,k.x,y)}}
 b.shadowBlur=0;
 // cajón dorado
 b.strokeStyle='rgba(232,169,46,.8)';b.strokeRect(W*.66,H*.78-70,W*.2,34);b.fillStyle='rgba(232,169,46,.8)';b.font='7px JBM';b.fillText('INSPIRED BY',W*.66+4,H*.78-66);b.fillText('FEAR OF BEING',W*.66+4,H*.78-56);b.fillText('ORDINARY',W*.66+4,H*.78-46);
}
// cinta con texto alrededor del cuello (delante brillante, detrás tenue)
const RIB='CHONG · ID-001 · PIERCING · LÁSER · CHIPS · IMPLANTES · TAP NFC · ';
function ribbon(t){f.clearRect(0,0,W,H);const cx=W*.5,cy=H*.595,rx=W*.40,ry=W*.095,fs=Math.max(9,W*.034),n=RIB.length;f.font='700 '+fs+'px CP,JBM,monospace';f.textAlign='center';f.textBaseline='middle';
 for(const front of [false,true]){for(let i=0;i<n;i++){const a=-(i/n)*6.2832+t*.45,s=Math.sin(a);if((s>0)!==front)continue;const x=cx+Math.cos(a)*rx,y=cy+s*ry;f.save();f.translate(x,y);f.rotate(Math.atan2(-Math.cos(a)*ry,Math.sin(a)*rx)+(front?0:Math.PI));f.scale(Math.max(.18,Math.abs(Math.cos(a))),1);
  f.fillStyle=front?'#fff7e0':'rgba(210,170,90,.5)';f.shadowColor='rgba(255,200,90,.9)';f.shadowBlur=front?9:0;f.fillText(RIB[i%RIB.length],0,0);f.restore()}}
 // bordes de la cinta
 for(const dy of [-fs*.8,fs*.8]){f.strokeStyle='rgba(255,230,170,.35)';f.beginPath();f.ellipse(cx,cy+dy,rx,ry,0,0,6.2832);f.stroke()}
 // glitch tiras
 if(((t*10)|0)%23===0){const y=H*(.2+R()*.5),h=6+R()*18;const im=b.getImageData?0:0}}
const clk=document.getElementById('clk'),h1=document.getElementById('h1');let t0=performance.now(),lastG=0;
function tick(now){const t=FR!==null?FR:(now-t0)/1000;drawBG(t);ribbon(t);
 if(window.H3D){window.H3D.seq=FR!==null?FR:Math.min(t*(window.__fast?1:1),99)}
 clk.textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+(t%60).toFixed(1).padStart(4,'0');
 if(t-lastG>5.5&&FR===null||(FR!==null&&!lastG)){lastG=t||.01;h1.classList.remove('g');void h1.offsetWidth;h1.classList.add('g')}
 if(FR===null)requestAnimationFrame(tick)}
document.fonts.ready.then(()=>{if(FR!==null){const w=setInterval(()=>{if(window.__h3dFrame){clearInterval(w);tick(0);window.__tarjetaListo=true}},60)}else requestAnimationFrame(tick)});
document.getElementById('card').addEventListener('click',e=>{if(!e.target.closest('a'))t0=performance.now()});
})();
