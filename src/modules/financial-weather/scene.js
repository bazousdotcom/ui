// Panorama generated with ChatGPT (OpenAI) on 2026-12-26; relief is derived from it
// (red: ground, green: rock, blue: light without the contour lines).
import pictureURL from "./ridge.webp";
import reliefURL from "./relief.webp";
import { makeAtmosphere } from "./clouds.js";
import { makeSeason } from "./season.js";

// Each mounted scene owns its clock, observers, scratch textures and GPU resources.
export function mount(scene){
  const [canvas,clouds,layer]=scene.querySelectorAll("canvas");
  let voice=null;
  const sound={scene:(...a)=>voice?.scene(...a),thunder:u=>voice?.thunder(u)};
  const Season=makeSeason(sound,()=>Atmosphere),Atmosphere=makeAtmosphere(clouds,Season,sound);
  const sky=scene.querySelector("img");
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  let visible=true,active=true,motion=false,disposed=false,primary,secondary;
  const trail=document.createElement("canvas"),ink=trail.getContext("2d");
  let ctx=layer.getContext("2d");
  const picture=new Image(),relief=new Image();
  let previousKey;

  const pi=Math.PI,sin=Math.sin,cos=Math.cos,min=Math.min,max=Math.max;
  const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const film=1672/941,F=1.83;
  const g=t=>Math.exp(-t*t);
  const points=[[.026,.916],[.306,.779],[.477,.623],[.538,.548],[.571,.506],[.611,.481],[.657,.453],[.696,.428],[.72,.394],[.755,.365],[.779,.343],[.81,.309],[.843,.263]];
  // Relief paramétrique calé sur les crêtes du panorama. Le plan lointain contient le ciel.
  function depth(u,v){
    const ridge1=.815-.20*u+.042*sin(u*12)+.02*cos(u*22);
    const ridge2=.65-.23*u+.047*sin(u*15+.48)+.018*cos(u*25);
    const ridge3=.46-.235*u+.04*cos(u*13);
    const near=1/(1+Math.exp((ridge1-v)*48));
    const middle=1/(1+Math.exp((ridge2-v)*42));
    const far=1/(1+Math.exp((ridge3-v)*44));
    const crags=(.025*sin(54*u+15*v)+.011*cos(107*u-23*v)+.005*sin(190*u+170*v));
    const cliff=(.55*g((u-.29)/.1)+.4*g((u-.815)/.14)-.33*g((u-.5)/.085));
    const rough=(cliff+crags)*(g((ridge1-v)/.1)+g((ridge2-v)/.07)+g((ridge3-v)/.09));
    return 1/(.039+v*v*.143+near*.046+middle*.039+far*.030+rough*.019);
  }
  function world(u,v){
    const z=depth(u,v);return [(u*2-1)*z*film/F,(1-v*2)*z/F,z];
  }
  const shaderV=`
    precision highp float;
    attribute vec3 aPoint;
    attribute vec2 aUV;
    uniform vec4 camera;
    uniform vec2 shift;
    varying vec2 uv;
    varying vec3 at;
    void main(){
      vec3 p=aPoint-vec3(camera.xy,camera.z);
      float z=p.z;
      vec2 q=vec2(1.83/1.776833156*p.x,1.83*p.y)*camera.w+z*shift;
      gl_Position=vec4(q,1.021*z-0.64,z);
      uv=aUV;at=aPoint;
    }`;
  // Le panorama d’origine garde ses crêtes et sa lumière. La saison change la matière des pentes.
  const shaderF=`
    precision highp float;
    varying vec2 uv;
    varying vec3 at;
    uniform sampler2D terrain,relief,grain,flora;
    uniform vec2 beacon;
    uniform float gain,rust,day,flash,clock;
    uniform vec4 season;
    float ramp(float a,float b,float x){return smoothstep(a,b,x);}
    void main(){
      vec2 p=clamp(uv,.0001,.9999);
      vec3 src=texture2D(terrain,p).rgb,map=texture2D(relief,p).rgb;
      float land=map.r,rock=map.g,lit=map.b;
      float snow=season.x,green=season.y,bloom=season.z,gold=season.w;
      float g=sqrt(dot(src,vec3(.3,.59,.11))),line=g-lit;
      float high=ramp(.80,.13,uv.y),far=ramp(5.,21.,at.z),alive=max(green,rust*.8);
      vec4 broad=texture2D(grain,at.xz*.043),fine=texture2D(grain,at.xz*.31),blade=texture2D(grain,at.xz*vec2(1.9,1.1));
      float gust=texture2D(grain,at.xz*.035+vec2(-.021,.008)*clock).g;
      gust=ramp(.44,.74,gust);
      float form=ramp(.07,.60,lit);
      // Roche et neige du panorama, plus claires au soleil.
      vec3 bare=mix(src,pow(src,vec3(.72))*vec3(1.,.985,.96),day*(.25+.55*alive));
      float white=ramp(.42,.68,lit)*land*(1.-snow)*ramp(1.02,.30,high+.12*broad.r);
      vec3 stone=mix(vec3(.07,.065,.06),vec3(.50,.45,.39),form)*(.75+.5*fine.r);
      bare=mix(bare,stone,white*.85);
      // Prairie : l’herbe monte depuis la vallée avec la saison.
      float grow=green*1.62-high*.98-broad.r*.42-rock*.62;
      float field=land*ramp(.0,.30,grow)*(1.-rock*.55*ramp(.35,.8,rock+fine.r*.25));
      vec3 lo=mix(mix(vec3(.026,.066,.024),vec3(.072,.075,.024),gold),vec3(.078,.046,.022),rust);
      vec3 fall=mix(mix(vec3(.70,.33,.10),vec3(.78,.57,.17),ramp(.38,.62,broad.a)),vec3(.36,.40,.13),ramp(.56,.76,fine.a*.4+broad.g*.6));
      fall=mix(fall,vec3(.56,.16,.08),ramp(.60,.80,fine.b*.45+broad.r*.55)*.8);
      vec3 hi=mix(mix(vec3(.42,.57,.15),vec3(.74,.66,.25),gold),fall,rust);
      hi=mix(hi,hi*vec3(1.22,1.10,.80),ramp(.45,.75,broad.a)*(1.-rust)*.6);
      float shade=form*.95+(broad.b-.5)*.34+(fine.r-.5)*.26+(blade.g-.5)*.30*(1.-far)+gust*.20*day+clamp(line,-.1,.35)*.95;
      vec3 meadow=mix(lo,hi,clamp(shade,0.,1.05));
      // Les fleurs suivent de grandes coulées ; de loin elles se fondent en couleur.
      vec4 petal=texture2D(flora,at.xz*.62),drift=texture2D(flora,at.xz*.17+.37);
      float bed=ramp(.40,.62,broad.g+.16*fine.g)*ramp(.05,.55,bloom);
      meadow=mix(meadow,petal.rgb/max(petal.a,.02)*(.42+.85*form),min(1.,petal.a*1.5)*bed*(.95-.35*far));
      meadow=mix(meadow,drift.rgb/max(drift.a,.02)*(.34+.72*form),min(.55,drift.a*.9)*bed*ramp(.1,.6,far+.25));
      vec3 c=mix(bare,meadow*mix(.42,1.26,day),field);
      // Neige fraîche, plus présente en altitude, avec des ombres bleues.
      float cover=land*ramp(.02,.42,snow*1.30-(1.-high)*.62-broad.r*.30-(1.-ramp(.0,.45,lit))*.22+fine.b*.10)*(1.-rock*.45);
      vec3 powder=mix(vec3(.070,.095,.150),vec3(.80,.86,.95),clamp(form*.92+line*1.1+(fine.r-.5)*.10,0.,1.))*mix(.62,1.,day);
      c=mix(c,powder,cover*.72);
      // Air : la distance s’adoucit, le ciel s’ouvre avec le beau temps.
      vec3 air=mix(vec3(.80,.62,.42),vec3(.58,.72,.86),.45*alive);
      c=mix(c,air*(.35+.5*form),far*land*day*.30*alive);
      float open=(1.-land)*day*(.30+.70*alive);
      vec3 dome=mix(vec3(.78,.66,.50),mix(vec3(.10,.20,.33),vec3(.085,.30,.60),green),ramp(.36,.02,uv.y+.10*(1.-uv.x)));
      c=mix(c,dome*(.62+.38*uv.x)+src*mix(vec3(.95,.90,.86),vec3(.80,.86,.95),green)*.85,open);
      c*=mix(.94-.14*alive,1.,day);
      c+=vec3(.42,.55,.85)*flash*(.05+.55*g+.25*form*land);
      vec2 dist=(uv-beacon)*vec2(1.77,1.);
      float reflectance=.3+1.9*dot(c,vec3(.22,.66,.12));
      c+=vec3(1.,.37,.04)*reflectance*gain*exp(-dot(dist,dist)*151.);
      // Le texte et la frise restent lisibles par toutes les saisons.
      float quiet=alive*day;
      c*=1.-quiet*.74*ramp(.50,.0,uv.x)*(1.-.35*ramp(.55,.95,uv.y));
      c*=1.-.62*quiet*ramp(.80,1.,uv.y)-.40*quiet*ramp(.14,.0,uv.y);
      gl_FragColor=vec4(c,1.);
    }`;
  // Touffes et fleurs plantées sur le terrain, dans le même repère que la caméra.
  const plantV=`
    precision highp float;
    attribute vec3 aPoint;
    attribute vec4 aSeed;
    attribute vec2 aLight;
    uniform vec4 camera,season;
    uniform vec2 shift;
    uniform float height,clock,wind,rust;
    varying vec4 seed;
    varying vec2 light;
    varying float lean,alpha;
    void main(){
      vec3 p=aPoint-vec3(camera.xy,camera.z);
      float z=p.z,flower=step(.5,aSeed.x);
      float up=clamp(season.y*1.5-aSeed.y*.45-.05,0.,1.),open=clamp(season.z*1.55-aSeed.y*.75,0.,1.);
      float grown=mix(up,open,flower);
      float size=mix(.128,.100,flower)*(.55+.8*aSeed.z*aSeed.z)*(.35+.65*grown);
      vec2 q=vec2(1.83/1.776833156*p.x,1.83*(p.y+size*.5))*camera.w+z*shift;
      gl_Position=vec4(q,1.021*z-0.64-.10,z);
      float px=size*1.83*camera.w/z*height*.5;
      gl_PointSize=min(px,72.);
      alpha=grown*mix(smoothstep(5.,17.,px)*.85,smoothstep(3.5,9.,px),flower);
      float gust=sin(clock*.9-aPoint.x*1.3+aPoint.z*.7)+.5*sin(clock*2.3+aPoint.x*3.1+aSeed.w*6.);
      lean=(.10+.13*gust)*(.5+wind)+.05*sin(clock*(3.+aSeed.w*2.)+aSeed.w*30.);
      seed=aSeed;light=aLight;
    }`;
  const plantF=`
    precision highp float;
    varying vec4 seed;
    varying vec2 light;
    varying float lean,alpha;
    uniform vec4 season;
    uniform float day,rust,flash;
    void main(){
      vec2 p=vec2(gl_PointCoord.x-.5,1.-gl_PointCoord.y);
      vec3 low=mix(mix(vec3(.03,.10,.02),vec3(.13,.12,.03),season.w),vec3(.17,.08,.03),rust);
      vec3 tip=mix(mix(vec3(.52,.68,.20),vec3(.86,.77,.33),season.w),mix(vec3(.80,.44,.15),vec3(.72,.62,.24),seed.y),rust);
      float a=0.;vec3 c=low;
      if(seed.x<.5){
        for(int i=0;i<6;i++){
          float k=float(i),r=fract(seed.w*17.3+k*.618),tall=.52+.46*fract(seed.w*9.1+k*.37);
          float t=p.y/tall,x=(r-.5)*.34+(lean+(r-.5)*.62)*t*t*.62;
          float wide=.024*(1.-t*.9);
          float on=smoothstep(wide+.018,wide,abs(p.x-x))*step(t,1.);
          if(on>a){a=on;c=mix(low,tip,t*(.55+.45*r));}
        }
      }else{
        float x=lean*.75*p.y*p.y/.55;
        a=smoothstep(.030,.012,abs(p.x-x))*step(p.y,.70);c=mix(low,tip,.35);
        vec2 h=p-vec2(lean*.75*.49/.55,.72);
        float ang=atan(h.y*1.25,h.x),r=length(h*vec2(1.,1.25)),n=seed.z>.55?6.:5.;
        float rim=.118+.034*cos(ang*n+seed.w*6.);
        float head=smoothstep(rim+.022,rim,r);
        float pick=fract(seed.w*5.7);
        vec3 tint=pick<.34?vec3(.98,.96,.90):pick<.56?vec3(1.,.80,.16):pick<.74?vec3(.93,.20,.13):pick<.88?vec3(.56,.46,.95):vec3(1.,.55,.70);
        vec3 bloom=mix(tint*.72,tint,smoothstep(.02,.16,r));
        bloom=mix(vec3(.90,.62,.12),bloom,smoothstep(.026,.044,r));
        bloom*=.80+.35*clamp(h.y*4.+.5,0.,1.);
        if(head>.01){c=mix(c,bloom,head);a=max(a,head);}
      }
      c*=mix(.34,1.08,day)*(.45+.95*light.x)*(1.-.74*day*smoothstep(.50,0.,light.y));
      c+=vec3(.3,.4,.6)*flash*.4;
      a*=alpha;if(a<.02)discard;
      gl_FragColor=vec4(c*a,a);
    }`;
  // Grain et tapis de fleurs répétables, calculés une fois ; les mipmaps évitent le scintillement.
  function tiles(){
    let s=90210;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    const N=256,noise=new Uint8Array(N*N*4);
    for(let ch=0;ch<4;ch++){
      const sum=new Float32Array(N*N);
      for(let o=0,cell=64,amp=1;o<5;o++,cell>>=1,amp*=.56){
        const m=N/cell,lat=Float32Array.from({length:m*m},rnd);
        for(let y=0;y<N;y++)for(let x=0;x<N;x++){
          const fx=x/cell,fy=y/cell,i=fx|0,j=fy|0,a=fx-i,b=fy-j,u=a*a*(3-2*a),v=b*b*(3-2*b),i1=(i+1)%m,j1=(j+1)%m;
          sum[y*N+x]+=amp*mix(mix(lat[j*m+i],lat[j*m+i1],u),mix(lat[j1*m+i],lat[j1*m+i1],u),v);
        }
      }
      let lo=9,hi=-9;for(const v of sum){lo=min(lo,v);hi=max(hi,v)}
      for(let i=0;i<N*N;i++)noise[4*i+ch]=255*(sum[i]-lo)/(hi-lo);
    }
    const F=1024,c=document.createElement('canvas');c.width=c.height=F;const x=c.getContext('2d');
    const tints=['#fbf6ea','#fbf6ea','#ffd23c','#ffd23c','#f0432c','#a48bf5','#ff9dbd'];
    for(let i=0;i<2600;i++){
      const px=rnd()*F,py=rnd()*F,r=2.2+rnd()*4.2;x.fillStyle=tints[(rnd()*tints.length)|0];
      for(const ox of [0,-F,F])for(const oy of [0,-F,F]){
        if(px+ox<-9||px+ox>F+9||py+oy<-9||py+oy>F+9)continue;
        x.beginPath();x.ellipse(px+ox,py+oy,r*1.25,r*.8,0,0,7);x.fill();
      }
    }
    return {noise,N,flowers:c};
  }
  function terrain(canvas,img,map){
    const gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:true});
    if(!gl)return null;
    function shader(type,src){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
    }
    function link(v,f){
      const program=gl.createProgram();
      gl.attachShader(program,shader(gl.VERTEX_SHADER,v));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,f));gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
      const names=new Map();
      return {program,attr:k=>gl.getAttribLocation(program,k),u:k=>{if(!names.has(k))names.set(k,gl.getUniformLocation(program,k));return names.get(k)}};
    }
    const ground=link(shaderV,shaderF),plants=link(plantV,plantF);
    const nx=248,ny=156,verts=[],indices=[];
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny;
      verts.push(...world(u,v),u,v);
      if(i<nx&&j<ny){const a=i+j*(nx+1),b=a+nx+1;indices.push(a,b,a+1,b,b+1,a+1)}
    }
    const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(verts),gl.STATIC_DRAW);
    const faces=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
    // Semis : uniquement sur les pentes douces, du plus lointain au plus proche.
    const probe=document.createElement('canvas');probe.width=256;probe.height=144;
    const pen=probe.getContext('2d',{willReadFrequently:true});pen.drawImage(map,0,0,256,144);
    const px=pen.getImageData(0,0,256,144).data,seeds=[];
    let s=4242;const rnd=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
    for(let tries=0;tries<90000&&seeds.length<15000;tries++){
      const u=rnd(),v=.47+.53*Math.pow(rnd(),.72),k=4*((v*143|0)*256+(u*255|0));
      if(px[k]<200||px[k+1]>70)continue;
      // Les fleurs poussent en groupes.
      const patch=sin(u*23+v*9)+sin(u*11-v*31+2)+.6*sin(u*47-v*17)+1.7*rnd();
      seeds.push([v,...world(u,v),patch>1.05&&rnd()<.66?1:0,rnd(),rnd(),rnd(),Math.sqrt(px[k+2]/255),u]);
    }
    seeds.sort((a,b)=>a[0]-b[0]);
    const sown=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sown);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(seeds.flatMap(x=>x.slice(1))),gl.STATIC_DRAW);
    const art=tiles(),sheets=[];
    function texture(unit,wrap,mip,fill){
      gl.activeTexture(gl.TEXTURE0+unit);const t=gl.createTexture();sheets.push(t);gl.bindTexture(gl.TEXTURE_2D,t);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,wrap);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,mip?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);fill();if(mip)gl.generateMipmap(gl.TEXTURE_2D);
    }
    texture(0,gl.CLAMP_TO_EDGE,false,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img));
    texture(1,gl.CLAMP_TO_EDGE,false,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,map));
    texture(2,gl.REPEAT,true,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,art.N,art.N,0,gl.RGBA,gl.UNSIGNED_BYTE,art.noise));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    texture(3,gl.REPEAT,true,()=>gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,art.flowers));
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);
    gl.clearColor(.012,.011,.01,1);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    function bind(p,b,list,stride){
      gl.useProgram(p.program);gl.bindBuffer(gl.ARRAY_BUFFER,b);
      for(let i=0;i<4;i++)gl.disableVertexAttribArray(i);
      for(const [key,size,offset] of list){const a=p.attr(key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,stride,offset)}
    }
    return {free(){
      for(const x of sheets)gl.deleteTexture(x);
      for(const x of [buffer,faces,sown])gl.deleteBuffer(x);
      for(const {program} of [ground,plants]){for(const x of gl.getAttachedShaders(program)||[])gl.deleteShader(x);gl.deleteProgram(program)}
    },paint(view,center){
      const [snow,green,bloom,gold,rust]=Season.values,day=clamp((Atmosphere.warmth-.02)/.8);
      const share=p=>{
        gl.uniform4fv(p.u('camera'),view.slice(0,4));gl.uniform2fv(p.u('shift'),view.slice(4));
        gl.uniform4f(p.u('season'),snow,green,bloom,gold);gl.uniform1f(p.u('rust'),rust);
        gl.uniform1f(p.u('day'),day);gl.uniform1f(p.u('flash'),Atmosphere.flash);gl.uniform1f(p.u('clock'),Season.clock);
      };
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);
      bind(ground,buffer,[['aPoint',3,0],['aUV',2,12]],20);share(ground);
      ['terrain','relief','grain','flora'].forEach((k,i)=>gl.uniform1i(ground.u(k),i));
      gl.uniform2fv(ground.u('beacon'),center);gl.uniform1f(ground.u('gain'),.16);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
      if(green<.05)return;
      gl.enable(gl.BLEND);gl.depthMask(false);
      bind(plants,sown,[['aPoint',3,0],['aSeed',4,12],['aLight',2,28]],36);share(plants);
      gl.uniform1f(plants.u('height'),canvas.height);gl.uniform1f(plants.u('wind'),1-day*.55);
      gl.drawArrays(gl.POINTS,0,seeds.length);
      gl.depthMask(true);
    }};
  }
  // La distance sur l’itinéraire représente le temps. Un écart négatif abaisse la route.
  // Sample the visible period only. Height is a relative cue, never a currency axis.
  function route(values,reference){
    function sample(list,f){
      const x=clamp(f)*(list.length-1),i=Math.floor(x);
      return mix(list[i],list[Math.min(list.length-1,i+1)],x-i);
    }
    const spread=max(1,...values.map(Math.abs),...reference.map(Math.abs));
    const control=points.map(([u,v],i)=>{
      const shift=Math.tanh(sample(values,i/12)/spread)*.47;
      return [u+shift*.011*Math.sin(i*.8),v-shift*(i===12?.064:.088)];
    });
    const parts=36,lines=[];
    for(let i=0;i<12;i++)for(let j=0;j<parts;j++){
      const t=j/parts,a=control[max(0,i-1)],b=control[i],c=control[i+1],d=control[min(12,i+2)];
      const p=b.map((val,k)=>val+.5*t*((c[k]-a[k])+t*((2*a[k]-5*val+4*c[k]-d[k])+t*(-a[k]+3*val-3*c[k]+d[k]))));
      const len=Math.hypot(c[0]-b[0],c[1]-b[1]);
      const bend=sin(t*pi)**2;
      p[0]+=len*bend*(.12*cos(i*1.9+t*2.1)+.112*sin(i+t*5));
      p[1]+=len*bend*(.083*sin(i*2.6+t*2.7)+.072*cos(i*2+t*5.2));
      lines.push(world(...p));
    }
    lines.push(world(...control[12]));
    return {control,lines,parts};
  }
  let web=null,h=1,w=1,dpr=1,view=[0,0,0,1,0,0];
  let time=2,focus=2,alt,raf=0,last=0,dirty=true,travelHold=0;
  let dx=0,dy=0,cx=0,cy=0,land,hits=[];
  function loaded(){
    if(disposed||!picture.naturalWidth||!relief.naturalWidth)return;
    try{web=terrain(canvas,picture,relief)}catch{web=null}
    scene.dataset.renderer=web?'webgl':'canvas';
    canvas.hidden=!web;dirty=true;request();
  }
  sky.src=pictureURL;
  picture.onload=relief.onload=loaded;picture.src=pictureURL;relief.src=reliefURL;
  canvas.addEventListener('webglcontextlost',e=>{
    if(disposed)return;
    e.preventDefault();web=null;canvas.hidden=true;scene.dataset.renderer='canvas';dirty=true;request()
  },options);
  canvas.addEventListener('webglcontextrestored',loaded,options);
  const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
  ro?.observe(scene);
  if(!ro)window.addEventListener('resize',resize,options);
  document.addEventListener('visibilitychange',()=>{last=0;if(!document.hidden)request()},options);
  scene.parentElement.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||!motion||!visible)return;
    const r=scene.getBoundingClientRect();
    dx=2*clamp((e.clientX-r.left)/r.width)-1;dy=2*clamp((e.clientY-r.top)/r.height)-1;request();
  },options);
  function resize(){
    if(!active||!scene.clientWidth)return;
    w=scene.clientWidth;h=scene.clientHeight;
    dpr=min(devicePixelRatio||1,2,2300/w);
    Atmosphere.resize(w,h,dpr);
    for(const c of [layer,canvas,trail]){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
    ink.setTransform(dpr,0,0,dpr,0,0);ctx.setTransform(dpr,0,0,dpr,0,0);dirty=true;request();
  }
  function projection([x,y,z]){
    const s=F*view[3]/(z-view[2]);
    return [(1+(x-view[0])*s/film+view[4])*w*.5,(1-(y-view[1])*s-view[5])*h*.5];
  }
  function glow(x,y,r,c='255,116,5',a=1,flat=1){
    ctx.save();ctx.translate(x,y);ctx.scale(1,flat);
    const f=ctx.createRadialGradient(0,0,0,0,0,r);
    f.addColorStop(0,`rgba(${c},${a})`);f.addColorStop(.26,`rgba(${c},${a*.5})`);f.addColorStop(1,`rgba(${c},0)`);
    ctx.fillStyle=f;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
  }
  function stroke(path,l,color){
    ctx.lineWidth=l;ctx.strokeStyle=color;ctx.stroke(path);
  }
  function drawPath(pts,ghost,scale){
    const line=new Path2D();pts.forEach(([x,y],i)=>i?line.lineTo(x,y):line.moveTo(x,y));
    const alpha=ghost?'210,223,254':'255,105,0';
    ctx.lineJoin='round';ctx.lineCap='round';
    const weight=scale*(ghost?.72:1);
    for(const [b,a] of [[34,.028],[24,.046],[15,.077],[10,.115],[6,.21],[4,.45]]){
      stroke(line,b*weight,`rgba(${alpha},${a*(ghost?.48:1)})`);
    }
    stroke(line,2.55*weight,ghost?'#bdc7da':'#ff8808');stroke(line,1.35*weight,ghost?'#fff':'#fff6b0');
    if(!ghost){
      for(let i=1;i<pts.length;i+=7)glow(...pts[i],30*weight,'255,93,0',.092,.66);
    }
  }
  function arc3d(base,xAxis,yAxis){
    const p=new Path2D();
    for(let i=0;i<=90;i++){
      const t=i*2*pi/90;
      const pt=projection(base.map((v,k)=>v+xAxis[k]*cos(t)+yAxis[k]*sin(t)));
      if(i===0)p.moveTo(...pt);else p.lineTo(...pt);
    }
    p.closePath();return p;
  }
  function gate(pos,scale,tm){
    const [x,y]=projection(pos);
    const safeTop=h*.048;
    const pixels=clamp((y-safeTop)*.44,h*.027,h*.068);
    const radius=pixels*2*(pos[2]-view[2])/(F*h*view[3]);
    const center=[pos[0],pos[1]+radius,pos[2]];
    const oval=arc3d(center,[radius*.8,0,radius*.92],[radius*.09,radius,0]);
    glow(x,y,57*scale,'255,141,25',.79,.44);
    for(const [s,opacity] of [[35,.035],[21,.058],[14,.071],[9,.093],[6,.23],[4,.36]])
      stroke(oval,s*scale,`rgba(255,115,0,${opacity})`);
    stroke(oval,2.7*scale,'#ff9b24');stroke(oval,1.35*scale,'#fff3bb');
    const hi=projection(center);glow(hi[0],hi[1],54*scale,'255,152,56',.17+.05*sin(tm*2),1.6);
    const inner=arc3d(center,[radius*.752,0,radius*.867],[radius*.083,radius*.953,0]);
    stroke(inner,.65*scale,'#ffd391');
  }
  function draw(t){
    raf=0;
    if(!active||!visible||document.hidden||!w||!primary)return;
    if(!dirty&&motion&&t-last<30){request();return}
    const diff=clamp(t-last,1,64);last=t;
    const smooth=!motion?1:1-Math.exp(-diff/165);
    const frameTime=motion?Math.min(.095,diff/1000):0;
    const moving=Math.abs(time-focus)>.001||Math.abs(cx-dx)+Math.abs(cy-dy)>.005;
    const changed=moving||dirty;
    if(changed){
      time=mix(time,focus,smooth);cx=mix(cx,dx,smooth*.64);cy=mix(cy,dy,smooth*.64);
      if(Math.abs(focus-time)<.001)time=focus;
      const pos=(time-2)/10,travel=motion?pos:travelHold;if(motion)travelHold=pos;
      // Travelling avec compensation de cadrage pour maintenir les deux extrémités visibles.
      view=web?[cx*.113+travel*.49,-cy*.071+.12*travel,travel*.47,1.025+travel*.048,cx*.013+.016*travel,-cy*.008+.002*travel]:[0,0,0,1,0,0];
      land=primary.lines.map(projection);alt=secondary?.lines.map(projection);
      hits=primary.stops.map(p=>projection(primary.lines[Math.round(p*primary.parts)]));dirty=false;
    }
    const turning=Season.step(frameTime);
    Atmosphere.frame(frameTime,motion,(u,v)=>projection(world(u,v)));
    if(web&&(changed||turning||motion))web.paint(view,primary.control[Math.round(focus)]);
    const tm=Atmosphere.time,scale=clamp(min(w/1340,h/770),.69,1.5);
    if(changed){
      const live=ctx;ctx=ink;
      ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';
      if(alt)drawPath(alt,true,scale);
      drawPath(land,false,scale);ctx.restore();ctx=live;
    }
    ctx.clearRect(0,0,w,h);ctx.save();ctx.globalCompositeOperation='lighter';
    ctx.drawImage(trail,0,0,w,h);
    const point=primary.lines[Math.round(time*primary.parts)];
    const [x,y]=projection(point);
    const stop=primary.lines.at(-1);
    gate(stop,scale,tm);
    for(let i=0;i<hits.length;i++){
      const [px,py]=hits[i];
      if(primary.stops[i]!==focus){glow(px,py,9*scale,'255,147,28',.62);ctx.fillStyle='#fff8d5';ctx.beginPath();ctx.arc(px,py,1.6*scale,0,pi*2);ctx.fill()}
    }
    for(let i=0;i<4;i++){
      const f=(tm*.065+i/4)%1,at=Math.floor(f*(land.length-1));
      glow(...land[at],11*scale,'255,149,0',.72);
      glow(...land[at],4*scale,'255,212,123',.95);
    }
    Atmosphere.fire(ctx,land,[x,y],scale);
    glow(x,y,56*scale,'255,119,0',.78,.65);
    const rad=point[2]*scale*2*39/(F*h);
    for(let i=0;i<3;i++){
      const p=(i+tm*.52)%3/3,r=rad*(.33+p*.9);
      stroke(arc3d(point,[r,0,0],[0,r*.35,r*.84]),1.15*scale,`rgba(255,172,54,${1-p*.86})`);
    }
    glow(x,y,16*scale,'255,174,32',.93);
    ctx.beginPath();ctx.arc(x,y,4.6*scale,0,pi*2);ctx.fillStyle='#fff8db';ctx.fill();
    ctx.restore();
    if(motion&&visible&&!document.hidden)request();
  }
  function request(){if(active&&visible&&!raf&&!document.hidden)raf=requestAnimationFrame(draw)}
  function update({months,index,animate}){
    const row=months[index];if(!row||disposed)return;
    const stops=months.map((_,i)=>months.length===1?4:2+i*10/(months.length-1));
    focus=stops[index];motion=animate;
    if(!previousKey||!motion)time=focus;
    previousKey=row.key;
    if(!motion){dx=cx;dy=cy}
    const values=months.flatMap(m=>m.curve);
    const reference=months.flatMap(m=>m.original);
    primary=route(values,reference);primary.stops=stops;
    secondary=months.some(m=>m.changed)?route(reference,values):null;
    Season.go(row,motion);dirty=true;
    if(!ro||w===1)resize();
    request();
  }
  function setVisible(v){
    visible=v;last=0;
    voice?.hush(!v);
    if(!v){cancelAnimationFrame(raf);raf=0}else{resize();request()}
  }
  function dispose(){
    disposed=true;active=false;listeners.abort();ro?.disconnect();cancelAnimationFrame(raf);
    picture.onload=relief.onload=null;web?.free();web=null;Season.stop();voice?.dispose();voice=null;
    for(const el of [layer,clouds,canvas,trail])el.width=el.height=1;
  }
  // The sound engine is downloaded only when someone asks to hear it.
  async function toggleSound(){
    if(!voice){
      const {makeSound}=await import("./sound.js");
      if(disposed)return false;
      voice??=makeSound();
    }
    return voice.toggle(...Season.now);
  }
  return {update,setVisible,dispose,toggleSound};
}
