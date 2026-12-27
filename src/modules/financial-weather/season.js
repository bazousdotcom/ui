// The landscape follows the calendar month; the weather follows the balance.
export function makeSeason(sound,air){
  const {sin,cos,PI,min,max,exp,floor}=Math,TAU=PI*2;
  // Neige, herbe, floraison, or de l’été, roux de l’automne.
  const year=[null,[1,0,0,0,0],[.9,0,0,0,0],[.52,.5,.12,0,0],[.3,.88,.45,0,0],[.12,1,1,0,0],[.03,1,.92,.1,0],
    [0,1,.55,.35,0],[0,1,.3,.6,0],[0,.92,.12,.45,.4],[.1,.85,0,.15,.92],[.5,.45,0,0,.7],[.92,.05,0,0,.1]];
  const of=m=>m<3||m===12?0:m<6?1:m<9?2:3;
  let month=1,now=year[1].slice(),kind=0,timer=0,seen=null,rainbow=0,arc=0,clock=0;
  const motes=Array.from({length:150},(_,i)=>{const r=k=>{const x=sin(i*127.1+k*311.7)*43758.5453;return x-floor(x)};return [r(1),r(2),r(3),r(4),r(5)]});
  // A month that goes through an overdraft and recovers shows the storm first, then the rainbow.
  function go(row,motion){
    const m=+row.key.slice(5,7),passes=row.kind===0&&row.end>=0,id=[row.key,row.kind,row.end,row.low,motion].join();
    month=m;
    if(id===seen)return;
    seen=id;clearTimeout(timer);rainbow=0;kind=row.kind;
    const clear=()=>{kind=1;air().forecast({...row,kind});sound.scene(of(m),1,m);rainbow=1};
    if(passes&&!motion){clear();return}
    air().forecast(row);sound.scene(of(m),kind,m);
    if(passes)timer=setTimeout(clear,4300);
  }
  function step(dt){
    clock+=dt;const goal=year[month],k=dt?1-exp(-dt*1.35):1;
    for(let i=0;i<now.length;i++)now[i]+=(goal[i]-now[i])*k;
    arc+=(rainbow-arc)*(dt?1-exp(-dt*.7):1);
    return goal.some((v,i)=>Math.abs(v-now[i])>.002);
  }
  const seasonal=(from,to,x)=>max(0,min(1,(x-from)/(to-from)));
  function motesOn(c,w,h,wind){
    const [snow,,bloom,,rust]=now,k=min(w/1340,1.25)*(w<610?1.2:1);
    const flakes=seasonal(.72,.95,snow),petals=seasonal(.35,.9,bloom),leaves=seasonal(.25,.8,rust);
    c.save();
    const fall=(list,amount,speed,draw)=>{
      if(amount<.03)return;
      list.forEach(([a,b,s,z,p],i)=>{
        if(i/list.length>amount)return;
        const size=(.5+z*z*1.6)*k,t=clock*speed*(.55+z*.9);
        const y=((b+t)%1)*1.15-.07,x=(((a+t*.35*wind+.018*sin(clock*(.6+s)+p*TAU))%1)+1)%1*1.1-.05;
        // Le texte à gauche reste dégagé.
        const clear=x<.42?seasonal(.12,.42,x)*.55+.06:1;
        c.save();c.translate(x*w,y*h);draw(size,p,s,clear*amount,i);c.restore();
      });
    };
    fall(motes,flakes,.075,(q,p,s,o)=>{const r=2.1*q,g=c.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,`rgba(245,249,255,${.85*o})`);g.addColorStop(1,'rgba(230,240,255,0)');c.fillStyle=g;c.fillRect(-r,-r,2*r,2*r)});
    fall(motes.slice(0,46),petals,.045,(q,p,s,o,i)=>{
      c.rotate(clock*(.7+s)+p*TAU);c.scale(1,.45+.5*Math.abs(sin(clock*(1.1+s)+p*9)));
      c.globalAlpha=.85*o;c.fillStyle=['#ffd9e6','#fff6ee','#ffb7cd','#ffe6a8'][i%4];
      c.beginPath();c.moveTo(0,-4.6*q);c.bezierCurveTo(4.4*q,-3*q,3.4*q,3.4*q,0,4.6*q);c.bezierCurveTo(-3.4*q,3.4*q,-4.4*q,-3*q,0,-4.6*q);c.fill();
    });
    fall(motes.slice(46,100),leaves,.062,(q,p,s,o,i)=>{
      c.rotate(clock*(.9+s)*(i%2?1:-1)+p*TAU);c.scale(1,.3+.7*Math.abs(cos(clock*(1.4+s)+p*7)));
      c.globalAlpha=.92*o;c.fillStyle=['#d9702a','#b8431f','#e4a13a','#8f3a1d'][i%4];
      c.beginPath();c.moveTo(0,-6.4*q);c.quadraticCurveTo(5.4*q,-1.5*q,0,6*q);c.quadraticCurveTo(-5.4*q,-1.5*q,0,-6.4*q);c.fill();
      c.strokeStyle='#5a2412';c.lineWidth=.6*q;c.beginPath();c.moveTo(0,-5*q);c.lineTo(0,8*q);c.stroke();
    });
    // Papillons et graines dans la lumière, seulement quand il fait beau.
    const fair=seasonal(.5,.85,air().warmth)*seasonal(.25,.6,bloom);
    if(fair>.05)for(let i=0;i<7;i++){
      const [a,b,s,z,p]=motes[100+i],q=(1.0+z*1.1)*k,t=clock*(.10+.05*s)+p*TAU;
      const x=.44+.5*(.5+.5*sin(t*1.3+a*9))*(.6+.4*sin(t*.7)),y=.62+.24*sin(t*1.7+b*8)*(.5+.5*cos(t*.9)),flap=.25+.75*Math.abs(sin(clock*9+p*9));
      c.save();c.translate(x*w,y*h);c.rotate(.5*sin(t*2));c.globalAlpha=.9*fair;c.fillStyle=['#fff1c9','#ffb64f','#bcd8ff'][i%3];
      for(const side of [-1,1]){c.save();c.scale(side*flap,1);c.beginPath();c.ellipse(2.5*q,-1.4*q,2.6*q,2.1*q,-.5,0,TAU);c.ellipse(2*q,1.7*q,1.8*q,1.5*q,.5,0,TAU);c.fill();c.restore()}
      c.fillStyle='#2a1c12';c.fillRect(-.35*q,-2*q,.7*q,4*q);c.restore();
    }
    c.restore();
  }
  function bow(c,w,h){
    if(arc<.02)return;
    c.save();c.globalCompositeOperation='screen';
    const x=w*.70,y=h*.90,r=h*.74;
    ['255,60,50','255,140,40','255,225,80','70,220,110','60,160,255','130,90,255'].forEach((rgb,i)=>{
      const g=c.createLinearGradient(x-r,0,x+r,0);
      g.addColorStop(0,`rgba(${rgb},0)`);g.addColorStop(.22,`rgba(${rgb},${.17*arc})`);g.addColorStop(.6,`rgba(${rgb},${.13*arc})`);g.addColorStop(.95,`rgba(${rgb},0)`);
      c.strokeStyle=g;c.lineWidth=h*.0125;c.beginPath();c.arc(x,y,r-i*h*.0105,PI*1.04,PI*1.93);c.stroke();
    });
    c.restore();
  }
  return {go,step,stop(){clearTimeout(timer)},get now(){return [of(month),kind,month]},get values(){return now},get clock(){return clock},paint(c,w,h,wind){bow(c,w,h);motesOn(c,w,h,wind)}};
}
