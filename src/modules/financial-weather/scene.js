// Panorama generated with ChatGPT (OpenAI) on 2026-12-26.
import pictureURL from "./ridge.webp";
import { makeAtmosphere } from "./clouds.js";

// Each mounted scene owns its clock, observers, scratch textures and GPU resources.
export function mount(scene){
  const [canvas,clouds,layer]=scene.querySelectorAll("canvas");
  const Atmosphere=makeAtmosphere(clouds);
  const sky=scene.querySelector("img");
  const listeners=new AbortController();
  const options={signal:listeners.signal};
  let visible=true,active=true,motion=false,disposed=false,primary,secondary;
  const trail=document.createElement("canvas"),ink=trail.getContext("2d");
  let ctx=layer.getContext("2d");
  const picture=new Image();
  let previousKey;

  const pi=Math.PI,sin=Math.sin,cos=Math.cos,min=Math.min,max=Math.max;
  const clamp=(v,a=0,b=1)=>max(a,min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
  const film=1672/941,F=1.83;
  const g=t=>Math.exp(-t*t);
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
    void main(){
      vec3 p=aPoint-vec3(camera.xy,camera.z);
      float z=p.z;
      vec2 q=vec2(1.83/1.776833156*p.x,1.83*p.y)*camera.w+z*shift;
      gl_Position=vec4(q,1.021*z-0.64,z);
      uv=aUV;
    }`;
  const shaderF=`
    precision mediump float;
    varying vec2 uv;
    uniform sampler2D terrain;
    uniform vec2 beacon;
    uniform float gain;
    void main(){
      vec3 c=texture2D(terrain,clamp(uv,.0001,.9999)).rgb;
      vec2 dist=(uv-beacon)*vec2(1.77,1.);
      float reflectance=.3+1.9*dot(c,vec3(.22,.66,.12));
      c+=vec3(1.,.37,.04)*reflectance*gain*exp(-dot(dist,dist)*151.);
      gl_FragColor=vec4(c,1.);
    }`;
  function terrain(canvas,img){
    const gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power',preserveDrawingBuffer:true});
    if(!gl)return null;
    function shader(type,src){
      const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;
    }
    const program=gl.createProgram();
    gl.attachShader(program,shader(gl.VERTEX_SHADER,shaderV));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,shaderF));gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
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
    for(const [key,size,offset] of [['aPoint',3,0],['aUV',2,12]]){
      const a=gl.getAttribLocation(program,key);gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,size,gl.FLOAT,false,20,offset);
    }
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    const uniform=k=>gl.getUniformLocation(program,k);
    const cam=uniform('camera'),shift=uniform('shift'),beacon=uniform('beacon'),gain=uniform('gain');
    gl.enable(gl.DEPTH_TEST);gl.clearColor(.012,.011,.01,1);
    return {paint(view,center){
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.uniform4fv(cam,view.slice(0,4));gl.uniform2fv(shift,view.slice(4));
      gl.uniform2fv(beacon,center);gl.uniform1f(gain,.16);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    },free(){
      gl.deleteTexture(tex);gl.deleteBuffer(buffer);gl.deleteBuffer(faces);
      for(const s of gl.getAttachedShaders(program)||[])gl.deleteShader(s);
      gl.deleteProgram(program);
    }};
  }
  // The route is the projected balance. It passes through the start, high, low and close of each
  // month, in the order they happen; between them it winds like a trail.
  // Zero is always in range, so a small variation never looks like a collapse.
  // Heights compare days of this forecast only; they are not a currency axis.
  function route(curves,reference){
    const all=[0,...curves.flat(),...reference.flat()],lo=min(...all),span=max(...all)-lo||1;
    const days=curves.flat().length-1||1,count=curves.length*4-1,pts=[],lows=[];
    // Beside the text on a wide scene, across the whole picture on a narrow one.
    const left=w>640?.44:.07,right=w>640?.86:.88,floor=w>640?.84:.78;
    let from=0;
    for(const c of curves){
      const low=c.indexOf(min(...c)),keys=[0,c.indexOf(max(...c)),low,c.length-1].sort((a,b)=>a-b);
      lows.push(pts.length+keys.indexOf(low));
      for(const day of keys){
        // Half calendar, half even spacing: two close days stay a slope, not a wall.
        const x=((from+day)/days+pts.length/count)/2;
        pts.push([mix(left,right,x),mix(floor,.36,(c[day]-lo)/span)]);
      }
      from+=c.length;
    }
    const at=f=>{
      const x=clamp(f/12)*count,i=min(count-1,Math.floor(x)),t=x-i,a=pts[i],b=pts[i+1];
      const e=t*t*(3-2*t),bend=sin(t*pi)**2,dx=b[0]-a[0],dy=b[1]-a[1];
      // The bends vanish at each point and stay smaller than the slope itself.
      return [mix(a[0],b[0],t)+bend*dx*.16*sin(i*1.9+t*5),mix(a[1],b[1],e)+bend*dy*.07*cos(i*2.6+t*7)];
    };
    const parts=48,lines=[];
    for(let i=0;i<=12*parts;i++)lines.push(world(...at(i/parts)));
    return {at,lines,parts,stops:lows.map(k=>k*12/count)};
  }
  let web=null,h=1,w=1,dpr=1,view=[0,0,0,1,0,0];
  let time=2,focus=2,alt,raf=0,last=0,dirty=true,travelHold=0;
  let dx=0,dy=0,cx=0,cy=0,land,hits=[],shown,wide;
  function loaded(){
    if(disposed)return;
    try{web=terrain(canvas,picture)}catch{web=null}
    scene.dataset.renderer=web?'webgl':'canvas';
    canvas.hidden=!web;dirty=true;request();
  }
  sky.src=pictureURL;
  picture.onload=loaded;picture.src=pictureURL;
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
    if(shown&&wide!==w>640)plot();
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
      const pos=clamp((time-2)/10),travel=motion?pos:travelHold;if(motion)travelHold=pos;
      // Travelling avec compensation de cadrage pour maintenir les deux extrémités visibles.
      view=web?[cx*.113+travel*.49,-cy*.071+.12*travel,travel*.47,1.025+travel*.048,cx*.013+.016*travel,-cy*.008+.002*travel]:[0,0,0,1,0,0];
      if(web)web.paint(view,primary.at(focus));
      land=primary.lines.map(projection);alt=secondary?.lines.map(projection);
      hits=primary.stops.map(p=>projection(primary.lines[Math.round(p*primary.parts)]));dirty=false;
    }
    Atmosphere.frame(frameTime,motion,(u,v)=>projection(world(u,v)));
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
  function plot(){
    const {months,index}=shown;wide=w>640;
    const curves=months.map(m=>m.curve),reference=months.map(m=>m.original);
    // The flame of each month burns on its lowest day.
    primary=route(curves,reference);
    focus=primary.stops[index];
    secondary=months.some(m=>m.changed)?route(reference,curves):null;dirty=true;
  }
  function update({months,index,animate}){
    const row=months[index];if(!row||disposed)return;
    shown={months,index};motion=animate;plot();
    if(!previousKey||!motion)time=focus;
    previousKey=row.key;
    if(!motion){dx=cx;dy=cy}
    Atmosphere.forecast(row);dirty=true;
    if(!ro||w===1)resize();
    request();
  }
  function setVisible(v){
    visible=v;last=0;
    if(!v){cancelAnimationFrame(raf);raf=0}else{resize();request()}
  }
  function dispose(){
    disposed=true;active=false;listeners.abort();ro?.disconnect();cancelAnimationFrame(raf);
    picture.onload=null;web?.free();web=null;
    for(const el of [layer,clouds,canvas,trail])el.width=el.height=1;
  }
  return {update,setVisible,dispose};
}
