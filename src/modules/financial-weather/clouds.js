// Brume et cumulus éclairés par le soleil couchant. Les textures sont calculées
// une seule fois, puis les couches dérivent indépendamment dans le repère du relief.
export function makeAtmosphere(surface,Season,Sound){
  const {sin,cos,PI,exp,min,max,floor,pow}=Math, TAU=PI*2;
  const clamp=x=>min(1,max(0,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const frac=x=>x-floor(x);
  const mix=(a,b,x)=>a+(b-a)*x;
  let seed=271829;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const noiseBank=Float32Array.from({length:65536},random);
  const rnd=i=>noiseBank[i&65535];
  function noise(x,y){
    const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j);
    const k=(i&255)+(j&255)*256;
    return mix(mix(rnd(k),rnd(k+1),u),mix(rnd(k+256),rnd(k+257),u),v);
  }
  function turbulence(x,y){
    let a=.53,value=0;
    for(let i=0;i<7;i++){
      value+=noise(x,y)*a;
      const old=x;x=1.82*x+.91*y+47.2;y=-.91*old+1.82*y+23.1;a*=.54;
    }
    return value;
  }
  function makeCloud(index){
    const W=344,H=152,field=new Float32Array(W*H),offset=33*index;
    for(let y=0;y<H;y++)for(let x=0;x<W;x++){
      const u=x/W,v=y/H,xx=(u-.5)*2,yy=(v-.54)*2;
      const n=turbulence(u*6.8+offset+noise(4*u+offset,v*3)*.9, v*3.6+offset*.25);
      const mask=exp(-(xx*xx*2.5+yy*yy*(v<.53?3.1:6.4)));
      const edge=smooth(8*min(u,1-u,v,1-v));
      field[y*W+x]=edge*smooth((n-.63+mask*.54)*3.65)*pow(mask,.48);
    }
    const sample=(x,y)=>x<0||y<0||x>=W||y>=H?0:field[y*W+x];
    const variants=[];
    for(let version=0;version<3;version++){
      const tile=document.createElement('canvas');tile.width=W;tile.height=H;
      const c=tile.getContext('2d'),buf=c.createImageData(W,H),pixels=buf.data;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){
        const k=y*W+x,d=field[k];if(!d)continue;
        // Épaisseur dans la direction de la lumière, relief local et diffusion au bord.
        const shadow=sample(x+4,y-4)*.33+sample(x+10,y-8)*.3+sample(x+19,y-14)*.24+sample(x+38,y-22)*.13;
        const edge=d-sample(x+2,y-2);
        const sun=clamp(.10+.77*exp(-shadow*3.15)+.96*edge+.44*(d-shadow)+.12*(.5-y/H));
        const rgb=version===2?[118+137*sun,130+123*sun,152+98*sun]:version?[51+211*sun,34+172*sun,29+133*sun]:[17+134*sun,25+139*sun,39+149*sun];
        for(let i=0;i<3;i++)pixels[4*k+i]=rgb[i];
        pixels[4*k+3]=255*clamp(1.6*d);
      }
      c.putImageData(buf,0,0);variants.push(tile);
    }
    return variants;
  }
  let c,w,h,tiles,screen,veil,storm,bright;
  const gusts=Array.from({length:510},()=>[random(),random(),random(),random()]);
  const ash=Array.from({length:165},()=>[random(),random(),random(),random(),random()]);
  // Opacité des nuages, pluie, lumière chaude, brume, vent, intensité du feu et orage.
  const presets=[[.96,1,.02,.52,1,.96,1],[.64,.19,.62,.35,.72,.69,0],
    [.82,0,.19,1,.41,.46,0],[.34,0,.75,.21,.46,.37,0],[.16,0,1,.085,.33,.55,0]];
  let fresh=0,electric=false,phase=7.16,struck=-1,flash=0;
  let values=null,target=presets[0],clock=0,drift=0,rainClock=0;
  function forecast(row){
    const wx=row;
    target=presets[wx.kind].slice();
    if(wx.kind===0){
      // Le premier éclair arrive une seconde après l’entrée dans l’orage.
      if(!electric)phase=7.3-clock;
      electric=true;
      const tension=clamp((-wx.low-.55*row.end)/max(1000,wx.out*1.6));
      target[1]=.39+.61*tension;target[4]=.65+.35*tension;target[5]=.59+.41*tension;
    }
    else electric=false;
    if(!values)values=target.slice();
  }
  function resize(width,height,dpr){
    w=width;h=height;
    if(!c){
      c=surface.getContext('2d',{alpha:true});
      tiles=[0,1,2].map(makeCloud);
    }
    const res=min(dpr,1450/w,980/h);
    surface.width=Math.round(w*res);surface.height=Math.round(h*res);
    c.setTransform(surface.width/w,0,0,surface.height/h,0,0);
    screen=c.createLinearGradient(0,0,w,0);
    screen.addColorStop(0,'#0000');screen.addColorStop(.42,'#0f172b88');screen.addColorStop(1,'#283954d4');
    veil=c.createLinearGradient(0,0,0,h);
    veil.addColorStop(0,'#10172775');veil.addColorStop(.27,'#60759075');
    veil.addColorStop(.56,'#34466224');veil.addColorStop(1,'#06091008');
    storm=c.createLinearGradient(0,0,0,h);storm.addColorStop(0,'#0c1220dc');
    storm.addColorStop(.17,'#24344db2');storm.addColorStop(.36,'#17223340');storm.addColorStop(.8,'#0000');
    bright=c.createLinearGradient(w*.45,h*.5,w*.81,h*.02);bright.addColorStop(0,'#ff871000');bright.addColorStop(.67,'#feaa422e');bright.addColorStop(1,'#ffc6818a');
  }
  function halo(x,y,rx,ry,color,opacity){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,`rgba(${color},${opacity})`);g.addColorStop(.4,`rgba(${color},${opacity*.48})`);g.addColorStop(1,`rgba(${color},0)`);
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function cloud(i,x,y,width,height,opacity,warmth){
    if(x+width*.5<0||x-width*.5>w||opacity<.002)return;
    const tile=tiles[(i+60)%3];
    // Nuages blancs au-dessus des prairies, dorés le reste de l’année.
    const pale=opacity*fresh,rest=opacity-pale,a=rest*warmth;
    const b=rest*(1-warmth);
    if(pale>.01){c.globalAlpha=min(1,pale*.8);c.drawImage(tile[2],x-width*.5,y-height*.5,width,height)}
    if(b>.01){c.globalAlpha=min(1,b);c.drawImage(tile[0],x-width*.5,y-height*.5,width,height)}
    if(a>.01){c.globalAlpha=min(1,a);c.drawImage(tile[1],x-width*.5,y-height*.5,width,height)}
    c.globalAlpha=1;
  }
  // Grand banc en hauteur, couche le long de la crête et rubans de brouillard dans le vallon.
  function banks(position,depth,coverage,haze,warmth){
    const high=depth===0,mid=depth===1;
    const speed=high?.018:mid?.030:.048;
    for(let i=0;i<(high?6:5);i++){
      const j=i+depth*9;
      const u=1.3-frac(drift*speed/1.75+i/(high?6:5)+depth*.31)*1.75;
      const v=high?.075+.066*sin(u*7.2+j*1.14):mid?.466-.29*u+.036*sin(10*u+i*2.9):.86-.42*u+.038*cos(u*9+i);
      const [x,y]=position(u,v+.013*sin(.39*clock+2.1*i));
      const width=w*(high?.65:mid?.52:.67)*(1+.12*sin(j*1.53+clock*.22));
      const height=h*(high?.345:mid?.197:.239)*(1+.14*cos(j*1.74+clock*.35));
      const power=(high?coverage*.99:mid?(.24+.71*coverage):haze*.79)*smooth((u+.21)/.7)*smooth((1.31-u)/.32);
      cloud(j,x,y,width,height,power,clamp(warmth+(high?-.19:mid?.10:0)+.15*sin(j)));
      if(high||mid)cloud(j+7,x+.082*w,y-.015*h,width*.72,height*.74,power*.77,clamp(warmth-.04));
    }
  }
  function sunshine(position,power){
    const [x,y]=position(.771,.124);
    c.save();c.globalCompositeOperation='screen';
    c.globalAlpha=power*.9;c.fillStyle=bright;c.fillRect(0,0,w,h);c.globalAlpha=1;
    halo(x,y,w*.22,h*.29,'255,175,78',power*.53);
    halo(x,y,w*.07,h*.09,'255,220,132',power*.69);
    halo(x,y,w*.015,h*.025,'255,244,215',power*.98);
    c.translate(x,y);
    for(let j=0;j<10;j++){
      c.save();c.rotate(.16+.112*j+.043*sin(clock*.25+j));
      const len=h*(.36+.3*rnd(j+1064)),width=len*(.028+.16*rnd(745+j));
      const ray=c.createLinearGradient(0,0,0,len);
      ray.addColorStop(0,'#fffad0');ray.addColorStop(.35,'#ffd89170');ray.addColorStop(1,'#ff9b2300');
      c.globalAlpha=power*(.038+.044*sin(.44*clock+j)**2);
      c.fillStyle=ray;c.beginPath();c.moveTo(0,0);c.lineTo(-width,len);c.lineTo(width,len);c.closePath();c.fill();c.restore();
    }
    c.restore();
  }
  function lightning(position,power){
    // Une seule lueur locale toutes les huit secondes et demie, sans stroboscope plein écran.
    const beat=clock+phase,elapsed=beat%8.5,cycle=floor(beat/8.5);
    const light=smooth(elapsed/.21)*exp(-max(0,elapsed-.21)*3.5)*power;
    flash=light;
    if(light<.008)return;
    if(struck!==cycle){struck=cycle;Sound.thunder([.456,.68,.386,.512][cycle%4])}
    const u=[.456,.68,.386,.512][cycle%4],v=u>.55?.19:.238;
    const [x0,y0]=position(u+.076,.018),[x1,y1]=position(u,v);
    c.save();c.globalCompositeOperation='screen';
    halo(x0,y0+h*.085,w*.19,h*.19,'162,195,255',light*.53);
    halo(x1,y1,w*.07,h*.075,'164,190,255',light*.35);
    const path=new Path2D(),branches=new Path2D();path.moveTo(x0,y0);
    for(let j=1;j<=37;j++){
      const f=j/37;
      const x=mix(x0,x1,f)+w*(.014*sin(f*13+cycle)+.008*(rnd(784+cycle*19+j)-.5))*sin(PI*f);
      const y=mix(y0,y1,f);path.lineTo(x,y);
      if(j===9||j===21||j===28){
        branches.moveTo(x,y);
        for(let k=1;k<=9;k++)branches.lineTo(x+w*(.004*k+(rnd(8*j+cycle+k)-.5)*.016)*(j%2?1:-1),y+h*k*.006);
      }
    }
    c.lineJoin='round';
    for(const [width,alpha] of [[18,.055],[8,.16],[3,.44],[1.2,1]]){
      c.strokeStyle='#b9d6ff';c.globalAlpha=light*alpha;c.lineWidth=width*min(1.35,w/1100+.25);c.stroke(path);
    }
    c.globalAlpha=light*.44;c.lineWidth=.8;c.stroke(branches);c.restore();
  }
  function rain(amount){
    if(amount<.02)return;
    const count=floor(min(gusts.length,w*h/2180+66));
    c.save();c.lineCap='round';
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let i=j;i<count;i+=3){
        const [a,b,s,z]=gusts[i],t=rainClock*(.57+z*.32+j*.32);
        const y=frac(b+t)*1.19-.08,x=frac(a-.205*t)*1.19-.05;
        if(x<.27+.28*z||y<.055+s*.065||y>.85+.11*z)continue;
        const len=(.007+j*.009+s*.011)*h;
        c.moveTo(x*w,y*h);c.lineTo(x*w-len*(.32+.08*z+.04*sin(clock*1.3)),y*h+len);
      }
      c.lineWidth=.48+j*.3;c.strokeStyle=`rgba(205,224,255,${amount*(.18+.065*j)})`;c.stroke();
    }
    c.restore();
  }
  function frame(dt,animated,position){
    if(!surface||!values)return;
    if(animated){
      clock+=dt;drift+=dt*values[4];rainClock+=dt*(.8+values[4]*.27);
      for(let i=0;i<values.length;i++)values[i]=mix(values[i],target[i],1-exp(-dt*3.6));
    }else values=target.slice();
    const [coverage,wet,warm,haze,,,power]=values;flash=0;
    const bright1=clamp((warm-.45)/.35),leaf=Season.values[1]*(1-Season.values[4]);fresh=.85*bright1*leaf;
    c.clearRect(0,0,w,h);c.save();
    c.globalAlpha=pow(1-warm,1.3)*.68;c.fillStyle=screen;c.fillRect(0,0,w,h);
    c.globalAlpha=power*.89;c.fillStyle=storm;c.fillRect(0,0,w,h);
    c.globalAlpha=haze*.74;c.fillStyle=veil;c.fillRect(0,0,w,h);c.globalAlpha=1;
    if(warm>.2)sunshine(position,pow((warm-.2)/.8,1.52)*(1-.35*fresh));
    banks(position,0,coverage*(1-.30*fresh),haze,warm);
    if(animated&&power>.06)lightning(position,power);
    banks(position,1,coverage,haze,warm);
    banks(position,2,coverage,haze,warm);
    rain(wet);
    Season.paint(c,w,h,values[4]);
    c.restore();
  }
  // Flammes et braises ancrées aux coordonnées projetées de la trajectoire.
  function fire(ctx,land,point,k){
    const heat=values[5],t=clock;
    const size=k*(w<610?.8:1);
    const wind=values[4];
    ctx.save();
    for(let i=0;i<70;i++){
      const [a,b,z,p]=ash[i];
      const u=frac(a+t*(.046+.015*b));
      const path=land[floor(u*(land.length-1))];
      const f=frac(b+t*(.9+z));
      const height=(6+z*29)*size*(.32+heat*.8)*sin(PI*f);
      const x=path[0],y=path[1];
      const width=(2+p*5)*size*sin(PI*f);
      const dx=(-wind*height*.45+height*.26*sin(t*5.6+a*57));
      ctx.globalAlpha=(.17+.44*heat)*sin(PI*f);
      ctx.fillStyle=p>.52?'#ff5910':'#ff9519';
      ctx.beginPath();ctx.moveTo(x-width,y+1);
      ctx.bezierCurveTo(x-width*1.1,y-height*.35,x+dx+width*.7,y-height*.72,x+dx,y-height);
      ctx.quadraticCurveTo(x+dx+width*.5,y-height*.59,x+width,y+1);
      ctx.closePath();ctx.fill();
    }
    const [px,py]=point;
    for(let i=0;i<20;i++){
      const [a,b,z,d,p]=ash[i+113];
      const age=frac(a+t*(.74+.58*b)),pulse=sin(PI*age)**.76;
      const s=size*(.54+.46*heat);
      const baseX=px+(z-.5)*47*s,baseY=py+(p-.5)*7*s;
      const h=(15+40*b)*s*pulse,ww=(4.5+6*d)*s*pulse;
      const dx=-wind*h*.34+sin(t*6+i*14)*h*.23;
      const g=ctx.createLinearGradient(baseX,baseY,baseX+dx,baseY-max(h,.01));
      g.addColorStop(0,'#ffec70');g.addColorStop(.25,'#ff9c14');g.addColorStop(.72,'#ff4a08');g.addColorStop(1,'#ff240000');
      ctx.fillStyle=g;ctx.globalAlpha=pulse*(.26+.25*heat);
      ctx.beginPath();ctx.moveTo(baseX-ww,baseY);
      ctx.bezierCurveTo(baseX-ww*1.34,baseY-.4*h,baseX+dx-ww*.4,baseY-.46*h,baseX+dx,baseY-h);
      ctx.bezierCurveTo(baseX+dx+ww,baseY-.47*h,baseX+ww*1.1,baseY-.38*h,baseX+ww,baseY);
      ctx.fill();
    }
    ctx.lineCap='round';
    for(let i=0;i<ash.length;i++){
      const [a,b,z,d,p]=ash[i],near=i<38,l=near?point:land[floor(b*(land.length-1))];
      const age=frac(p+t*(.36+.54*z));
      const v=(24+67*d)*(near?1.46:.92)*size*(.6+.4*heat);
      const x=l[0]+(a-.5)*39*size+sin(t*2.9+d*31)*age*9*size-wind*v*age*age*.50;
      const y=l[1]-v*age*(1.45-.52*age);
      ctx.globalAlpha=(.36+.59*heat)*sin(PI*age)**.8;
      ctx.lineWidth=(.51+a*1.37)*size;ctx.strokeStyle=d>.65?'#ffdb72':'#ff7211';
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+(wind*.57-.25)*age*4*size,y+(1.2+d*3)*size);ctx.stroke();
    }
    ctx.restore();
  }
  return {resize,forecast,frame,fire,get time(){return clock},get warmth(){return values?values[2]:0},get flash(){return flash}};
}
