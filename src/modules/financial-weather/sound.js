// Une musique par saison, assombrie sous l’orage. Tout est synthétisé ici, sans fichier ni réseau.
export function makeSound(){
  let ctx,out,music,nature,hall,noise,rain,rainLow,wind,windTone,stream,insects,fire,timer=0,on=false,next=0,step=0,wake=0;
  let season=0,mood=0,month=0,playing=null,quiet=false,takes=new Map();
  const rnd=Math.random,mtof=n=>440*2**((n-69)/12);
  // Accords en notes MIDI : basse d’abord. Clair, puis version sombre pour l’orage.
  const SONGS=[
    {beat:.66,voice:'bell',pad:900,arp:[0,-1,2,3,-1,1,3,-1],
      fair:[[38,57,60,65,69],[34,53,57,62,65],[41,57,60,65,72],[36,55,60,64,67]],dark:[[38,53,57,62,65],[34,53,58,62,65],[31,50,58,62,67],[33,52,57,61,64]]},
    {beat:.40,voice:'harp',pad:1500,arp:[0,1,2,3,2,3,1,2],
      fair:[[43,59,62,66,71],[42,57,62,66,69],[40,55,59,64,67],[36,55,60,64,71]],dark:[[40,55,59,64,67],[36,55,60,64,67],[45,57,60,64,69],[47,54,59,63,66]]},
    {beat:.46,voice:'guitar',pad:1300,arp:[0,2,1,3,2,1,3,2],
      fair:[[45,57,61,64,68],[40,56,59,64,68],[42,57,61,64,69],[38,57,61,66,69]],dark:[[42,54,57,61,66],[38,54,57,62,66],[47,54,59,62,66],[37,53,56,61,65]]},
    {beat:.58,voice:'piano',pad:1000,arp:[0,2,3,-1,1,2,-1,3],
      fair:[[45,57,60,64,71],[41,57,60,64,67],[36,55,60,64,67],[43,55,59,64,69]],dark:[[45,57,60,64,69],[41,53,57,60,65],[38,53,57,62,65],[40,52,56,59,64]]}
  ];
  const gain=v=>{const n=ctx.createGain();n.gain.value=v;return n};
  const filter=(type,f,q=.7)=>{const n=ctx.createBiquadFilter();n.type=type;n.frequency.value=f;n.Q.value=q;return n};
  const glide=(p,v,t=1.5)=>{const now=ctx.currentTime;p.cancelScheduledValues(now);p.setValueAtTime(p.value,now);p.linearRampToValueAtTime(v,now+t)};
  function buffer(sec,fill,ch=1){const b=ctx.createBuffer(ch,Math.floor(ctx.sampleRate*sec),ctx.sampleRate);for(let c=0;c<ch;c++)fill(b.getChannelData(c),c);return b}
  function loopable(d){const n=Math.floor(ctx.sampleRate*.12);for(let i=0;i<n;i++){const t=i/n;d[d.length-n+i]=d[d.length-n+i]*Math.sqrt(1-t)+d[i]*Math.sqrt(t)}}
  const loop=b=>{const s=ctx.createBufferSource();s.buffer=b;s.loop=true;s.loopStart=.12;s.loopEnd=b.duration;s.start(0,rnd()*b.duration);return s};
  function build(){
    ctx=new AudioContext();
    out=gain(0);const limit=ctx.createDynamicsCompressor();limit.threshold.value=-12;limit.ratio.value=10;limit.attack.value=.004;
    out.connect(limit).connect(ctx.destination);
    music=gain(.7);nature=gain(.8);music.connect(out);nature.connect(out);
    hall=ctx.createConvolver();hall.buffer=buffer(3.4,d=>{let y=0;for(let i=0;i<d.length;i++){const t=i/d.length;y+=(rnd()*2-1-y)*(.75-.55*t);d[i]=y*(1-t)**2.7}},2);
    const wet=gain(.55);hall.connect(wet).connect(music);
    noise=buffer(5,d=>{for(let i=0;i<d.length;i++)d[i]=rnd()*2-1;loopable(d)},2);
    const brown=buffer(7,d=>{let y=0;for(let i=0;i<d.length;i++){y=(y+.02*(rnd()*2-1))/1.02;d[i]=y*3.4}loopable(d)},2);
    // Gouttes distinctes sur un fond de pluie.
    const drops=buffer(6,d=>{for(let k=0;k<1500;k++){const at=Math.floor(rnd()*(d.length-900)),f=.10+rnd()*.35,a=.10+.5*rnd()**4,n=240+rnd()*500;for(let i=0;i<n;i++)d[at+i]+=Math.sin(i*f*(1-i*.0002))*a*Math.exp(-i/(n*.18))}loopable(d)},2);
    const channel=(src,...nodes)=>{const g=gain(0);nodes.concat(g).reduce((a,b)=>a.connect(b),src);g.connect(nature);return g};
    rain=channel(loop(noise),filter('highpass',1100),filter('lowpass',6800));
    const patter=gain(.55);loop(drops).connect(patter);rainLow=channel(patter,filter('lowpass',5200));
    windTone=filter('bandpass',330,.75);wind=channel(loop(brown),windTone);
    const lfo=ctx.createOscillator(),deep=gain(150);lfo.frequency.value=.07;lfo.connect(deep).connect(windTone.frequency);lfo.start();
    stream=channel(loop(noise),filter('bandpass',620,.8),filter('lowpass',1500));
    const chirr=buffer(4,d=>{for(let i=0;i<d.length;i++){const t=i/ctx.sampleRate,g=Math.max(0,Math.sin(t*Math.PI*2*17))**3*(Math.sin(t*Math.PI*.5)>-.3?1:.15);d[i]=Math.sin(t*Math.PI*2*4300)*g*.5+Math.sin(t*Math.PI*2*4730)*g*.3}loopable(d)});
    insects=channel(loop(chirr),filter('highpass',2500));
    const crackle=buffer(5,d=>{for(let k=0;k<90;k++){const at=Math.floor(rnd()*(d.length-700)),a=.2+.8*rnd()**3;for(let i=0;i<600;i++)d[at+i]+=(rnd()*2-1)*a*Math.exp(-i/(40+a*70))}loopable(d)},2);
    fire=channel(loop(crackle),filter('bandpass',1800,.5));
  }
  // Instruments calculés une fois par note, puis réutilisés.
  function note(voice,n){
    const id=voice+n;if(takes.has(id))return takes.get(id);
    const f=mtof(n),R=ctx.sampleRate;let b;
    if(voice==='harp'||voice==='guitar'){
      const soft=voice==='harp'?.55:.38,hold=voice==='harp'?.9965:.9945;
      b=buffer(voice==='harp'?3.2:2.4,d=>{
        const L=R/f,N=Math.floor(L),line=new Float32Array(N+1);let y=0;
        for(let i=0;i<=N;i++){y+=((rnd()*2-1)-y)*soft;line[i]=y}
        const frac=L-N;let p=0,last=0;
        for(let i=0;i<d.length;i++){const q=(p+1)%(N+1),v=line[p]*(1-frac)+line[q]*frac;d[i]=v;line[p]=(v*.5+last*.5)*hold;last=v;p=(p+1)%(N+1)}
      });
    }else{
      const parts=voice==='bell'?[[1,1,1.5],[2.01,.42,1.0],[3.02,.22,.6],[5.43,.16,.28],[8.2,.06,.12]]:[[1,1,1.25],[2.001,.52,.8],[3.004,.27,.5],[4.01,.13,.34],[5.02,.08,.22],[7.05,.03,.12]];
      b=buffer(voice==='bell'?4:3,d=>{for(const [r,a,t] of parts){const w=2*Math.PI*f*r/R;for(let i=0;i<d.length;i++)d[i]+=Math.sin(i*w)*a*Math.exp(-i/(R*t))}
        const hit=voice==='piano'?.0045*R:.0018*R;for(let i=0;i<hit;i++)d[i]*=i/hit});
    }
    for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);let top=0;for(const v of d)top=Math.max(top,Math.abs(v));const end=R*.05;for(let i=0;i<d.length;i++)d[i]=d[i]/top*Math.min(1,(d.length-i)/end)}
    takes.set(id,b);return b;
  }
  function pluck(voice,n,at,level,pan=0){
    const s=ctx.createBufferSource(),g=gain(level),p=ctx.createStereoPanner();s.buffer=note(voice,n);p.pan.value=pan;
    s.connect(g).connect(p);p.connect(playing.dry);p.connect(playing.wet);s.start(at);
  }
  function pad(notes,at,length,bright){
    const f=filter('lowpass',bright*.6),g=gain(0);
    f.frequency.setValueAtTime(bright*.55,at);f.frequency.linearRampToValueAtTime(bright,at+length*.5);f.frequency.linearRampToValueAtTime(bright*.55,at+length*1.2);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1,at+length*.35);g.gain.setValueAtTime(1,at+length*.8);g.gain.linearRampToValueAtTime(0,at+length*1.35);
    f.connect(g);g.connect(playing.dry);g.connect(playing.wet);
    notes.forEach((n,i)=>{for(const cents of i?[-6,6]:[0]){
      const o=ctx.createOscillator(),v=gain(i?.015:.085);o.type=i?'sawtooth':'triangle';o.frequency.value=mtof(n);o.detune.value=cents;o.connect(v).connect(f);o.start(at);o.stop(at+length*1.4)}});
  }
  function flute(n,at,length,level){
    const o=ctx.createOscillator(),h=ctx.createOscillator(),g=gain(0),t=gain(.16),v=ctx.createOscillator(),d=gain(5);
    o.frequency.value=mtof(n);h.frequency.value=mtof(n)*2;v.frequency.value=5.1;v.connect(d);d.connect(o.detune);d.connect(h.detune);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.13);g.gain.setValueAtTime(level,at+length*.7);g.gain.linearRampToValueAtTime(0,at+length+.25);
    o.connect(g);h.connect(t).connect(g);g.connect(playing.dry);g.connect(playing.wet);for(const x of [o,h,v]){x.start(at);x.stop(at+length+.3)}
  }
  function drum(at,level){
    const o=ctx.createOscillator(),g=gain(0);o.frequency.setValueAtTime(92,at);o.frequency.exponentialRampToValueAtTime(44,at+.35);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(level,at+.01);g.gain.exponentialRampToValueAtTime(.0001,at+1.3);o.connect(g);g.connect(playing.dry);g.connect(playing.wet);o.start(at);o.stop(at+1.4);
  }
  function bird(at){
    const type=Math.floor(rnd()*3),p=ctx.createStereoPanner(),base=2100+rnd()*1700,n=type===2?1+Math.floor(rnd()*2):3+Math.floor(rnd()*5);p.pan.value=rnd()*1.7-.85;p.connect(nature);
    for(let i=0;i<n;i++){
      const o=ctx.createOscillator(),g=gain(0),d=type===0?.075:type===1?.11:.26,t=at+i*(d+.045),a=(.02+.02*rnd())*(1-i/n*.4);
      const f=base*(type===0?1+.16*(i%2):1-.03*i);o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*(type===2?.78:1.32),t+d*.55);o.frequency.exponentialRampToValueAtTime(f*(type===2?.92:.98),t+d);
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+d*.25);g.gain.linearRampToValueAtTime(0,t+d);o.connect(g).connect(p);o.start(t);o.stop(t+d+.02);
    }
  }
  function schedule(){
    if(!on||ctx.state!=='running')return;
    const now=ctx.currentTime;
    if(mood!==0&&season<3&&season>0&&now>wake){bird(now+.05);wake=now+.7+rnd()*(season===1?2.2:4)}
    if(!playing)return;
    if(next<now)next=now+.08;
    while(next<now+.45){
      const s=SONGS[playing.season],storm=mood===0,beat=s.beat*(storm?1.16:1),bar=Math.floor(step/8),k=step%8,chord=(storm?s.dark:s.fair)[bar%4],at=next+rnd()*.012;
      if(k===0){pad(chord.map((n,i)=>i&&storm?n-12:n),next,beat*8,storm?s.pad*.5:s.pad*(mood===4?1.25:1));if(storm)drum(next,.34)}
      if(storm&&k===5&&bar%2)drum(next,.2);
      const i=s.arp[k];if(i>=0&&!(storm&&k%2))pluck(s.voice,chord[i+1]+(storm?0:12*(bar%4===3&&k>4?1:0)),at,(k===0?.20:.145)*(storm?.8:1),(i-1.5)*.28);
      // Une réponse mélodique, deux mesures sur quatre, quand le ciel le permet.
      if(!storm&&bar%4>1&&(k===0||k===3||k===5)){const top=chord[2+(k===0?2:k===3?1:0)]+12;if(playing.season===0||playing.season===3)pluck(playing.season?'piano':'bell',top,next,.10,.25);else flute(top,next,beat*(k===5?2.6:1.7),.05)}
      next+=beat;step++;
    }
  }
  function lane(){
    const dry=gain(0),wet=gain(0);dry.connect(music);wet.connect(hall);glide(dry.gain,1,2.2);glide(wet.gain,.5,2.2);
    return {season,dry,wet};
  }
  function drop(l){if(!l)return;glide(l.dry.gain,0,2.2);glide(l.wet.gain,0,2.2);setTimeout(()=>{l.dry.disconnect();l.wet.disconnect()},2600)}
  function tune(){if(!on||playing?.season===season)return;drop(playing);playing=lane();step=0;next=ctx.currentTime+.25}
  function air(){
    if(!on)return;
    const storm=mood===0,wetAir=mood===1,fair=mood>2;
    glide(rain.gain,storm?(season===0?.085:.17):wetAir?.035:0,storm?1.2:3);
    glide(rainLow.gain,storm?(season===0?.12:.34):wetAir?.12:0,storm?1.2:3.4);
    glide(wind.gain,storm?1.0:season===0?.62:season===3?.55:mood===2?.5:.20,2.6);
    glide(stream.gain,season===1?(storm?.05:.085):season===2?.03:0,3);
    glide(insects.gain,season===2&&fair?.022:0,3);
    glide(fire.gain,season===0||season===3?.10:.05,2);
  }
  function thunder(u){
    if(!on||ctx.state!=='running')return;
    const at=ctx.currentTime+.38,s=ctx.createBufferSource(),f=filter('lowpass',1500),g=gain(0),p=ctx.createStereoPanner(),send=gain(.5);
    s.buffer=noise;s.loop=true;p.pan.value=(u-.5)*1.7;
    f.frequency.setValueAtTime(2600,at);f.frequency.exponentialRampToValueAtTime(420,at+.25);f.frequency.exponentialRampToValueAtTime(62,at+4.6);
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(1.0,at+.03);
    for(const [t,v] of [[.18,.35],[.42,.95],[.8,.45],[1.15,.8],[1.9,.35],[2.6,.5],[3.9,.16],[5.6,.0001]])g.gain.linearRampToValueAtTime(v*(.85+.3*rnd()),at+t);
    s.connect(f).connect(g).connect(p);p.connect(nature);p.connect(send).connect(hall);s.start(at,rnd()*3);s.stop(at+5.8);
  }
  function chime(){
    if(!on||ctx.state!=='running'||!playing)return;
    const s=SONGS[season],c=(mood===0?s.dark:s.fair)[0];pluck('bell',c[2]+12,ctx.currentTime+.02,.09,-.2);pluck('bell',c[4]+12,ctx.currentTime+.11,.07,.2);
  }
  function scene(s,k,m){const moved=m!==month;season=s;mood=k;month=m;if(!on)return;tune();air();if(moved)chime()}
  const rest=()=>{if(ctx&&ctx.state!=='closed')!on||quiet||document.hidden?ctx.suspend():ctx.resume()};
  async function toggle(s,k,m){
    season=s;mood=k;month=m;
    if(!on){
      if(!ctx)build();
      on=true;quiet=false;await ctx.resume();glide(out.gain,.95,.8);timer=setInterval(schedule,90);tune();air();
    }else{
      on=false;clearInterval(timer);glide(out.gain,0,.25);drop(playing);playing=null;setTimeout(rest,400);
    }
    return on;
  }
  document.addEventListener('visibilitychange',rest);
  return {scene,thunder,toggle,hush(v){quiet=v;rest()},dispose(){on=false;clearInterval(timer);document.removeEventListener('visibilitychange',rest);ctx?.close()}};
}
