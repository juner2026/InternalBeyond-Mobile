// Shared by the splash worker and WebViews without transferable canvases.
function mareeStage(notify){
  'use strict';
  const {sin,cos,atan,PI}=Math;
  const limit=x=>Math.max(0,Math.min(1,x));
  function ease(a,b,t){const x=limit((t-a)/(b-a));return x*x*(3-2*x);}
  let cv,gl,ctx,program,uniform,quad,grid,gridSize;
  let raf=0,hidden=false,loaded=false,night,freeze,ready,waiting=false,idle,clock,drift,last,cut;
  let width,height,density,quality=1,samples=0,elapsed=0;
  const textures={},wakes=new Float32Array(20);
  let fence, handoff;

  // This surface contains only the moving details. The lens never runs here.
  const vertex=`
  attribute vec2 corner;
  uniform vec4 rect, tile;
  uniform vec2 spin;
  uniform float time;
  uniform bool water;
  uniform vec4 wakes[5];
  varying highp vec2 uv;
  varying mediump float gleam;
  void main(){
    vec2 p=rect.xy+mat2(spin.x,spin.y,-spin.y,spin.x)*((corner-.5)*rect.zw);
    uv=tile.xy+corner*tile.zw;
    gleam=0.;
    if(water){
      float depth=corner.y, x=p.x, y=p.y-524.;
      float s=sin(y*.217+x*.031+time*1.84), b=sin(y*.114-x*.046-time*1.29);
      float c=cos(y*.34+x*.024+s*.6-time*1.46);
      vec2 drift=vec2(1.6*s+1.1*b+.55*c,.74*b+.43*c+.44*s)*(.61+depth);
      gleam=(s+b+c)*.011;
      for(int i=0;i<5;i++){
        vec4 w=wakes[i];
        if(w.w<=0.)continue;
        vec2 delta=(p-w.xy)*vec2(1.,2.35-.75*depth);
        float d=length(delta), t=w.z;
        float a=d-143.*t+2.6*s+1.7*b;
        float u=a/(18.+22.*t);
        float weight=w.w*(1.-t)*(1.-t)/(1.+u*u);
        float crest=sin(.154*a+.32*c);
        drift+=weight*(delta/(4.+d))*vec2(15.,7.5)*(crest+.46);
        gleam+=weight*(.105*cos(.154*a)+.045*c-.065*crest);
      }
      float bank=smoothstep(0.,7.,y);
      uv+=drift*bank/vec2(420.,356.);
      gleam*=bank;
    }
    gl_Position=vec4((p/vec2(210.,440.)-1.)*vec2(1.,-1.),0.,1.);
  }`;
  const fragment=`
  precision highp float;
  uniform sampler2D image;
  uniform vec3 nextCel;
  uniform float opacity;
  varying highp vec2 uv;
  varying mediump float gleam;
  void main(){
    vec4 col=texture2D(image,uv);
    if(nextCel.z>0.)col=mix(col,texture2D(image,uv+nextCel.xy),nextCel.z);
    col.rgb+=gleam;
    gl_FragColor=col*opacity;
  }`;
  function setup(){
    const opts={alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'high-performance'};
    gl=cv.getContext('webgl2',opts)||cv.getContext('webgl',opts);
    if(!gl){ctx=cv.getContext('2d');return;}
    cv.addEventListener('webglcontextlost',()=>notify('lost'));
    program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
      const sh=gl.createShader(kind);gl.shaderSource(sh,source);gl.compileShader(sh);
      gl.attachShader(program,sh);gl.deleteShader(sh);
    }
    gl.bindAttribLocation(program,0,'corner');gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    uniform={};
    for(const key of ['rect','tile','spin','time','water','wakes','nextCel','opacity'])uniform[key]=gl.getUniformLocation(program,key);
    function mesh(vertices){
      const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
      gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.STATIC_DRAW);return buffer;
    }
    quad=mesh([0,0,1,0,0,1,1,1]);
    const verts=[],cols=48,rows=80;
    for(let y=0;y<rows;y++){
      if(y)verts.push(0,y/rows);
      for(let x=0;x<=cols;x++)verts.push(x/cols,y/rows,x/cols,(y+1)/rows);
      if(y+1<rows)verts.push(1,(y+1)/rows);
    }
    grid=mesh(verts);gridSize=verts.length/2;
    gl.enableVertexAttribArray(0);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  async function load(key,url){
    if(!url)return;
    const file=await (await fetch(url)).blob();
    const image=await createImageBitmap(file,{premultiplyAlpha:'premultiply'});
    if(!gl){textures[key]?.close();textures[key]=image;return;}
    const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
    if(textures[key])gl.deleteTexture(textures[key].tex);
    textures[key]={tex,width:image.width,height:image.height};image.close();
  }
  function resize(){
    // Match the 2.5x reflection plate; keep the moving layer at 2x on dense phones under load.
    const scale=Math.min(density,gl?2.5*quality:2,Math.max(1,1050/width),Math.max(1,2200/height));
    const w=Math.round(width*scale),h=Math.round(height*scale);
    if(cv.width===w&&cv.height===h)return;
    cv.width=w;cv.height=h;
    if(gl)gl.viewport(0,0,cv.width,cv.height);
  }
  function draw(img,sx,sy,sw,sh,x,y,w,h,angle=0,opacity=1,water=false,blend=0,dx=0,dy=0){
    if(opacity<=0)return;
    if(gl){
      gl.bindBuffer(gl.ARRAY_BUFFER,water?grid:quad);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.bindTexture(gl.TEXTURE_2D,img.tex);
      gl.uniform4f(uniform.rect,x,y,w,h);
      gl.uniform4f(uniform.tile,sx/img.width,sy/img.height,sw/img.width,sh/img.height);
      gl.uniform2f(uniform.spin,cos(angle),sin(angle));
      gl.uniform1f(uniform.opacity,opacity);
      gl.uniform3f(uniform.nextCel,dx/img.width,dy/img.height,blend);
      gl.uniform1i(uniform.water,water?1:0);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,water?gridSize:4);
      return;
    }
    // Canvas2D fallback bends short strips of the same reflection.
    ctx.save();ctx.globalAlpha=opacity;
    ctx.translate(x,y);ctx.rotate(angle);if(w<0){ctx.scale(-1,1);w=-w;}
    if(water){
      ctx.beginPath();ctx.rect(-210,-178,420,356);ctx.clip();
      for(let j=0;j<356;j+=5){
        const shift=sin(clock*1.6+j*.13)*2,off=sin(clock+j*.17)*1.6;
        ctx.drawImage(img,0,sy+j*2.5,sw,14,-214+shift,j-178,428,5.6);
        if(wakes[3]>0){
          const py=j+524-wakes[1],k=Math.max(0,1-Math.abs(py)/42)*(1-wakes[2]);
          if(k>0)ctx.drawImage(img,wakes[0]*2.5-135,sy+j*2.5+off*k*9,270,14,wakes[0]-264+off*6*k,j-178,108,5.6);
        }
      }
    }else ctx.drawImage(img,sx,sy,sw,sh,-w/2,-h/2,w,h);
    ctx.restore();
  }

  const shoal=[
    [78,286, 1,.74,16,-.46,108], [313,584,-1,.84,21,.18,0],
    [120,670,1,.71,17,-.48,0], [338,370,-1,.89,17,.46,0],
    [312,209,-1,1,21,-.43,199], [90,458,1,1.1,17,.31,0]
  ];
  function fish(img,x,y,k,dir,angle,phase){
    if(x+130*k<0||x-130*k>420||y+120*k<0||y-120*k>880)return;
    const f=48*(phase-Math.floor(phase)),n=Math.floor(f),next=(n+1)%48;
    const u=(n%8)*412,v=(n>>3)*312;
    draw(img,u,v,412,312,x,y,dir*k*206,k*156,angle*dir,1,false,f-n,(next%8)*412-u,(next>>3)*312-v);
  }
  function swim(exit){
    const t=drift-3.7;
    for(let i=0;i<shoal.length;i++){
      const [anchor,lane,dir,size,speed,slope,approach]=shoal[i];
      const lead=1-ease(.26+i*.15,2.86+i*.08,clock);
      const stride=t*speed+5.3*(cos(i*2)-cos(t*1.4+i*2)),bend=stride/57;
      let x=anchor+dir*(stride-approach*lead);
      if(!lead)x=((x+149)%718+718)%718-149;
      const away=lane<430?-1:1,rush=limit((exit-(night?.04:0)-.012*i)/.92);
      const dash=rush*rush,arc=sin(PI*rush);
      x+=dir*836*dash;
      const y=lane+sin(bend)*slope*55+sin(i*2.11+bend*.65)*8+away*(53*arc+90*dash);
      const pitch=atan(slope*cos(bend)+.09*cos(i*2.11+bend*.65))+away*.65*arc;
      const scale=size*(1+.058*sin(i*2.11+t*.66)+.67*rush);
      fish(i<2?textures.pearl:textures.red,x,y,scale,dir,pitch,drift*(.57+.031*i)+i*.279-.4*lead+dash*1.12);
    }
    if(clock<2){
      const dx=154*clock+53*clock*clock;
      fish(textures.red,144+dx,263-.45*dx+.00062*dx*dx,1.44-.13*clock,1,atan(-.45+.00124*dx),.18+.85*clock);
    }
  }
  function paint(exit){
    if(gl){
      gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(uniform.time,clock%4096);gl.uniform4fv(uniform.wakes,wakes);
    }else{
      ctx.setTransform(cv.width/420,0,0,cv.height/880,0,0);ctx.clearRect(0,0,420,880);
    }
    const {water,light}=textures,q=clock%9;
    const echo=night?ease(4.15,5.45,q)*(1-ease(6.2,7.45,q)):0;
    const pulse=ease(0,.26,exit)*(1-ease(.52,1,exit));
    draw(water,0,0,1050,890,210,702,420,356,0,1,true);
    draw(light,0,336,128,128,228,628,166,208,0,.14+.32*echo+.29*pulse);
    draw(light,0,0,480,320,210+36*sin(.33*clock),134,570,420,0,.22+.08*sin(clock*.4));
    draw(light,0,336,128,128,214,336,85,84,0,(.43+.14*sin(clock*2.1))*(1+(night?-1:.85)*pulse));
    draw(light,0,336,128,128,245,452,22,171,0,.68*(1-ease(.16,.78,exit)));
    swim(exit);
    if(gl?.fenceSync){fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();}
  }
  function next(){if(!hidden&&loaded&&!waiting&&!raf)raf=requestAnimationFrame(frame);}
  function frame(now){
    raf=0;
    const dt=last?Math.max(0,now-last)*.001:0;
    const exit=cut<0?0:(clock+dt-cut)/handoff;
    // The handle has turned and the surface has faded. Do not restart it
    // on visibility changes while the room moves past the camera.
    if(exit>=1){loaded=false;return;}
    // As in IB, submit at most one frame. Keep elapsed time on a skipped
    // frame, but never queue another rendering of an old touch position.
    if(fence){
      if(gl.getSyncParameter(fence,gl.SYNC_STATUS)!==gl.SIGNALED){next();return;}
      gl.deleteSync(fence);fence=null;
    }
    // Keep frame zero until the page uncovers it, even across visibility changes.
    if(!ready){ready=waiting=true;notify('ready');return;}
    last=now;
    if(gl&&!freeze&&cut<0&&!wakes[3]&&dt>0&&quality>.8){
      elapsed+=dt;
      if(++samples===24){
        if(elapsed>24*.026){quality=Math.max(.8,quality*.86);resize();}
        elapsed=samples=0;
      }
    }
    clock+=dt;
    for(let i=0;i<wakes.length;i+=4)if(wakes[i+3]&&(wakes[i+2]+=dt)>=1)wakes[i+3]=0;
    const q=clock%9,hush=night?ease(4.01,4.75,q)*(1-ease(6.32,7.07,q)):0;
    drift+=dt*(1-.63*hush);
    if(!idle&&clock>=2.72&&cut<0){idle=true;notify('idle');}
    if(!freeze){paint(exit);next();}
  }
  return async function receive(m){
    if(m.type==='load'){
      loaded=false;cancelAnimationFrame(raf);raf=0;
      if(m.canvas){cv=m.canvas;freeze=m.freeze;hidden=m.hidden;setup();}
      night=m.night;
      if(fence){gl.deleteSync(fence);fence=null;}
      await Promise.all(Object.entries(m.art).map(([key,url])=>load(key,url)));
      clock=drift=freeze?3.7:0;cut=-1;ready=idle=false;
      wakes.fill(0);last=elapsed=samples=0;
      width=m.width;height=m.height;density=m.density;resize();loaded=true;
      paint(0);next();
    }else if(m.type==='play'){
      waiting=false;next();
    }else if(m.type==='wake'){
      wakes.copyWithin(4,0,16);
      wakes.set([m.x,m.y,0,m.power]);
    }else if(m.type==='enter'){
      cut=clock;handoff=m.handoff*.001;
    }else if(m.type==='size'){
      width=m.width;height=m.height;density=m.density;
      if(loaded&&cut<0){resize();if(freeze||waiting)paint(0);}
    }else if(m.type==='hide'){
      hidden=m.value;last=0;
      if(hidden){cancelAnimationFrame(raf);raf=0;}else next();
    }else if(m.type==='stop'){
      loaded=false;cancelAnimationFrame(raf);
      if(gl)gl.getExtension('WEBGL_lose_context')?.loseContext();
      else for(const image of Object.values(textures))image.close();
    }
  };
}

export default function play(sp,boot,close){
  const root=sp.shadowRoot, $=sel=>root.querySelector(sel);
  const dark=()=>document.documentElement.classList.contains('sp-dark');
  const reduced=matchMedia('(prefers-reduced-motion:reduce)');
  $('#ma-wait').insertAdjacentHTML('afterend',`<style>
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
button{background:none;padding:0;border:0;appearance:none;cursor:pointer}
img{display:block;user-select:none;-webkit-user-drag:none;pointer-events:none}
svg{display:block;overflow:visible}
/* Layout coordinates are relative to the 420 x 880 illustration. */
#maree{
  --ma-deep:#935064;--ma-steel:#c98694;--ma-edge:#f9ced0;--ma-snow:#fffdf3;
  --ma-red:#c51e43;--ma-shine:#fffae9;--ma-veil:#ffe5e3;--ma-door:#ffd0d2;
  --ma-window:#ffeddb;--ma-badge:#7c2b43;--ma-ink:#561228;
  --ma-accent:#ac1032;--ma-lit:#fffada;--ma-head:#ffefead9;--ma-foot:#ffe5e3;
  position:absolute;inset:var(--satR) var(--sar) var(--sab) var(--sal);max-width:min(56dvh,530px);margin:auto;z-index:20;isolation:isolate;touch-action:none;overflow:hidden;contain:layout paint;
}
#maree.noct{
  --ma-deep:#080922;--ma-steel:#394263;--ma-edge:#788fb9;--ma-snow:#c5deff;
  --ma-red:#fe143c;--ma-shine:#ff7970;--ma-veil:#110d22;--ma-door:#261023;
  --ma-window:#030311;--ma-badge:#280620;--ma-ink:#fff6e9;
  --ma-accent:#ff6e86;--ma-lit:#fb1239;--ma-head:#0a162ddd;--ma-foot:#05091c;
}
#maree[data-shot="loading"]{background:var(--p7-first)}
#maree.noct :is(.ma-day,#ma-moon,#ma-caption0),#maree:not(.noct) :is(.ma-night,#ma-sun,#ma-caption1){display:none}
#maree svg{position:absolute;stroke:none;fill:none;stroke-width:1;stroke-linecap:butt;stroke-linejoin:miter}
/* The doorway is at (214,452). Move the room once, keeping the original
   image layers and the moving water on separate compositor surfaces. */
#ma-camera,#ma-scene,.ma-plane,#ma-still,.ma-hinge,.ma-hinge img,#ma-copy,#ma-cue,#maree button{position:absolute;inset:0;width:100%;height:100%}
#ma-camera{transform-origin:50.95238% 51.36364%;will-change:transform;pointer-events:none}
img.ma-plane,.ma-hinge{will-change:transform}
.ma-casing{left:38.57143%;top:35.22727%;width:24.7619%;height:24.77273%}
.ma-well,.ma-door{left:43.33333%;top:43.181818%;width:15.238095%;height:16.363636%}
.ma-hinge{transform-origin:left center}
.ma-hinge .ma-lever{left:67.1875%;top:56.25%;width:25%;height:4.166667%;transform-origin:78.125% 50%}
.ma-hinge .ma-eye{left:26.5625%;top:22.22222%;width:46.875%;height:15.27778%}
#maree:is([data-shot="intro"],[data-shot="idle"]) .ma-eye{animation:ma-gaze 9s ease-in-out infinite}
@keyframes ma-gaze{
  0%,48%,75%,100%{transform:translateX(0) scaleY(1)}
  54%,58%{transform:translateX(-5%) scaleY(1)}
  59.5%,61%,64%,70%{transform:translateX(5%) scaleY(1)}
  62%{transform:translateX(5%) scaleY(0)}
}
#ma-still{left:-1.02857%;top:17.12273%;width:70.62857%;height:25.52727%;transform:rotate(-24deg)}
#maree:not([data-shot="loading"]) #ma-still,#maree[data-shot="loading"] #ma-scene{visibility:hidden}
#ma-copy{pointer-events:none;background:radial-gradient(ellipse 81% 21% at 14% 2%,var(--ma-head),transparent),linear-gradient(0deg,var(--ma-foot),transparent 19%)}
#ma-mark{left:6.9%;top:2.73%;width:58.1%;height:2.5%}
#ma-subtitle{left:7.14%;top:5.34%;width:52.38%;height:2.84%}
#ma-caption0,#ma-caption1{left:7.14%;top:87.05%;width:85.72%;height:4.32%}
#ma-hint{left:19.52%;top:91.8%;width:60.96%;height:2.5%}
#ma-cue:before{content:'';position:absolute;left:49.55%;top:85.16%;width:.9%;aspect-ratio:1;transform:rotate(45deg);background:var(--ma-accent);box-shadow:0 0 6px var(--ma-lit)}
#ma-moon,#ma-sun{left:85%;top:3.18%;width:10%;height:4.77%}
#maree[data-shot="loading"] :is(#ma-subtitle,#ma-cue){opacity:0}
#maree[data-shot="intro"] #ma-subtitle{animation:ma-rise 1.1s .5s ease-out both}
#maree[data-shot="intro"] #ma-cue{animation:ma-rise .9s 1.85s ease-out both}
#maree[data-shot="entering"] #ma-copy{opacity:0;transition:opacity .26s ease-out}
#maree button{touch-action:none}
#maree button:focus-visible{outline-offset:-4px;border-radius:0}
#maree #maree-phase{inset:2% 3.2% auto auto;width:13.8%;height:7.6%}
#maree button:disabled{cursor:default}
#maree button:active{transform:none}
@keyframes ma-rise{from{transform:translateY(7px);opacity:0}to{transform:none;opacity:1}}
@media(prefers-reduced-motion:reduce){#maree *{animation:none!important}}
</style>
  <section id="maree" aria-label="La Marée · 潮汐病房" data-shot="loading">
    <div id="ma-camera"><img class="ma-hall ma-plane ma-day" alt="" src="./assets/pulsation/maree/hall0.webp"><img class="ma-casing ma-plane ma-day" alt="" src="./assets/pulsation/maree/casing0.webp"><img class="ma-well ma-plane ma-day" alt="" src="./assets/pulsation/maree/well0.webp"><div class="ma-plane ma-door ma-day"><div class="ma-hinge"><img class="ma-leaf" alt="" src="./assets/pulsation/maree/leaf0.webp"><img class="ma-lever" alt="" src="./assets/pulsation/maree/lever0.webp"></div></div><img class="ma-hall ma-plane ma-night" alt="" src="./assets/pulsation/maree/hall1.webp"><img class="ma-casing ma-plane ma-night" alt="" src="./assets/pulsation/maree/casing1.webp"><img class="ma-well ma-plane ma-night" alt="" src="./assets/pulsation/maree/well1.webp"><div class="ma-plane ma-door ma-night"><div class="ma-hinge"><img class="ma-leaf" alt="" src="./assets/pulsation/maree/leaf1.webp"><img class="ma-lever" alt="" src="./assets/pulsation/maree/lever1.webp"><img class="ma-eye" alt="" src="./assets/pulsation/maree/eye1.webp"></div></div></div>
    <img id="ma-still" alt="" src="./assets/pulsation/maree/still.webp">
    <canvas id="ma-scene" aria-hidden="true"></canvas>
    <div id="ma-copy" aria-hidden="true">
      <svg id="ma-mark" viewBox="0 0 244 22" preserveAspectRatio="none"><g fill="var(--ma-ink)"><path d="M3.58 14.08Q3.58 14.41 3.63 14.58Q3.69 14.75 3.86 14.81Q4.04 14.86 4.39 14.86Q4.43 14.86 4.43 14.93Q4.43 15 4.39 15Q4.09 15 3.73 14.99Q3.37 14.98 2.94 14.98Q2.52 14.98 2.15 14.99Q1.78 15 1.48 15Q1.46 15 1.46 14.93Q1.46 14.86 1.49 14.86Q1.83 14.86 2.01 14.81Q2.19 14.75 2.26 14.58Q2.32 14.41 2.32 14.08V8.8Q2.32 8.47 2.26 8.3Q2.2 8.14 2.02 8.07Q1.83 8.01 1.48 8.01Q1.46 8.01 1.46 7.94Q1.46 7.88 1.48 7.88Q1.78 7.88 2.15 7.89Q2.52 7.91 2.94 7.91Q3.37 7.91 3.74 7.89Q4.11 7.88 4.39 7.88Q4.43 7.88 4.43 7.94Q4.43 8.01 4.39 8.01Q4.04 8.01 3.87 8.08Q3.7 8.15 3.64 8.32Q3.58 8.49 3.58 8.82ZM10.68 11.18 10.81 10.98Q11.59 10.98 12.17 11.23Q12.74 11.48 13.06 11.92Q13.38 12.35 13.38 12.94Q13.38 13.53 13.03 14.01Q12.69 14.49 12.1 14.77Q11.5 15.05 10.75 15.05Q10.44 15.05 9.97 15.01Q9.5 14.98 9.11 14.98Q8.7 14.98 8.33 14.99Q7.96 15 7.67 15Q7.63 15 7.63 14.93Q7.63 14.86 7.67 14.86Q7.99 14.86 8.17 14.81Q8.35 14.75 8.42 14.58Q8.49 14.41 8.49 14.08V8.8Q8.49 8.47 8.43 8.3Q8.36 8.14 8.18 8.07Q8 8.01 7.68 8.01Q7.66 8.01 7.66 7.94Q7.66 7.88 7.68 7.88Q7.97 7.88 8.34 7.89Q8.7 7.91 9.11 7.91Q9.44 7.91 9.8 7.88Q10.15 7.84 10.51 7.84Q11.2 7.84 11.68 8.01Q12.16 8.17 12.42 8.5Q12.68 8.82 12.68 9.31Q12.68 9.94 12.18 10.46Q11.68 10.97 10.68 11.18ZM10.34 8.09Q10.12 8.09 9.99 8.16Q9.86 8.22 9.8 8.38Q9.75 8.53 9.75 8.82V11.06L9.33 10.98Q9.71 10.99 9.95 10.99Q10.19 11 10.21 11Q10.83 11 11.14 10.54Q11.45 10.08 11.45 9.41Q11.45 8.98 11.32 8.69Q11.19 8.39 10.94 8.24Q10.7 8.09 10.34 8.09ZM10.56 14.76Q11.35 14.76 11.71 14.36Q12.06 13.95 12.06 13.21Q12.06 12.37 11.65 11.83Q11.24 11.3 10.35 11.3Q10.23 11.3 9.96 11.31Q9.69 11.32 9.38 11.37L9.75 11.24V14.08Q9.75 14.31 9.8 14.46Q9.86 14.62 10.03 14.69Q10.2 14.76 10.56 14.76Z"/><path d="M23 11H61" stroke="var(--ma-ink)" stroke-width=".75"/><path d="M55 11Q60 10.7 61 7Q61.6 10.7 66 11Q61.6 11.5 61 15Q60 11.6 55 11" fill="var(--ma-accent)"/><path d="M78.71 7.94Q79.06 7.94 79.43 7.98Q79.79 8.01 80.11 8.08Q80.43 8.16 80.67 8.27Q80.76 8.3 80.79 8.35Q80.81 8.4 80.82 8.52L80.97 10.02Q80.97 10.05 80.91 10.07Q80.85 10.08 80.83 10.03Q80.53 9.13 79.96 8.65Q79.39 8.16 78.56 8.16Q77.77 8.16 77.15 8.57Q76.54 8.97 76.19 9.72Q75.84 10.46 75.84 11.5Q75.84 12.26 76.05 12.89Q76.26 13.52 76.64 13.97Q77.02 14.42 77.53 14.67Q78.04 14.91 78.65 14.91Q79.47 14.91 79.99 14.48Q80.52 14.05 80.94 13.12Q80.96 13.09 81.01 13.1Q81.06 13.11 81.06 13.14L80.91 14.49Q80.9 14.62 80.87 14.66Q80.84 14.7 80.75 14.74Q80.21 14.95 79.68 15.04Q79.16 15.13 78.65 15.13Q77.46 15.13 76.53 14.68Q75.6 14.23 75.07 13.42Q74.54 12.61 74.54 11.56Q74.54 10.76 74.86 10.1Q75.17 9.43 75.74 8.95Q76.3 8.47 77.06 8.2Q77.82 7.94 78.71 7.94ZM90.06 8.98Q90.06 8.66 89.99 8.5Q89.93 8.33 89.73 8.26Q89.53 8.2 89.12 8.2Q89.09 8.2 89.09 8.13Q89.09 8.06 89.12 8.06Q89.41 8.06 89.77 8.08Q90.14 8.1 90.63 8.1Q91.02 8.1 91.41 8.08Q91.79 8.06 92.08 8.06Q92.11 8.06 92.11 8.13Q92.11 8.2 92.08 8.2Q91.7 8.2 91.51 8.26Q91.32 8.32 91.25 8.48Q91.19 8.64 91.19 8.96V14.1Q91.19 14.42 91.25 14.59Q91.32 14.76 91.51 14.81Q91.7 14.87 92.08 14.87Q92.11 14.87 92.11 14.93Q92.11 15 92.08 15Q91.79 15 91.41 14.99Q91.02 14.98 90.63 14.98Q90.14 14.98 89.77 14.99Q89.41 15 89.12 15Q89.09 15 89.09 14.93Q89.09 14.87 89.12 14.87Q89.53 14.87 89.73 14.81Q89.93 14.76 89.99 14.59Q90.06 14.42 90.06 14.1ZM85.74 11.54V11.24H90.57V11.54ZM85.21 14.1V8.96Q85.21 8.64 85.14 8.48Q85.08 8.32 84.89 8.26Q84.71 8.2 84.33 8.2Q84.3 8.2 84.3 8.13Q84.3 8.06 84.33 8.06Q84.62 8.06 84.98 8.08Q85.34 8.1 85.73 8.1Q86.22 8.1 86.6 8.08Q86.98 8.06 87.27 8.06Q87.3 8.06 87.3 8.13Q87.3 8.2 87.27 8.2Q86.88 8.2 86.68 8.26Q86.48 8.33 86.41 8.5Q86.34 8.66 86.34 8.98V14.1Q86.34 14.42 86.41 14.59Q86.48 14.76 86.68 14.81Q86.88 14.87 87.27 14.87Q87.3 14.87 87.3 14.93Q87.3 15 87.27 15Q86.96 15 86.59 14.99Q86.22 14.98 85.73 14.98Q85.34 14.98 84.97 14.99Q84.6 15 84.31 15Q84.29 15 84.29 14.93Q84.29 14.87 84.31 14.87Q84.7 14.87 84.89 14.81Q85.07 14.76 85.14 14.59Q85.21 14.42 85.21 14.1ZM96.79 12.36 96.94 12.07H100.09L100.17 12.36ZM102.76 14.87Q102.81 14.87 102.81 14.93Q102.81 15 102.76 15Q102.43 15 102.07 14.98Q101.72 14.96 101.39 14.96Q101.02 14.96 100.74 14.98Q100.47 15 100.13 15Q100.09 15 100.09 14.93Q100.09 14.87 100.13 14.87Q100.61 14.87 100.7 14.69Q100.79 14.51 100.52 13.97L98.23 9.38L98.72 8.54L96.52 13.46Q96.22 14.12 96.5 14.5Q96.79 14.87 97.43 14.87Q97.48 14.87 97.48 14.93Q97.48 15 97.43 15Q97.09 15 96.82 14.98Q96.54 14.96 96.12 14.96Q95.69 14.96 95.43 14.98Q95.18 15 94.81 15Q94.76 15 94.76 14.93Q94.76 14.87 94.81 14.87Q95.1 14.87 95.32 14.74Q95.54 14.62 95.75 14.29Q95.97 13.95 96.23 13.35L98.63 8.01Q98.64 7.97 98.73 7.97Q98.81 7.97 98.82 8.01L101.56 13.48Q101.83 14.01 102.02 14.31Q102.22 14.62 102.4 14.74Q102.57 14.87 102.76 14.87ZM106.46 13.63 106.57 8.32 106.88 8.34 106.76 13.63Q106.75 14.21 106.99 14.54Q107.23 14.87 107.7 14.87Q107.73 14.87 107.73 14.93Q107.73 15 107.7 15Q107.46 15 107.2 14.99Q106.95 14.98 106.63 14.98Q106.28 14.98 106 14.99Q105.72 15 105.48 15Q105.45 15 105.45 14.93Q105.45 14.87 105.48 14.87Q105.94 14.87 106.19 14.54Q106.45 14.21 106.46 13.63ZM114.36 14.87Q114.38 14.87 114.38 14.93Q114.38 15 114.36 15Q114.07 15 113.71 14.99Q113.35 14.98 112.96 14.98Q112.56 14.98 112.21 14.99Q111.86 15 111.58 15Q111.55 15 111.55 14.93Q111.55 14.87 111.58 14.87Q112.11 14.87 112.26 14.72Q112.41 14.58 112.38 14.1L112.14 9.09L112.67 8.27L109.82 14.92Q109.81 14.97 109.74 14.97Q109.67 14.97 109.64 14.92L106.59 8.98Q106.17 8.2 105.56 8.2Q105.52 8.2 105.52 8.13Q105.52 8.06 105.56 8.06Q105.78 8.06 106.02 8.07Q106.27 8.08 106.44 8.08Q106.71 8.08 106.91 8.07Q107.12 8.06 107.23 8.06Q107.38 8.06 107.47 8.17Q107.55 8.28 107.74 8.64L110.23 13.43L109.72 14.35L112.34 8.34Q112.4 8.19 112.48 8.13Q112.55 8.06 112.67 8.06Q112.77 8.06 112.89 8.07Q113.01 8.08 113.18 8.08Q113.52 8.08 113.76 8.07Q114 8.06 114.24 8.06Q114.27 8.06 114.27 8.13Q114.27 8.2 114.24 8.2Q113.72 8.2 113.48 8.4Q113.24 8.6 113.26 9.04L113.52 14.1Q113.54 14.42 113.6 14.59Q113.66 14.76 113.84 14.81Q114.01 14.87 114.36 14.87ZM120.41 11.27 120.53 11.08Q121.27 11.08 121.82 11.33Q122.37 11.57 122.67 12Q122.98 12.42 122.98 12.98Q122.98 13.56 122.65 14.03Q122.33 14.5 121.76 14.77Q121.19 15.04 120.48 15.04Q120.17 15.04 119.71 15.01Q119.25 14.98 118.87 14.98Q118.48 14.98 118.12 14.99Q117.77 15 117.48 15Q117.45 15 117.45 14.93Q117.45 14.87 117.48 14.87Q117.81 14.87 117.99 14.81Q118.17 14.76 118.24 14.59Q118.31 14.42 118.31 14.1V8.96Q118.31 8.64 118.25 8.48Q118.18 8.32 118 8.26Q117.82 8.2 117.5 8.2Q117.47 8.2 117.47 8.13Q117.47 8.06 117.5 8.06Q117.78 8.06 118.13 8.08Q118.48 8.1 118.87 8.1Q119.19 8.1 119.54 8.06Q119.89 8.03 120.23 8.03Q120.89 8.03 121.35 8.2Q121.81 8.36 122.06 8.68Q122.3 9 122.3 9.47Q122.3 10.08 121.82 10.58Q121.34 11.07 120.41 11.27ZM120.05 8.26Q119.83 8.26 119.7 8.32Q119.56 8.38 119.51 8.54Q119.46 8.69 119.46 8.98V11.16L119.06 11.08Q119.42 11.09 119.65 11.1Q119.89 11.1 119.91 11.1Q120.56 11.1 120.87 10.66Q121.18 10.21 121.18 9.56Q121.18 9.15 121.05 8.86Q120.92 8.56 120.67 8.41Q120.42 8.26 120.05 8.26ZM120.29 14.78Q121.07 14.78 121.42 14.38Q121.78 13.98 121.78 13.25Q121.78 12.43 121.36 11.91Q120.95 11.39 120.08 11.39Q119.94 11.39 119.67 11.39Q119.4 11.4 119.1 11.46L119.46 11.32V14.1Q119.46 14.33 119.51 14.48Q119.57 14.64 119.75 14.71Q119.93 14.78 120.29 14.78ZM131.88 15Q131.71 15 131.33 14.58Q130.95 14.16 130.42 13.37Q129.88 12.58 129.21 11.48L130.16 11.19Q131.06 12.54 131.69 13.34Q132.32 14.15 132.81 14.51Q133.3 14.87 133.75 14.87Q133.78 14.87 133.78 14.93Q133.78 15 133.75 15Q133.02 15 132.56 15Q132.09 15 131.88 15ZM129.42 8.03Q130.41 8.03 130.95 8.41Q131.48 8.78 131.48 9.45Q131.48 10.09 131.12 10.59Q130.76 11.1 130.19 11.37Q129.61 11.65 128.97 11.65Q128.83 11.65 128.67 11.65Q128.51 11.65 128.38 11.64V14.1Q128.38 14.42 128.44 14.59Q128.5 14.76 128.67 14.81Q128.85 14.87 129.2 14.87Q129.22 14.87 129.22 14.93Q129.22 15 129.2 15Q128.92 15 128.57 14.99Q128.22 14.98 127.8 14.98Q127.41 14.98 127.05 14.99Q126.69 15 126.41 15Q126.38 15 126.38 14.93Q126.38 14.87 126.41 14.87Q126.76 14.87 126.94 14.81Q127.11 14.76 127.18 14.59Q127.24 14.42 127.24 14.1V8.96Q127.24 8.64 127.18 8.48Q127.12 8.32 126.95 8.26Q126.78 8.2 126.42 8.2Q126.4 8.2 126.4 8.13Q126.4 8.06 126.42 8.06Q126.71 8.06 127.06 8.08Q127.41 8.1 127.8 8.1Q128.16 8.1 128.6 8.06Q129.05 8.03 129.42 8.03ZM130.32 9.85Q130.32 9.21 130.17 8.86Q130.03 8.51 129.78 8.38Q129.53 8.25 129.19 8.25Q128.76 8.25 128.57 8.41Q128.38 8.58 128.38 8.98V11.33Q128.54 11.35 128.72 11.37Q128.89 11.38 129.03 11.38Q129.73 11.38 130.02 11.01Q130.32 10.64 130.32 9.85ZM141.36 15H136.5Q136.47 15 136.47 14.93Q136.47 14.87 136.5 14.87Q136.86 14.87 137.03 14.81Q137.2 14.76 137.26 14.59Q137.32 14.42 137.32 14.1V8.96Q137.32 8.64 137.26 8.48Q137.2 8.32 137.03 8.26Q136.86 8.2 136.5 8.2Q136.47 8.2 136.47 8.13Q136.47 8.06 136.5 8.06H141.16Q141.27 8.06 141.27 8.16L141.29 9.62Q141.29 9.64 141.24 9.65Q141.18 9.66 141.16 9.63Q141.01 8.98 140.61 8.68Q140.2 8.37 139.55 8.37H139.15Q138.9 8.37 138.74 8.43Q138.59 8.49 138.52 8.63Q138.45 8.76 138.45 8.98V14.06Q138.45 14.28 138.51 14.43Q138.57 14.57 138.7 14.64Q138.82 14.7 139.03 14.7H139.5Q140.3 14.7 140.79 14.34Q141.28 13.98 141.5 13.26Q141.51 13.22 141.57 13.24Q141.64 13.25 141.64 13.28Q141.59 13.59 141.56 14.03Q141.53 14.46 141.53 14.83Q141.53 15 141.36 15ZM140.74 12.5Q140.74 12.04 140.41 11.79Q140.09 11.54 139.44 11.54H137.91V11.24H139.46Q140.09 11.24 140.41 11.02Q140.73 10.81 140.73 10.41Q140.73 10.38 140.79 10.38Q140.85 10.38 140.85 10.41Q140.85 10.77 140.84 10.97Q140.84 11.17 140.84 11.39Q140.84 11.66 140.85 11.93Q140.87 12.19 140.87 12.5Q140.87 12.53 140.8 12.53Q140.74 12.53 140.74 12.5ZM161.92 8.06Q161.95 8.06 161.95 8.13Q161.95 8.2 161.92 8.2Q161.52 8.2 161.17 8.52Q160.83 8.84 160.61 9.42L158.5 14.99Q158.49 15.03 158.38 15.03Q158.27 15.03 158.25 14.99L155.44 8.98Q155.25 8.59 155.05 8.39Q154.84 8.2 154.57 8.2Q154.54 8.2 154.54 8.13Q154.54 8.06 154.57 8.06Q154.71 8.06 154.8 8.07Q154.88 8.08 155.01 8.09Q155.15 8.1 155.4 8.1Q155.97 8.1 156.34 8.09Q156.7 8.08 156.93 8.07Q157.17 8.06 157.34 8.06Q157.38 8.06 157.38 8.13Q157.38 8.2 157.34 8.2Q156.88 8.2 156.72 8.44Q156.56 8.69 156.77 9.14L158.86 13.62L158.37 14.46L160.31 9.38Q160.5 8.86 160.33 8.53Q160.16 8.2 159.61 8.2Q159.57 8.2 159.57 8.13Q159.57 8.06 159.61 8.06Q159.92 8.06 160.2 8.08Q160.48 8.1 160.94 8.1Q161.25 8.1 161.45 8.08Q161.64 8.06 161.92 8.06ZM166.73 14.1Q166.73 14.42 166.79 14.59Q166.84 14.76 167.02 14.81Q167.19 14.87 167.55 14.87Q167.58 14.87 167.58 14.93Q167.58 15 167.55 15Q167.26 15 166.91 14.99Q166.56 14.98 166.14 14.98Q165.75 14.98 165.39 14.99Q165.03 15 164.74 15Q164.72 15 164.72 14.93Q164.72 14.87 164.75 14.87Q165.1 14.87 165.28 14.81Q165.46 14.76 165.52 14.59Q165.58 14.42 165.58 14.1V8.96Q165.58 8.64 165.52 8.48Q165.46 8.32 165.28 8.26Q165.1 8.2 164.74 8.2Q164.72 8.2 164.72 8.13Q164.72 8.06 164.74 8.06Q165.03 8.06 165.39 8.08Q165.75 8.1 166.14 8.1Q166.56 8.1 166.92 8.08Q167.27 8.06 167.55 8.06Q167.58 8.06 167.58 8.13Q167.58 8.2 167.55 8.2Q167.2 8.2 167.02 8.26Q166.85 8.33 166.79 8.5Q166.73 8.66 166.73 8.98ZM172.9 14.1Q172.9 14.42 172.96 14.59Q173.02 14.76 173.19 14.81Q173.36 14.87 173.72 14.87Q173.75 14.87 173.75 14.93Q173.75 15 173.72 15Q173.43 15 173.09 14.99Q172.74 14.98 172.32 14.98Q171.92 14.98 171.56 14.99Q171.21 15 170.92 15Q170.89 15 170.89 14.93Q170.89 14.87 170.92 14.87Q171.27 14.87 171.45 14.81Q171.63 14.76 171.69 14.59Q171.76 14.42 171.76 14.1V8.96Q171.76 8.64 171.7 8.48Q171.63 8.32 171.45 8.26Q171.27 8.2 170.92 8.2Q170.89 8.2 170.89 8.13Q170.89 8.06 170.92 8.06Q171.21 8.06 171.56 8.08Q171.92 8.1 172.32 8.1Q172.74 8.1 173.09 8.08Q173.44 8.06 173.72 8.06Q173.75 8.06 173.75 8.13Q173.75 8.2 173.72 8.2Q173.37 8.2 173.2 8.26Q173.02 8.33 172.96 8.5Q172.9 8.66 172.9 8.98Z"/></g></svg><svg id="ma-subtitle" viewBox="0 0 220 25" preserveAspectRatio="none"><g fill="var(--ma-ink)"><path d="M2.09 14.65Q2.21 14.65 2.26 14.62Q2.32 14.58 2.41 14.39Q2.48 14.24 2.54 14.12Q2.6 13.99 2.7 13.74Q2.81 13.48 3.02 12.97Q3.24 12.46 3.59 11.58Q3.95 10.69 4.51 9.3L4.76 9.36Q4.63 9.79 4.46 10.35Q4.3 10.9 4.12 11.48Q3.93 12.06 3.78 12.59Q3.63 13.12 3.52 13.51Q3.4 13.9 3.36 14.09Q3.29 14.36 3.24 14.65Q3.19 14.94 3.19 15.17Q3.2 15.47 3.3 15.81Q3.4 16.14 3.49 16.56Q3.58 16.97 3.55 17.52Q3.54 17.96 3.33 18.21Q3.12 18.46 2.77 18.46Q2.59 18.46 2.46 18.29Q2.34 18.12 2.31 17.79Q2.41 17.11 2.43 16.54Q2.44 15.97 2.38 15.59Q2.31 15.21 2.17 15.12Q2.03 15.03 1.88 14.99Q1.73 14.95 1.52 14.92V14.65Q1.52 14.65 1.75 14.65Q1.98 14.65 2.09 14.65ZM2.27 6.45Q3.02 6.57 3.46 6.79Q3.91 7.01 4.12 7.28Q4.34 7.55 4.36 7.79Q4.38 8.03 4.27 8.2Q4.16 8.37 3.94 8.41Q3.72 8.45 3.48 8.3Q3.38 7.99 3.16 7.67Q2.94 7.34 2.67 7.05Q2.4 6.76 2.15 6.54ZM1.52 9.4Q2.22 9.5 2.63 9.72Q3.04 9.93 3.24 10.18Q3.44 10.43 3.44 10.67Q3.45 10.9 3.33 11.07Q3.21 11.23 3 11.26Q2.79 11.28 2.55 11.13Q2.44 10.69 2.11 10.24Q1.77 9.79 1.41 9.51ZM5.27 11.73H8.19V12.09H5.27ZM5.3 13.46H8.2V13.82H5.3ZM4.46 8.2H7.8L8.36 7.4Q8.36 7.4 8.54 7.57Q8.72 7.73 8.97 7.95Q9.23 8.18 9.41 8.37Q9.36 8.58 9.08 8.58H4.56ZM3.86 15.41H7.85L8.41 14.6Q8.41 14.6 8.6 14.75Q8.78 14.91 9.03 15.14Q9.28 15.37 9.48 15.58Q9.42 15.79 9.14 15.79H3.96ZM10.13 7.34H12.53V7.72H10.13ZM10.13 10.21H12.53V10.59H10.13ZM10.13 13.16H12.5V13.54H10.13ZM12.06 7.34H11.93L12.41 6.75L13.58 7.63Q13.51 7.71 13.36 7.78Q13.21 7.86 13.03 7.89V17.12Q13.03 17.5 12.94 17.78Q12.86 18.05 12.56 18.23Q12.27 18.4 11.65 18.46Q11.62 18.23 11.57 18.04Q11.52 17.85 11.4 17.74Q11.28 17.62 11.05 17.54Q10.81 17.45 10.43 17.4V17.19Q10.43 17.19 10.61 17.2Q10.79 17.22 11.02 17.24Q11.26 17.26 11.47 17.27Q11.69 17.28 11.78 17.28Q11.95 17.28 12 17.22Q12.06 17.15 12.06 17.01ZM9.55 7.34V7.21V6.88L10.64 7.34H10.47V11.85Q10.47 12.74 10.4 13.65Q10.33 14.56 10.08 15.42Q9.83 16.29 9.31 17.07Q8.79 17.85 7.92 18.47L7.73 18.34Q8.55 17.47 8.93 16.44Q9.32 15.41 9.44 14.25Q9.55 13.09 9.55 11.85ZM6.29 6.42 7.68 6.55Q7.67 6.68 7.56 6.78Q7.46 6.87 7.24 6.89V10.21H6.29ZM6.29 13.5H7.24V18.19Q7.24 18.23 7.03 18.33Q6.82 18.43 6.45 18.43H6.29ZM4.84 10.01V9.59L5.79 10.01H8.3V10.39H5.73V14.02Q5.73 14.06 5.62 14.13Q5.51 14.2 5.34 14.26Q5.17 14.31 4.97 14.31H4.84ZM7.84 10.01H7.94L8.36 9.51L9.24 10.33Q9.17 10.4 9.04 10.47Q8.91 10.54 8.76 10.56V13.95Q8.74 13.99 8.51 14.1Q8.28 14.2 8.02 14.2H7.84ZM32.82 8.75H32.72L33.33 8.11L34.52 9.16Q34.45 9.25 34.31 9.29Q34.17 9.33 33.94 9.36Q33.41 11.18 32.67 12.63Q31.93 14.07 30.91 15.17Q29.89 16.27 28.5 17.09Q27.11 17.9 25.28 18.46L25.15 18.25Q26.72 17.54 27.94 16.67Q29.15 15.8 30.08 14.67Q31.01 13.54 31.69 12.07Q32.36 10.6 32.82 8.75ZM27.57 10.85Q28.55 11.07 29.18 11.4Q29.81 11.73 30.14 12.09Q30.46 12.46 30.55 12.79Q30.63 13.12 30.53 13.35Q30.42 13.59 30.19 13.65Q29.95 13.71 29.65 13.54Q29.48 13.08 29.12 12.6Q28.76 12.12 28.32 11.69Q27.87 11.27 27.45 10.97ZM23.39 6.55Q24.18 6.66 24.65 6.88Q25.13 7.1 25.36 7.39Q25.59 7.67 25.62 7.94Q25.66 8.2 25.53 8.39Q25.41 8.57 25.18 8.62Q24.95 8.66 24.67 8.49Q24.58 8.18 24.35 7.83Q24.12 7.48 23.84 7.18Q23.56 6.88 23.27 6.66ZM22.26 9.51Q23.02 9.58 23.49 9.78Q23.95 9.99 24.19 10.23Q24.42 10.48 24.46 10.74Q24.5 10.99 24.39 11.18Q24.28 11.36 24.07 11.41Q23.86 11.45 23.59 11.31Q23.48 11.01 23.25 10.69Q23.01 10.37 22.72 10.09Q22.43 9.82 22.15 9.63ZM22.97 14.69Q23.1 14.69 23.17 14.65Q23.23 14.61 23.34 14.41Q23.42 14.3 23.48 14.18Q23.55 14.07 23.65 13.88Q23.76 13.68 23.95 13.32Q24.14 12.96 24.45 12.36Q24.77 11.75 25.24 10.82Q25.72 9.89 26.42 8.56L26.64 8.62Q26.44 9.12 26.18 9.76Q25.92 10.39 25.64 11.06Q25.35 11.73 25.11 12.34Q24.87 12.95 24.69 13.4Q24.5 13.86 24.44 14.06Q24.33 14.36 24.26 14.68Q24.19 14.99 24.19 15.24Q24.19 15.46 24.25 15.69Q24.32 15.92 24.4 16.18Q24.48 16.44 24.54 16.76Q24.6 17.07 24.57 17.49Q24.56 17.94 24.33 18.19Q24.11 18.45 23.73 18.45Q23.53 18.45 23.4 18.28Q23.26 18.11 23.22 17.78Q23.32 17.1 23.33 16.54Q23.34 15.99 23.27 15.62Q23.19 15.25 23.04 15.16Q22.89 15.06 22.73 15.02Q22.58 14.98 22.36 14.96V14.69Q22.36 14.69 22.48 14.69Q22.6 14.69 22.75 14.69Q22.91 14.69 22.97 14.69ZM28.66 8.75H33.35V9.12H28.53ZM28.7 6.41 30.36 6.84Q30.32 6.96 30.22 7.02Q30.12 7.09 29.86 7.09Q29.6 7.84 29.19 8.66Q28.77 9.49 28.24 10.33Q27.71 11.16 27.04 11.92Q26.36 12.68 25.56 13.29L25.41 13.16Q26.02 12.46 26.55 11.62Q27.07 10.77 27.48 9.87Q27.9 8.96 28.2 8.07Q28.51 7.18 28.7 6.41ZM49.04 6.34Q49.75 6.41 50.17 6.6Q50.59 6.79 50.78 7.04Q50.97 7.29 50.97 7.52Q50.98 7.75 50.85 7.91Q50.72 8.07 50.49 8.11Q50.26 8.15 50 7.98Q49.88 7.59 49.55 7.15Q49.23 6.71 48.91 6.42ZM42.71 13.84Q42.94 13.71 43.34 13.42Q43.74 13.14 44.25 12.77Q44.77 12.4 45.31 12L45.4 12.13Q45.11 12.54 44.66 13.19Q44.21 13.85 43.61 14.61Q43.62 14.73 43.57 14.85Q43.51 14.98 43.42 15.04ZM43.15 8.74Q43.76 9.12 44.1 9.51Q44.44 9.91 44.58 10.27Q44.72 10.63 44.69 10.91Q44.67 11.19 44.52 11.35Q44.38 11.5 44.18 11.51Q43.99 11.52 43.78 11.32Q43.78 10.92 43.66 10.46Q43.55 10.01 43.37 9.58Q43.19 9.15 42.99 8.82ZM44.99 7.97V7.55L46.2 8.1H46.02V11.24Q46.02 11.95 45.97 12.72Q45.92 13.48 45.75 14.26Q45.58 15.04 45.26 15.8Q44.93 16.56 44.38 17.26Q43.84 17.95 43.02 18.54L42.85 18.4Q43.78 17.36 44.24 16.19Q44.71 15.02 44.85 13.76Q44.99 12.5 44.99 11.26V8.1ZM53.84 7.26Q53.84 7.26 53.96 7.36Q54.09 7.46 54.28 7.61Q54.47 7.76 54.67 7.94Q54.88 8.11 55.07 8.28Q55.02 8.49 54.71 8.49H45.57V8.1H53.18ZM51.11 9.93Q51.09 10.98 51.01 11.9Q50.93 12.81 50.65 13.61Q50.38 14.41 49.79 15.09Q49.2 15.76 48.18 16.31L48.01 16.1Q48.78 15.53 49.21 14.85Q49.63 14.18 49.81 13.4Q50 12.62 50.04 11.75Q50.09 10.89 50.09 9.93ZM53.05 11.96 53.53 11.37 54.73 12.26Q54.67 12.34 54.52 12.42Q54.37 12.49 54.18 12.53V17.16Q54.18 17.49 54.08 17.74Q53.98 17.99 53.68 18.14Q53.38 18.29 52.75 18.34Q52.72 18.15 52.67 17.99Q52.62 17.83 52.47 17.74Q52.34 17.65 52.11 17.56Q51.88 17.48 51.47 17.43V17.24Q51.47 17.24 51.65 17.26Q51.83 17.27 52.09 17.28Q52.34 17.3 52.58 17.31Q52.81 17.32 52.91 17.32Q53.08 17.32 53.13 17.26Q53.18 17.2 53.18 17.06V11.96ZM47.77 18.07Q47.77 18.13 47.65 18.21Q47.54 18.29 47.35 18.36Q47.16 18.42 46.95 18.42H46.79V11.96V11.49L47.85 11.96H53.59V12.36H47.77ZM53.68 9.09Q53.68 9.09 53.8 9.19Q53.93 9.29 54.12 9.44Q54.31 9.59 54.52 9.76Q54.73 9.93 54.9 10.1Q54.84 10.31 54.56 10.31H46.58L46.47 9.93H53.04ZM50.48 13.22Q51.43 13.61 51.94 14.05Q52.46 14.49 52.65 14.88Q52.84 15.28 52.79 15.56Q52.75 15.84 52.53 15.92Q52.32 16 52.05 15.8Q51.94 15.4 51.66 14.94Q51.37 14.48 51.01 14.06Q50.65 13.64 50.34 13.33ZM69.48 10.72Q70.16 10.81 70.57 11Q70.99 11.19 71.17 11.42Q71.35 11.65 71.36 11.87Q71.37 12.09 71.24 12.25Q71.12 12.41 70.9 12.44Q70.68 12.46 70.42 12.32Q70.29 11.94 69.97 11.52Q69.65 11.1 69.36 10.81ZM70.45 12.59Q70.38 13.26 70.27 13.92Q70.16 14.57 69.88 15.19Q69.6 15.81 69.07 16.39Q68.55 16.97 67.7 17.48Q66.85 17.99 65.58 18.43L65.44 18.24Q66.77 17.62 67.52 16.94Q68.27 16.26 68.63 15.54Q68.99 14.82 69.11 14.07Q69.22 13.33 69.24 12.59ZM72.96 14.23 73.54 13.65 74.63 14.56Q74.48 14.73 74.12 14.75Q74.01 16 73.76 16.84Q73.5 17.69 73.1 18Q72.83 18.19 72.45 18.27Q72.07 18.36 71.61 18.37Q71.61 18.15 71.56 17.97Q71.5 17.79 71.34 17.69Q71.18 17.56 70.8 17.46Q70.41 17.36 69.98 17.3L69.99 17.09Q70.29 17.11 70.69 17.14Q71.09 17.18 71.44 17.2Q71.8 17.22 71.94 17.22Q72.27 17.22 72.43 17.11Q72.58 16.98 72.71 16.59Q72.83 16.19 72.94 15.59Q73.04 14.98 73.1 14.23ZM73.4 14.23V14.61H69.28L69.43 14.23ZM74.3 11.7Q74.3 11.7 74.42 11.8Q74.55 11.9 74.75 12.05Q74.94 12.2 75.16 12.38Q75.37 12.55 75.54 12.72Q75.49 12.93 75.19 12.93H66.57L66.47 12.55H73.63ZM68.64 6.28Q69.41 6.37 69.89 6.57Q70.37 6.76 70.61 7.02Q70.86 7.27 70.91 7.52Q70.96 7.77 70.86 7.95Q70.75 8.14 70.55 8.2Q70.34 8.26 70.07 8.13Q69.94 7.84 69.68 7.51Q69.41 7.18 69.11 6.89Q68.8 6.59 68.52 6.4ZM73.92 10.23V10.61H65.75V10.23ZM65.22 8.07V7.72L66.44 8.2H66.26V11.18Q66.26 11.86 66.21 12.62Q66.17 13.38 66.01 14.16Q65.86 14.94 65.56 15.7Q65.26 16.47 64.76 17.17Q64.27 17.87 63.49 18.46L63.32 18.33Q64.16 17.28 64.56 16.1Q64.96 14.91 65.09 13.66Q65.22 12.41 65.22 11.18V8.2ZM73.87 8.2V8.6H65.75V8.2ZM73.34 8.2 73.88 7.63 75.05 8.51Q74.99 8.58 74.86 8.65Q74.72 8.71 74.54 8.75V10.85Q74.54 10.89 74.39 10.97Q74.23 11.05 74.03 11.11Q73.83 11.16 73.65 11.16H73.48V8.2Z"/><path d="M93 12H152M105 14H124" stroke="var(--ma-ink)" opacity=".66" stroke-width=".55"/><path d="M146 12Q151 11.5 152 7Q153 11.6 158 12Q153 12.5 152 17Q151 12.7 146 12" fill="var(--ma-accent)"/><circle cx="161" cy="12" r=".85"/></g></svg>
      <div id="ma-cue"><svg id="ma-caption0" viewBox="0 0 360 38" preserveAspectRatio="none"><g fill="var(--ma-ink)"><path d="M97.1 25Q97.04 25 97.04 24.86Q97.04 24.71 97.1 24.71Q97.79 24.71 98.16 24.59Q98.52 24.47 98.7 24.11Q98.88 23.75 99 23.06L100.97 11.94Q101.16 10.91 100.9 10.6Q100.65 10.29 99.63 10.29Q99.59 10.29 99.59 10.14Q99.59 10 99.64 10Q100.16 10 100.79 10.04Q101.42 10.07 102.14 10.07Q102.88 10.07 103.56 10.04Q104.24 10 104.74 10Q104.79 10 104.79 10.14Q104.79 10.29 104.74 10.29Q104.04 10.29 103.67 10.42Q103.3 10.55 103.13 10.91Q102.96 11.27 102.83 11.97L100.88 22.96Q100.71 23.94 100.93 24.23Q101.14 24.52 102 24.52H103.53Q105.11 24.52 106.21 23.65Q107.32 22.78 108.12 21.13Q108.15 21.07 108.28 21.09Q108.41 21.12 108.39 21.19Q108.2 21.89 107.96 22.85Q107.72 23.82 107.59 24.64Q107.52 25 107.2 25ZM110.65 25.31Q109.85 25.31 109.41 24.73Q108.97 24.15 109.15 22.82Q109.33 21.55 109.98 20.26Q110.63 18.97 111.58 17.86Q112.52 16.76 113.58 16.09Q114.65 15.42 115.62 15.42Q116.09 15.42 116.55 15.59Q117.02 15.76 117.35 16.15Q117.69 16.53 117.74 17.15L116.51 16.43Q116.86 16.38 117.28 16.04Q117.7 15.7 117.92 15.23Q117.97 15.16 118.1 15.2Q118.23 15.24 118.21 15.28L116.81 22.86Q116.59 24.13 117.13 24.13Q117.39 24.13 117.76 23.86Q118.13 23.59 118.58 23.15Q118.65 23.08 118.74 23.18Q118.84 23.27 118.77 23.34Q118.01 24.23 117.35 24.72Q116.7 25.22 116.08 25.22Q115.4 25.22 115.18 24.67Q114.96 24.13 115.17 22.86L115.76 19.5L116.22 19.1Q115.58 20.99 114.64 22.39Q113.7 23.79 112.67 24.55Q111.63 25.31 110.65 25.31ZM111.85 23.85Q112.47 23.85 113.12 23.36Q113.77 22.87 114.35 22.08Q114.92 21.29 115.34 20.38Q115.76 19.47 115.92 18.64Q116.12 17.66 115.76 17.04Q115.41 16.43 114.61 16.44Q113.86 16.45 113.1 17.08Q112.34 17.72 111.75 18.81Q111.17 19.9 110.94 21.31Q110.73 22.66 110.99 23.26Q111.25 23.85 111.85 23.85ZM128.4 25.31Q127.35 25.31 126.67 24.85Q126 24.39 125.65 23.64Q125.31 22.88 125.24 21.97Q125.18 21.06 125.36 20.15Q125.65 18.67 126.49 17.62Q127.33 16.57 128.44 16Q129.55 15.42 130.62 15.42Q131.18 15.42 131.69 15.59Q132.2 15.76 132.51 16.1Q132.83 16.44 132.78 16.94Q132.76 17.33 132.5 17.6Q132.24 17.86 131.78 17.86Q131.28 17.86 131.06 17.58Q130.83 17.3 130.74 16.94Q130.65 16.61 130.43 16.32Q130.2 16.02 129.67 16.02Q129.04 16.02 128.54 16.46Q128.04 16.9 127.72 17.65Q127.4 18.4 127.22 19.36Q126.99 20.68 127.15 21.81Q127.31 22.95 127.91 23.63Q128.52 24.31 129.63 24.31Q130.29 24.31 130.91 24.02Q131.52 23.74 131.96 23.39Q132.02 23.34 132.12 23.44Q132.21 23.54 132.16 23.61Q131.22 24.5 130.25 24.9Q129.29 25.31 128.4 25.31ZM134.25 25.19Q133.85 25.19 133.71 25.14Q133.57 25.09 133.57 25.02Q133.57 24.93 133.7 24.39Q133.84 23.85 133.93 23.22L136.28 10.5Q136.47 9.5 136.14 9.27Q135.81 9.04 134.77 9.55Q134.67 9.58 134.62 9.44Q134.57 9.29 134.66 9.27L138.07 7.6Q138.18 7.55 138.28 7.65Q138.38 7.74 138.35 7.79L135.3 24.77Q135.21 25.19 134.25 25.19ZM140.41 25.22Q139.7 25.22 139.51 24.65Q139.32 24.08 139.55 22.86L140.24 19.05Q140.48 17.79 140.29 17.18Q140.09 16.57 139.48 16.57Q138.76 16.57 137.96 17.52Q137.17 18.47 136.47 20.3Q135.76 22.13 135.3 24.77L134.94 24.75Q135.43 21.92 136.27 19.82Q137.1 17.73 138.19 16.58Q139.28 15.42 140.48 15.42Q141.5 15.42 141.87 16.18Q142.24 16.93 141.95 18.59L141.16 22.86Q141.04 23.56 141.15 23.85Q141.26 24.13 141.51 24.13Q141.78 24.13 142.14 23.85Q142.5 23.58 142.95 23.15Q143.03 23.06 143.13 23.15Q143.23 23.25 143.14 23.34Q142.37 24.23 141.73 24.72Q141.09 25.22 140.41 25.22ZM145.42 25.31Q144.63 25.31 144.19 24.73Q143.75 24.15 143.93 22.82Q144.11 21.55 144.76 20.26Q145.41 18.97 146.35 17.86Q147.3 16.76 148.36 16.09Q149.42 15.42 150.4 15.42Q150.86 15.42 151.33 15.59Q151.79 15.76 152.13 16.15Q152.47 16.53 152.52 17.15L151.29 16.43Q151.64 16.38 152.06 16.04Q152.48 15.7 152.69 15.23Q152.74 15.16 152.87 15.2Q153.01 15.24 152.98 15.28L151.59 22.86Q151.36 24.13 151.9 24.13Q152.16 24.13 152.54 23.86Q152.91 23.59 153.35 23.15Q153.42 23.08 153.52 23.18Q153.62 23.27 153.54 23.34Q152.78 24.23 152.13 24.72Q151.48 25.22 150.86 25.22Q150.18 25.22 149.96 24.67Q149.74 24.13 149.95 22.86L150.54 19.5L151 19.1Q150.35 20.99 149.42 22.39Q148.48 23.79 147.44 24.55Q146.41 25.31 145.42 25.31ZM146.62 23.85Q147.25 23.85 147.89 23.36Q148.54 22.87 149.12 22.08Q149.7 21.29 150.12 20.38Q150.54 19.47 150.7 18.64Q150.89 17.66 150.54 17.04Q150.19 16.43 149.38 16.44Q148.63 16.45 147.88 17.08Q147.12 17.72 146.53 18.81Q145.94 19.9 145.72 21.31Q145.51 22.66 145.77 23.26Q146.03 23.85 146.62 23.85ZM167.04 25.22Q166.33 25.22 166.15 24.65Q165.96 24.08 166.17 22.86L166.88 19.05Q167.1 17.79 166.93 17.18Q166.76 16.57 166.19 16.57Q165.54 16.57 164.78 17.5Q164.01 18.43 163.32 20.25Q162.63 22.08 162.17 24.77L161.81 24.75Q162.29 21.88 163.12 19.78Q163.95 17.69 165 16.55Q166.06 15.42 167.21 15.42Q168.16 15.42 168.51 16.18Q168.87 16.93 168.57 18.59L167.8 22.86Q167.68 23.56 167.79 23.85Q167.9 24.13 168.14 24.13Q168.41 24.13 168.77 23.85Q169.12 23.58 169.56 23.15Q169.66 23.06 169.75 23.15Q169.85 23.25 169.75 23.34Q168.99 24.23 168.35 24.72Q167.7 25.22 167.04 25.22ZM155.82 25.19Q155.42 25.19 155.28 25.14Q155.15 25.09 155.15 25.02Q155.15 24.93 155.28 24.4Q155.4 23.87 155.5 23.28L156.49 17.87Q156.72 16.58 156.11 16.58Q155.85 16.58 155.46 16.84Q155.07 17.1 154.59 17.61Q154.51 17.7 154.41 17.6Q154.31 17.49 154.39 17.4Q155.23 16.42 155.92 15.97Q156.61 15.52 157.25 15.52Q157.94 15.52 158.13 16.05Q158.33 16.58 158.12 17.7L156.87 24.77Q156.77 25.19 155.82 25.19ZM161.12 25.19Q160.73 25.19 160.59 25.14Q160.46 25.09 160.46 25.02Q160.46 24.93 160.59 24.37Q160.72 23.81 160.82 23.22L161.6 19.02Q161.81 17.75 161.62 17.16Q161.43 16.57 160.88 16.57Q160.21 16.57 159.44 17.54Q158.67 18.5 157.99 20.33Q157.32 22.16 156.87 24.77L156.51 24.75Q156.97 21.92 157.79 19.82Q158.61 17.73 159.67 16.58Q160.73 15.42 161.92 15.42Q162.83 15.42 163.21 16.16Q163.59 16.9 163.28 18.56L162.17 24.77Q162.11 25.19 161.12 25.19ZM173.71 25.31Q172.4 25.31 171.72 24.7Q171.04 24.08 171.22 23.03L173.56 10.5Q173.73 9.5 173.4 9.27Q173.07 9.04 172.03 9.55Q171.93 9.58 171.89 9.44Q171.84 9.29 171.93 9.27L175.34 7.6Q175.45 7.55 175.54 7.65Q175.64 7.74 175.61 7.79L172.94 22.7Q172.79 23.56 173.29 24.11Q173.78 24.67 174.65 24.67Q175.39 24.67 176.13 24.09Q176.86 23.51 177.44 22.4Q178.02 21.29 178.28 19.72Q178.45 18.91 178.4 18.24Q178.35 17.57 178.06 17.17Q177.77 16.77 177.17 16.77Q176.24 16.77 175.39 17.52Q174.54 18.27 173.9 19.6Q173.27 20.93 172.94 22.7L172.73 22.22Q172.95 20.85 173.49 19.61Q174.04 18.38 174.81 17.44Q175.58 16.5 176.49 15.96Q177.4 15.42 178.35 15.42Q179.47 15.42 180 16.42Q180.53 17.42 180.24 18.98Q179.94 20.54 179.21 21.72Q178.48 22.91 177.52 23.7Q176.56 24.5 175.56 24.9Q174.55 25.31 173.71 25.31ZM183.53 24.77 183.29 24.75Q183.51 23.57 183.85 22.29Q184.18 21 184.59 19.8Q185.01 18.6 185.5 17.63Q185.99 16.67 186.53 16.09Q187.07 15.52 187.64 15.52Q188 15.52 188.36 15.71Q188.73 15.9 188.96 16.22Q189.19 16.53 189.12 16.91Q189.07 17.22 188.83 17.48Q188.58 17.73 188.21 17.73Q187.85 17.73 187.62 17.54Q187.4 17.35 187.22 17.16Q187.04 16.97 186.79 16.97Q186.49 16.97 186.12 17.51Q185.75 18.05 185.36 18.93Q184.97 19.81 184.61 20.85Q184.25 21.9 183.97 22.93Q183.69 23.96 183.53 24.77ZM182.49 25.19Q182.09 25.19 181.96 25.14Q181.82 25.09 181.82 25.02Q181.82 24.93 181.96 24.37Q182.1 23.81 182.2 23.22L183.08 18.33Q183.21 17.65 183.18 17.27Q183.15 16.9 183.01 16.74Q182.87 16.58 182.67 16.58Q182.4 16.58 182.03 16.84Q181.66 17.1 181.26 17.5Q181.19 17.58 181.09 17.48Q181 17.38 181.07 17.3Q181.86 16.37 182.52 15.94Q183.18 15.52 183.83 15.52Q184.31 15.52 184.56 15.78Q184.81 16.04 184.85 16.61Q184.9 17.19 184.72 18.16L183.53 24.77Q183.47 25.19 182.49 25.19ZM192.63 25.29Q191.29 25.29 190.54 24.61Q189.78 23.92 189.55 22.84Q189.32 21.76 189.55 20.56Q189.72 19.64 190.22 18.72Q190.72 17.8 191.47 17.06Q192.23 16.32 193.18 15.87Q194.13 15.42 195.21 15.42Q196.13 15.42 196.59 15.76Q197.05 16.11 196.97 16.72Q196.88 17.32 196.32 17.87Q195.76 18.42 194.85 18.86Q193.94 19.3 192.83 19.62Q191.71 19.93 190.54 20.06L190.59 19.75Q192.36 19.48 193.56 18.88Q194.77 18.28 194.96 17.22Q195.1 16.64 194.8 16.36Q194.51 16.07 194.05 16.07Q193.37 16.07 192.84 16.57Q192.32 17.07 191.97 17.91Q191.61 18.75 191.44 19.77Q191.22 21.05 191.41 22.08Q191.59 23.11 192.19 23.73Q192.79 24.35 193.79 24.35Q194.31 24.35 194.91 24.18Q195.52 24.01 196.08 23.58Q196.13 23.54 196.22 23.63Q196.3 23.73 196.24 23.79Q195.33 24.61 194.41 24.95Q193.49 25.29 192.63 25.29ZM205.54 24.77 205.3 24.75Q205.52 23.57 205.85 22.29Q206.19 21 206.6 19.8Q207.02 18.6 207.51 17.63Q208 16.67 208.54 16.09Q209.08 15.52 209.65 15.52Q210.01 15.52 210.37 15.71Q210.74 15.9 210.97 16.22Q211.2 16.53 211.12 16.91Q211.08 17.22 210.84 17.48Q210.59 17.73 210.21 17.73Q209.85 17.73 209.63 17.54Q209.41 17.35 209.23 17.16Q209.05 16.97 208.8 16.97Q208.5 16.97 208.13 17.51Q207.76 18.05 207.36 18.93Q206.97 19.81 206.62 20.85Q206.26 21.9 205.98 22.93Q205.7 23.96 205.54 24.77ZM204.5 25.19Q204.1 25.19 203.96 25.14Q203.83 25.09 203.83 25.02Q203.83 24.93 203.97 24.37Q204.11 23.81 204.2 23.22L205.09 18.33Q205.22 17.65 205.19 17.27Q205.15 16.9 205.02 16.74Q204.88 16.58 204.68 16.58Q204.41 16.58 204.04 16.84Q203.67 17.1 203.27 17.5Q203.2 17.58 203.1 17.48Q203 17.38 203.08 17.3Q203.87 16.37 204.53 15.94Q205.19 15.52 205.84 15.52Q206.32 15.52 206.56 15.78Q206.81 16.04 206.86 16.61Q206.91 17.19 206.73 18.16L205.54 24.77Q205.48 25.19 204.5 25.19ZM214.63 25.29Q213.3 25.29 212.54 24.61Q211.79 23.92 211.56 22.84Q211.33 21.76 211.56 20.56Q211.73 19.64 212.23 18.72Q212.73 17.8 213.48 17.06Q214.24 16.32 215.19 15.87Q216.14 15.42 217.22 15.42Q218.14 15.42 218.6 15.76Q219.06 16.11 218.98 16.72Q218.89 17.32 218.33 17.87Q217.77 18.42 216.86 18.86Q215.95 19.3 214.83 19.62Q213.72 19.93 212.55 20.06L212.59 19.75Q214.37 19.48 215.57 18.88Q216.78 18.28 216.97 17.22Q217.11 16.64 216.81 16.36Q216.52 16.07 216.06 16.07Q215.38 16.07 214.85 16.57Q214.33 17.07 213.97 17.91Q213.62 18.75 213.45 19.77Q213.23 21.05 213.41 22.08Q213.6 23.11 214.2 23.73Q214.8 24.35 215.8 24.35Q216.31 24.35 216.92 24.18Q217.53 24.01 218.08 23.58Q218.14 23.54 218.23 23.63Q218.31 23.73 218.25 23.79Q217.34 24.61 216.42 24.95Q215.5 25.29 214.63 25.29ZM221.64 25.26Q220.64 25.26 219.93 24.79Q219.22 24.32 219.32 23.65Q219.38 23.25 219.65 23.04Q219.91 22.83 220.23 22.83Q220.62 22.83 220.83 23.1Q221.04 23.37 221.23 23.71Q221.43 24.06 221.72 24.32Q222.02 24.59 222.58 24.59Q223.12 24.59 223.41 24.29Q223.7 23.99 223.78 23.38Q223.89 22.62 223.56 22.08Q223.22 21.54 222.67 21.1Q222.12 20.67 221.59 20.21Q221.06 19.76 220.75 19.21Q220.44 18.65 220.59 17.88Q220.72 17.22 221.2 16.67Q221.69 16.13 222.41 15.81Q223.14 15.5 223.97 15.5Q224.96 15.5 225.57 15.86Q226.18 16.23 226.11 16.81Q226.05 17.22 225.76 17.43Q225.48 17.63 225.2 17.63Q224.74 17.63 224.53 17.4Q224.31 17.17 224.16 16.87Q224.01 16.56 223.77 16.33Q223.54 16.1 223.02 16.1Q222.57 16.1 222.3 16.34Q222.03 16.57 221.97 16.95Q221.85 17.64 222.18 18.17Q222.52 18.7 223.07 19.15Q223.62 19.6 224.16 20.07Q224.69 20.55 225.02 21.12Q225.34 21.7 225.2 22.47Q225.1 23.11 224.61 23.77Q224.12 24.42 223.36 24.84Q222.6 25.26 221.64 25.26ZM224.94 31.6Q224.85 31.62 224.82 31.48Q224.79 31.34 224.89 31.31Q225.4 31.2 225.64 31.05Q225.89 30.9 226.02 30.53Q226.15 30.16 226.27 29.44L228.72 15.74Q228.72 15.66 228.95 15.51Q229.18 15.36 229.49 15.13Q229.81 14.9 230.07 14.59Q230.33 14.28 230.42 13.92Q230.45 13.83 230.58 13.85Q230.7 13.87 230.68 13.97L227.97 29.27Q227.8 30.23 228.05 30.5Q228.3 30.77 229.22 30.65Q229.32 30.63 229.36 30.76Q229.4 30.89 229.28 30.91ZM229.91 25.02Q229.16 25.02 228.65 24.95Q228.13 24.88 227.8 24.81L228.04 23.44Q228.52 23.79 229.14 24.06Q229.77 24.32 230.69 24.32Q231.63 24.32 232.27 23.72Q232.92 23.11 233.32 22.07Q233.72 21.03 233.87 19.72Q233.98 18.92 233.87 18.21Q233.75 17.5 233.31 17.05Q232.88 16.59 231.94 16.59Q230.85 16.59 229.73 17.17Q228.61 17.75 227.18 18.81Q227.09 18.88 227 18.76Q226.91 18.64 227 18.58Q228.49 17.31 230.11 16.44Q231.73 15.57 233.27 15.57Q234.66 15.57 235.26 16.43Q235.87 17.3 235.63 18.93Q235.46 20.15 234.91 21.26Q234.35 22.36 233.56 23.21Q232.76 24.06 231.82 24.54Q230.87 25.02 229.91 25.02ZM238.63 25.22Q237.95 25.22 237.73 24.66Q237.52 24.11 237.77 22.86L238.75 17.87Q239.01 16.58 238.37 16.58Q238.11 16.58 237.72 16.84Q237.33 17.1 236.86 17.61Q236.77 17.7 236.67 17.6Q236.57 17.49 236.65 17.4Q237.5 16.42 238.18 15.97Q238.86 15.52 239.5 15.52Q240.19 15.52 240.4 16.05Q240.6 16.58 240.38 17.7L239.39 22.86Q239.26 23.56 239.38 23.85Q239.5 24.13 239.74 24.13Q240 24.13 240.37 23.87Q240.74 23.61 241.18 23.17Q241.28 23.08 241.38 23.18Q241.47 23.28 241.38 23.36Q240.61 24.26 239.96 24.74Q239.31 25.22 238.63 25.22ZM240.19 12.85Q239.64 12.85 239.31 12.54Q238.99 12.23 238.99 11.64Q238.99 11.13 239.31 10.82Q239.64 10.51 240.19 10.51Q240.75 10.51 241.06 10.82Q241.36 11.13 241.36 11.64Q241.36 12.85 240.19 12.85ZM244.78 24.77 244.54 24.75Q244.76 23.57 245.09 22.29Q245.43 21 245.84 19.8Q246.26 18.6 246.75 17.63Q247.24 16.67 247.78 16.09Q248.32 15.52 248.89 15.52Q249.25 15.52 249.61 15.71Q249.98 15.9 250.21 16.22Q250.44 16.53 250.36 16.91Q250.32 17.22 250.08 17.48Q249.83 17.73 249.45 17.73Q249.09 17.73 248.87 17.54Q248.65 17.35 248.47 17.16Q248.29 16.97 248.04 16.97Q247.74 16.97 247.37 17.51Q247 18.05 246.6 18.93Q246.21 19.81 245.86 20.85Q245.5 21.9 245.22 22.93Q244.94 23.96 244.78 24.77ZM243.74 25.19Q243.34 25.19 243.2 25.14Q243.07 25.09 243.07 25.02Q243.07 24.93 243.21 24.37Q243.35 23.81 243.44 23.22L244.33 18.33Q244.46 17.65 244.43 17.27Q244.39 16.9 244.26 16.74Q244.12 16.58 243.92 16.58Q243.65 16.58 243.28 16.84Q242.91 17.1 242.51 17.5Q242.44 17.58 242.34 17.48Q242.24 17.38 242.32 17.3Q243.11 16.37 243.77 15.94Q244.43 15.52 245.08 15.52Q245.56 15.52 245.8 15.78Q246.05 16.04 246.1 16.61Q246.15 17.19 245.97 18.16L244.78 24.77Q244.72 25.19 243.74 25.19ZM253.87 25.29Q252.54 25.29 251.78 24.61Q251.03 23.92 250.8 22.84Q250.57 21.76 250.8 20.56Q250.97 19.64 251.47 18.72Q251.97 17.8 252.72 17.06Q253.48 16.32 254.43 15.87Q255.38 15.42 256.46 15.42Q257.38 15.42 257.84 15.76Q258.3 16.11 258.22 16.72Q258.13 17.32 257.57 17.87Q257.01 18.42 256.1 18.86Q255.19 19.3 254.07 19.62Q252.96 19.93 251.79 20.06L251.83 19.75Q253.61 19.48 254.81 18.88Q256.02 18.28 256.21 17.22Q256.35 16.64 256.05 16.36Q255.76 16.07 255.3 16.07Q254.62 16.07 254.09 16.57Q253.57 17.07 253.21 17.91Q252.86 18.75 252.69 19.77Q252.47 21.05 252.65 22.08Q252.84 23.11 253.44 23.73Q254.04 24.35 255.04 24.35Q255.55 24.35 256.16 24.18Q256.77 24.01 257.32 23.58Q257.38 23.54 257.47 23.63Q257.55 23.73 257.49 23.79Q256.58 24.61 255.66 24.95Q254.74 25.29 253.87 25.29ZM260.11 25.22Q259.57 25.22 259.25 24.9Q258.92 24.59 258.92 24.03Q258.92 23.51 259.25 23.2Q259.57 22.89 260.12 22.89Q260.68 22.89 260.98 23.2Q261.28 23.51 261.28 24.03Q261.28 25.22 260.11 25.22Z"/></g></svg><svg id="ma-caption1" viewBox="0 0 360 38" preserveAspectRatio="none"><g fill="var(--ma-ink)"><path d="M128.92 29.75Q127.88 29.75 126.8 29.2Q125.72 28.64 124.72 27.55Q123.72 26.47 122.92 24.9L124.79 24.03Q125.22 25.17 125.85 26.13Q126.49 27.08 127.22 27.79Q127.95 28.5 128.65 28.88Q129.35 29.26 129.91 29.26Q130.12 29.26 130.34 29.23Q130.55 29.2 130.72 29.17Q130.79 29.14 130.82 29.27Q130.86 29.4 130.81 29.43Q130.32 29.58 129.82 29.67Q129.33 29.75 128.92 29.75ZM120.96 25.29Q118.98 25.29 117.67 24.24Q116.36 23.19 115.86 21.41Q115.35 19.64 115.73 17.49Q116.01 15.8 116.78 14.38Q117.55 12.97 118.67 11.92Q119.79 10.88 121.16 10.31Q122.53 9.74 124.02 9.74Q126.08 9.74 127.4 10.78Q128.72 11.83 129.24 13.59Q129.76 15.34 129.36 17.49Q129.05 19.27 128.23 20.71Q127.42 22.14 126.27 23.17Q125.11 24.19 123.75 24.74Q122.39 25.29 120.96 25.29ZM121.98 24.66Q123.86 24.66 125.27 23.11Q126.68 21.55 127.19 18.76Q127.52 17.05 127.39 15.52Q127.26 14 126.71 12.83Q126.17 11.66 125.24 10.98Q124.32 10.31 123.07 10.31Q121.14 10.31 119.76 11.9Q118.37 13.49 117.87 16.22Q117.58 17.86 117.7 19.38Q117.83 20.9 118.35 22.09Q118.87 23.28 119.79 23.97Q120.71 24.66 121.98 24.66ZM132.84 25.31Q131.82 25.31 131.43 24.55Q131.04 23.78 131.37 22.14L132.22 17.87Q132.35 17.16 132.24 16.88Q132.12 16.61 131.87 16.61Q131.62 16.61 131.26 16.88Q130.9 17.15 130.46 17.58Q130.36 17.68 130.26 17.58Q130.17 17.49 130.26 17.39Q131.04 16.48 131.68 16Q132.31 15.52 132.97 15.52Q133.62 15.52 133.86 16.06Q134.1 16.6 133.83 17.87L133.08 21.69Q132.81 22.96 133.02 23.56Q133.23 24.17 133.84 24.17Q134.57 24.17 135.36 23.22Q136.15 22.26 136.86 20.43Q137.56 18.6 138.02 15.97L138.38 15.99Q137.92 18.8 137.07 20.91Q136.23 23.01 135.15 24.16Q134.07 25.31 132.84 25.31ZM137.64 25.22Q136.96 25.22 136.77 24.69Q136.58 24.16 136.78 23.04L138.02 15.97Q138.11 15.54 139.07 15.54Q139.48 15.54 139.62 15.6Q139.75 15.66 139.75 15.72Q139.75 15.8 139.63 16.35Q139.51 16.89 139.39 17.51L138.4 22.86Q138.18 24.16 138.78 24.16Q139.04 24.16 139.43 23.9Q139.83 23.64 140.31 23.13Q140.38 23.03 140.48 23.14Q140.58 23.25 140.5 23.33Q139.66 24.32 138.98 24.77Q138.31 25.22 137.64 25.22ZM143.47 25.22Q142.79 25.22 142.57 24.66Q142.36 24.11 142.61 22.86L143.59 17.87Q143.85 16.58 143.21 16.58Q142.95 16.58 142.56 16.84Q142.17 17.1 141.7 17.61Q141.61 17.7 141.51 17.6Q141.41 17.49 141.49 17.4Q142.34 16.42 143.02 15.97Q143.7 15.52 144.34 15.52Q145.03 15.52 145.24 16.05Q145.44 16.58 145.22 17.7L144.23 22.86Q144.1 23.56 144.22 23.85Q144.34 24.13 144.58 24.13Q144.84 24.13 145.21 23.87Q145.58 23.61 146.02 23.17Q146.12 23.08 146.22 23.18Q146.31 23.28 146.22 23.36Q145.45 24.26 144.8 24.74Q144.15 25.22 143.47 25.22ZM145.03 12.85Q144.48 12.85 144.15 12.54Q143.83 12.23 143.83 11.64Q143.83 11.13 144.15 10.82Q144.48 10.51 145.03 10.51Q145.59 10.51 145.9 10.82Q146.2 11.13 146.2 11.64Q146.2 12.85 145.03 12.85ZM155.12 24.77 154.88 24.75Q155.1 23.57 155.43 22.29Q155.76 21 156.18 19.8Q156.59 18.6 157.08 17.63Q157.57 16.67 158.11 16.09Q158.66 15.52 159.23 15.52Q159.58 15.52 159.95 15.71Q160.31 15.9 160.54 16.22Q160.77 16.53 160.7 16.91Q160.66 17.22 160.41 17.48Q160.17 17.73 159.79 17.73Q159.43 17.73 159.21 17.54Q158.99 17.35 158.81 17.16Q158.63 16.97 158.37 16.97Q158.07 16.97 157.7 17.51Q157.33 18.05 156.94 18.93Q156.55 19.81 156.19 20.85Q155.83 21.9 155.55 22.93Q155.27 23.96 155.12 24.77ZM154.07 25.19Q153.67 25.19 153.54 25.14Q153.41 25.09 153.41 25.02Q153.41 24.93 153.55 24.37Q153.68 23.81 153.78 23.22L154.67 18.33Q154.8 17.65 154.76 17.27Q154.73 16.9 154.59 16.74Q154.46 16.58 154.26 16.58Q153.98 16.58 153.61 16.84Q153.25 17.1 152.85 17.5Q152.77 17.58 152.68 17.48Q152.58 17.38 152.66 17.3Q153.44 16.37 154.11 15.94Q154.77 15.52 155.41 15.52Q155.89 15.52 156.14 15.78Q156.39 16.04 156.44 16.61Q156.48 17.19 156.3 18.16L155.12 24.77Q155.06 25.19 154.07 25.19ZM164.21 25.29Q162.88 25.29 162.12 24.61Q161.36 23.92 161.14 22.84Q160.91 21.76 161.13 20.56Q161.31 19.64 161.81 18.72Q162.3 17.8 163.06 17.06Q163.81 16.32 164.76 15.87Q165.71 15.42 166.79 15.42Q167.72 15.42 168.18 15.76Q168.64 16.11 168.56 16.72Q168.47 17.32 167.91 17.87Q167.34 18.42 166.43 18.86Q165.52 19.3 164.41 19.62Q163.29 19.93 162.12 20.06L162.17 19.75Q163.94 19.48 165.15 18.88Q166.35 18.28 166.55 17.22Q166.68 16.64 166.39 16.36Q166.09 16.07 165.63 16.07Q164.95 16.07 164.43 16.57Q163.9 17.07 163.55 17.91Q163.2 18.75 163.03 19.77Q162.81 21.05 162.99 22.08Q163.17 23.11 163.77 23.73Q164.37 24.35 165.38 24.35Q165.89 24.35 166.5 24.18Q167.1 24.01 167.66 23.58Q167.72 23.54 167.8 23.63Q167.89 23.73 167.83 23.79Q166.92 24.61 166 24.95Q165.08 25.29 164.21 25.29ZM171.21 25.26Q170.22 25.26 169.51 24.79Q168.8 24.32 168.9 23.65Q168.96 23.25 169.22 23.04Q169.49 22.83 169.8 22.83Q170.2 22.83 170.41 23.1Q170.62 23.37 170.81 23.71Q171 24.06 171.3 24.32Q171.6 24.59 172.15 24.59Q172.69 24.59 172.98 24.29Q173.28 23.99 173.36 23.38Q173.46 22.62 173.13 22.08Q172.8 21.54 172.25 21.1Q171.7 20.67 171.17 20.21Q170.63 19.76 170.33 19.21Q170.02 18.65 170.16 17.88Q170.29 17.22 170.78 16.67Q171.26 16.13 171.99 15.81Q172.71 15.5 173.55 15.5Q174.54 15.5 175.15 15.86Q175.76 16.23 175.69 16.81Q175.62 17.22 175.34 17.43Q175.06 17.63 174.78 17.63Q174.32 17.63 174.1 17.4Q173.89 17.17 173.74 16.87Q173.58 16.56 173.35 16.33Q173.11 16.1 172.59 16.1Q172.15 16.1 171.88 16.34Q171.6 16.57 171.54 16.95Q171.42 17.64 171.76 18.17Q172.09 18.7 172.64 19.15Q173.2 19.6 173.73 20.07Q174.27 20.55 174.59 21.12Q174.91 21.7 174.78 22.47Q174.67 23.11 174.18 23.77Q173.69 24.42 172.93 24.84Q172.17 25.26 171.21 25.26ZM174.51 31.6Q174.43 31.62 174.4 31.48Q174.37 31.34 174.46 31.31Q174.97 31.2 175.22 31.05Q175.47 30.9 175.6 30.53Q175.73 30.16 175.85 29.44L178.29 15.74Q178.29 15.66 178.52 15.51Q178.75 15.36 179.07 15.13Q179.38 14.9 179.64 14.59Q179.91 14.28 179.99 13.92Q180.03 13.83 180.16 13.85Q180.28 13.87 180.26 13.97L177.54 29.27Q177.38 30.23 177.63 30.5Q177.88 30.77 178.8 30.65Q178.89 30.63 178.94 30.76Q178.98 30.89 178.86 30.91ZM179.48 25.02Q178.74 25.02 178.22 24.95Q177.71 24.88 177.37 24.81L177.61 23.44Q178.1 23.79 178.72 24.06Q179.34 24.32 180.27 24.32Q181.21 24.32 181.85 23.72Q182.49 23.11 182.9 22.07Q183.3 21.03 183.45 19.72Q183.56 18.92 183.44 18.21Q183.33 17.5 182.89 17.05Q182.45 16.59 181.52 16.59Q180.43 16.59 179.31 17.17Q178.18 17.75 176.75 18.81Q176.67 18.88 176.58 18.76Q176.49 18.64 176.58 18.58Q178.06 17.31 179.68 16.44Q181.3 15.57 182.84 15.57Q184.24 15.57 184.84 16.43Q185.45 17.3 185.21 18.93Q185.04 20.15 184.48 21.26Q183.93 22.36 183.13 23.21Q182.34 24.06 181.39 24.54Q180.45 25.02 179.48 25.02ZM188.21 25.22Q187.52 25.22 187.31 24.66Q187.09 24.11 187.34 22.86L188.33 17.87Q188.59 16.58 187.95 16.58Q187.69 16.58 187.3 16.84Q186.91 17.1 186.43 17.61Q186.35 17.7 186.25 17.6Q186.15 17.49 186.23 17.4Q187.07 16.42 187.75 15.97Q188.44 15.52 189.08 15.52Q189.77 15.52 189.97 16.05Q190.17 16.58 189.95 17.7L188.96 22.86Q188.83 23.56 188.95 23.85Q189.07 24.13 189.31 24.13Q189.58 24.13 189.95 23.87Q190.32 23.61 190.76 23.17Q190.86 23.08 190.95 23.18Q191.05 23.28 190.95 23.36Q190.19 24.26 189.54 24.74Q188.88 25.22 188.21 25.22ZM189.77 12.85Q189.21 12.85 188.89 12.54Q188.57 12.23 188.57 11.64Q188.57 11.13 188.89 10.82Q189.21 10.51 189.77 10.51Q190.33 10.51 190.63 10.82Q190.94 11.13 190.94 11.64Q190.94 12.85 189.77 12.85ZM194.36 24.77 194.12 24.75Q194.34 23.57 194.67 22.29Q195 21 195.42 19.8Q195.83 18.6 196.32 17.63Q196.81 16.67 197.35 16.09Q197.9 15.52 198.47 15.52Q198.82 15.52 199.19 15.71Q199.55 15.9 199.78 16.22Q200.01 16.53 199.94 16.91Q199.9 17.22 199.65 17.48Q199.41 17.73 199.03 17.73Q198.67 17.73 198.45 17.54Q198.23 17.35 198.05 17.16Q197.87 16.97 197.61 16.97Q197.31 16.97 196.94 17.51Q196.57 18.05 196.18 18.93Q195.79 19.81 195.43 20.85Q195.07 21.9 194.79 22.93Q194.51 23.96 194.36 24.77ZM193.31 25.19Q192.91 25.19 192.78 25.14Q192.65 25.09 192.65 25.02Q192.65 24.93 192.79 24.37Q192.92 23.81 193.02 23.22L193.91 18.33Q194.04 17.65 194 17.27Q193.97 16.9 193.83 16.74Q193.7 16.58 193.5 16.58Q193.22 16.58 192.85 16.84Q192.49 17.1 192.09 17.5Q192.01 17.58 191.92 17.48Q191.82 17.38 191.9 17.3Q192.68 16.37 193.35 15.94Q194.01 15.52 194.65 15.52Q195.13 15.52 195.38 15.78Q195.63 16.04 195.68 16.61Q195.72 17.19 195.54 18.16L194.36 24.77Q194.3 25.19 193.31 25.19ZM203.45 25.29Q202.12 25.29 201.36 24.61Q200.6 23.92 200.38 22.84Q200.15 21.76 200.37 20.56Q200.55 19.64 201.05 18.72Q201.54 17.8 202.3 17.06Q203.05 16.32 204 15.87Q204.95 15.42 206.03 15.42Q206.96 15.42 207.42 15.76Q207.88 16.11 207.8 16.72Q207.71 17.32 207.15 17.87Q206.58 18.42 205.67 18.86Q204.76 19.3 203.65 19.62Q202.53 19.93 201.36 20.06L201.41 19.75Q203.18 19.48 204.39 18.88Q205.59 18.28 205.79 17.22Q205.92 16.64 205.63 16.36Q205.33 16.07 204.87 16.07Q204.19 16.07 203.67 16.57Q203.14 17.07 202.79 17.91Q202.44 18.75 202.27 19.77Q202.05 21.05 202.23 22.08Q202.41 23.11 203.01 23.73Q203.61 24.35 204.62 24.35Q205.13 24.35 205.74 24.18Q206.34 24.01 206.9 23.58Q206.96 23.54 207.04 23.63Q207.13 23.73 207.07 23.79Q206.16 24.61 205.24 24.95Q204.32 25.29 203.45 25.29ZM216.03 25.22Q215.34 25.22 215.12 24.66Q214.91 24.11 215.16 22.86L216.14 17.87Q216.4 16.58 215.76 16.58Q215.5 16.58 215.11 16.84Q214.72 17.1 214.25 17.61Q214.16 17.7 214.06 17.6Q213.96 17.49 214.04 17.4Q214.89 16.42 215.57 15.97Q216.25 15.52 216.9 15.52Q217.59 15.52 217.79 16.05Q217.99 16.58 217.77 17.7L216.78 22.86Q216.65 23.56 216.77 23.85Q216.89 24.13 217.13 24.13Q217.39 24.13 217.76 23.87Q218.13 23.61 218.58 23.17Q218.67 23.08 218.77 23.18Q218.86 23.28 218.77 23.36Q218 24.26 217.35 24.74Q216.7 25.22 216.03 25.22ZM217.59 12.85Q217.03 12.85 216.71 12.54Q216.38 12.23 216.38 11.64Q216.38 11.13 216.71 10.82Q217.03 10.51 217.59 10.51Q218.14 10.51 218.45 10.82Q218.75 11.13 218.75 11.64Q218.75 12.85 217.59 12.85ZM223.05 25.31Q222 25.31 221.33 24.85Q220.65 24.39 220.31 23.64Q219.96 22.88 219.9 21.97Q219.84 21.06 220.02 20.15Q220.31 18.67 221.15 17.62Q221.98 16.57 223.1 16Q224.21 15.42 225.28 15.42Q225.84 15.42 226.35 15.59Q226.85 15.76 227.17 16.1Q227.48 16.44 227.44 16.94Q227.41 17.33 227.15 17.6Q226.9 17.86 226.43 17.86Q225.94 17.86 225.71 17.58Q225.49 17.3 225.4 16.94Q225.31 16.61 225.08 16.32Q224.86 16.02 224.33 16.02Q223.69 16.02 223.19 16.46Q222.7 16.9 222.38 17.65Q222.05 18.4 221.88 19.36Q221.65 20.68 221.81 21.81Q221.96 22.95 222.57 23.63Q223.18 24.31 224.29 24.31Q224.94 24.31 225.56 24.02Q226.18 23.74 226.62 23.39Q226.68 23.34 226.77 23.44Q226.87 23.54 226.81 23.61Q225.88 24.5 224.91 24.9Q223.94 25.31 223.05 25.31ZM230.02 25.22Q229.33 25.22 229.12 24.66Q228.9 24.11 229.15 22.86L230.13 17.87Q230.39 16.58 229.76 16.58Q229.5 16.58 229.1 16.84Q228.71 17.1 228.24 17.61Q228.16 17.7 228.06 17.6Q227.95 17.49 228.04 17.4Q228.88 16.42 229.56 15.97Q230.24 15.52 230.89 15.52Q231.58 15.52 231.78 16.05Q231.98 16.58 231.76 17.7L230.77 22.86Q230.64 23.56 230.76 23.85Q230.88 24.13 231.12 24.13Q231.39 24.13 231.76 23.87Q232.13 23.61 232.57 23.17Q232.66 23.08 232.76 23.18Q232.86 23.28 232.76 23.36Q232 24.26 231.34 24.74Q230.69 25.22 230.02 25.22ZM231.58 12.85Q231.02 12.85 230.7 12.54Q230.37 12.23 230.37 11.64Q230.37 11.13 230.7 10.82Q231.02 10.51 231.58 10.51Q232.13 10.51 232.44 10.82Q232.74 11.13 232.74 11.64Q232.74 12.85 231.58 12.85ZM242.04 20.49Q241.67 19.82 241.52 18.98Q241.38 18.14 241.46 17.63Q241.61 16.77 242.1 16.22Q242.6 15.67 243.2 15.21Q243.81 14.75 244.31 14.16Q244.82 13.56 244.98 12.59Q245.08 12 244.98 11.51Q244.89 11.01 244.61 10.71Q244.34 10.4 243.84 10.4Q243.29 10.4 243.09 10.74Q242.89 11.08 242.8 11.44Q242.76 11.68 242.66 11.97Q242.55 12.27 242.33 12.47Q242.11 12.68 241.68 12.68Q241.15 12.68 240.95 12.35Q240.75 12.01 240.82 11.61Q240.92 11.1 241.4 10.74Q241.88 10.37 242.59 10.19Q243.3 10 244.02 10Q245.46 10 246.28 10.73Q247.1 11.46 246.83 12.88Q246.68 13.67 246.28 14.24Q245.88 14.81 245.39 15.25Q244.9 15.68 244.43 16.07Q243.39 16.9 242.94 17.55Q242.49 18.19 242.36 19.03Q242.32 19.32 242.32 19.67Q242.31 20.02 242.35 20.4Q242.37 20.5 242.22 20.54Q242.07 20.58 242.04 20.49ZM241.54 25.22Q241 25.22 240.67 24.9Q240.35 24.59 240.35 24.03Q240.35 23.5 240.67 23.2Q241 22.89 241.54 22.89Q242.1 22.89 242.4 23.2Q242.71 23.5 242.71 24.03Q242.71 25.22 241.54 25.22Z"/></g></svg><svg id="ma-hint" viewBox="0 0 256 22" preserveAspectRatio="none"><g fill="var(--ma-ink)"><path d="M10 10.8H48M208 10.8H246" stroke="var(--ma-ink)" stroke-width=".55" opacity=".68"/><path d="M6 11L10 9 14 11 10 13ZM242 11L246 9 250 11 246 13ZM126 11L128 9 130 11 128 13Z" fill="var(--ma-accent)"/><path d="M70.89 14.36Q70.89 14.36 71.06 14.49Q71.23 14.63 71.47 14.82Q71.7 15.01 71.89 15.19Q71.86 15.36 71.59 15.36H65.69L65.6 15.04H70.34ZM68.82 8.87Q69.73 9.08 70.32 9.37Q70.91 9.65 71.25 9.95Q71.58 10.25 71.71 10.53Q71.84 10.81 71.79 11.01Q71.74 11.21 71.56 11.28Q71.39 11.36 71.13 11.25Q70.9 10.89 70.48 10.47Q70.07 10.05 69.6 9.65Q69.13 9.26 68.71 8.98ZM69.66 6.74 70.24 6.2 71.17 7.04Q71.1 7.11 71 7.14Q70.9 7.17 70.69 7.18Q70.22 8 69.5 8.81Q68.79 9.62 67.88 10.32Q66.98 11.03 65.92 11.56L65.8 11.43Q66.41 10.97 67.01 10.42Q67.6 9.87 68.14 9.25Q68.67 8.63 69.09 7.99Q69.52 7.34 69.78 6.74ZM70.31 6.74V7.06H66.28L66.18 6.74ZM69.15 11.93V15.24L68.27 15.25V11.93ZM70.35 11.15Q70.35 11.15 70.52 11.28Q70.69 11.41 70.92 11.61Q71.16 11.81 71.35 11.99Q71.31 12.16 71.06 12.16H66.33L66.24 11.84H69.8ZM64.61 15.61Q64.61 15.64 64.42 15.75Q64.24 15.86 63.92 15.86H63.77V10.79H64.61ZM65 8.85Q64.97 8.96 64.89 9.04Q64.81 9.13 64.61 9.15V10.86Q64.61 10.86 64.43 10.86Q64.26 10.86 64.04 10.86H63.84V8.72ZM61.55 13.25Q61.93 13.2 62.61 13.06Q63.29 12.92 64.15 12.74Q65.02 12.56 65.92 12.36L65.95 12.53Q65.36 12.8 64.47 13.19Q63.59 13.58 62.37 14.06Q62.3 14.27 62.11 14.33ZM65.29 10.08Q65.29 10.08 65.43 10.2Q65.57 10.31 65.77 10.48Q65.96 10.64 66.13 10.8Q66.08 10.97 65.84 10.97H62.29L62.2 10.66H64.83ZM65.29 7.18Q65.29 7.18 65.45 7.3Q65.6 7.42 65.83 7.6Q66.05 7.77 66.23 7.95Q66.19 8.12 65.95 8.12H61.57L61.49 7.8H64.78ZM64.47 6.13Q64.42 6.22 64.31 6.29Q64.19 6.37 63.95 6.32L64.08 6.13Q64 6.46 63.87 6.94Q63.74 7.41 63.58 7.95Q63.42 8.49 63.24 9.04Q63.06 9.59 62.89 10.09Q62.73 10.6 62.59 10.97H62.69L62.3 11.38L61.43 10.71Q61.56 10.64 61.75 10.56Q61.94 10.48 62.1 10.44L61.77 10.82Q61.92 10.48 62.09 9.98Q62.27 9.48 62.45 8.91Q62.63 8.33 62.8 7.75Q62.96 7.17 63.1 6.66Q63.23 6.15 63.3 5.78ZM78.84 15.07Q78.84 15.11 78.69 15.2Q78.54 15.3 78.27 15.3H78.16V8.69H78.84ZM78.65 6.09Q78.61 6.18 78.51 6.25Q78.4 6.32 78.23 6.31Q77.82 7.32 77.23 8.15Q76.64 8.97 75.95 9.52L75.81 9.41Q76.31 8.76 76.76 7.78Q77.22 6.8 77.47 5.73ZM79.57 8.64 79.97 8.16 80.93 8.88Q80.88 8.95 80.75 9.01Q80.62 9.07 80.45 9.12V14.85Q80.45 15.14 80.39 15.36Q80.34 15.57 80.14 15.7Q79.93 15.82 79.5 15.86Q79.5 15.69 79.47 15.55Q79.44 15.41 79.38 15.32Q79.32 15.24 79.19 15.18Q79.06 15.11 78.85 15.08V14.9Q78.85 14.9 78.99 14.91Q79.13 14.92 79.28 14.93Q79.44 14.95 79.51 14.95Q79.61 14.95 79.65 14.91Q79.68 14.87 79.68 14.77V8.64ZM80.05 12.34V12.66H77.02V12.34ZM80.05 10.44V10.75H77.05V10.44ZM80.05 8.64V8.96H77.05V8.64ZM76.62 8.53V8.26L77.52 8.64H77.38V10.84Q77.38 11.4 77.35 12.06Q77.31 12.71 77.19 13.39Q77.06 14.06 76.78 14.71Q76.5 15.35 76.01 15.89L75.86 15.79Q76.23 15.04 76.38 14.21Q76.54 13.38 76.58 12.52Q76.62 11.66 76.62 10.84V8.64ZM79.05 6.89 79.51 6.42 80.36 7.2Q80.3 7.26 80.19 7.28Q80.09 7.3 79.93 7.3Q79.76 7.51 79.52 7.78Q79.28 8.06 79.02 8.32Q78.77 8.59 78.51 8.77H78.3Q78.48 8.52 78.65 8.17Q78.81 7.83 78.95 7.48Q79.09 7.12 79.17 6.89ZM79.54 6.89V7.21H77.36L77.5 6.89ZM84.48 12.72Q85.07 13.19 85.41 13.64Q85.75 14.09 85.9 14.48Q86.05 14.88 86.04 15.19Q86.04 15.49 85.93 15.68Q85.82 15.86 85.64 15.87Q85.47 15.88 85.27 15.68Q85.25 15.22 85.1 14.7Q84.96 14.18 84.75 13.68Q84.54 13.19 84.33 12.78ZM80.71 14.56Q81.12 14.54 81.83 14.48Q82.54 14.43 83.43 14.35Q84.32 14.27 85.28 14.19L85.3 14.35Q84.64 14.55 83.69 14.81Q82.75 15.07 81.43 15.38Q81.34 15.59 81.15 15.64ZM84.1 6.05Q84.09 6.16 84 6.23Q83.91 6.31 83.69 6.34V14.49L82.89 14.63V5.91ZM85.2 11.55V11.88H81.46V11.55ZM81.1 8 81.97 8.38H84.77L85.15 7.92L85.99 8.57Q85.94 8.63 85.84 8.68Q85.75 8.73 85.58 8.75V12.23Q85.58 12.27 85.39 12.36Q85.2 12.45 84.94 12.45H84.81V8.7H81.84V12.44Q81.84 12.48 81.67 12.57Q81.51 12.66 81.22 12.66H81.1V8.38ZM95.54 6.2V14.66Q95.54 15 95.45 15.26Q95.36 15.53 95.07 15.68Q94.78 15.84 94.15 15.9Q94.12 15.68 94.06 15.52Q94 15.35 93.86 15.24Q93.71 15.12 93.47 15.04Q93.23 14.97 92.79 14.9V14.74Q92.79 14.74 92.99 14.75Q93.2 14.76 93.48 14.78Q93.76 14.8 94.01 14.81Q94.26 14.82 94.36 14.82Q94.53 14.82 94.58 14.77Q94.64 14.71 94.64 14.58V5.77L95.93 5.9Q95.91 6.01 95.83 6.09Q95.75 6.17 95.54 6.2ZM90.13 8.89H93.43V9.21H90.23ZM93 8.89H92.89L93.41 8.38L94.31 9.18Q94.24 9.26 94.15 9.29Q94.06 9.32 93.87 9.34Q93.62 10.39 93.14 11.42Q92.67 12.45 91.91 13.34Q91.15 14.23 90.01 14.88L89.91 14.75Q90.79 14.03 91.41 13.08Q92.03 12.13 92.43 11.05Q92.82 9.97 93 8.89ZM95.54 7.11Q95.8 8.53 96.29 9.63Q96.77 10.72 97.42 11.54Q98.06 12.35 98.8 12.94Q99.53 13.53 100.3 13.93L100.26 14.04Q99.98 14.09 99.77 14.3Q99.56 14.51 99.45 14.81Q98.7 14.25 98.06 13.56Q97.43 12.87 96.92 11.97Q96.4 11.07 96.02 9.89Q95.64 8.71 95.41 7.18ZM98.75 7.73 99.91 8.44Q99.85 8.52 99.76 8.55Q99.68 8.58 99.49 8.54Q99.15 8.86 98.67 9.26Q98.19 9.66 97.65 10.05Q97.1 10.44 96.55 10.75L96.43 10.63Q96.86 10.2 97.31 9.68Q97.75 9.16 98.13 8.64Q98.51 8.12 98.75 7.73ZM114.49 12.44Q114.44 12.53 114.34 12.55Q114.25 12.58 114.05 12.54Q113.1 13.69 111.87 14.52Q110.65 15.35 109.22 15.9L109.12 15.71Q110.37 15.03 111.44 14.06Q112.51 13.1 113.3 11.79ZM114.23 9.45Q114.17 9.52 114.08 9.55Q113.99 9.58 113.81 9.53Q113.32 10.03 112.7 10.52Q112.09 11.01 111.43 11.44Q110.77 11.87 110.1 12.2L109.98 12.03Q110.84 11.38 111.65 10.53Q112.46 9.68 113.08 8.75ZM114.02 6.61Q113.96 6.7 113.87 6.72Q113.78 6.74 113.6 6.71Q112.9 7.39 111.98 8.03Q111.06 8.66 110.11 9.12L109.99 8.95Q110.81 8.36 111.56 7.57Q112.31 6.78 112.89 5.93ZM106.85 8.88Q107.32 8.97 107.57 9.12Q107.82 9.26 107.89 9.42Q107.96 9.59 107.9 9.73Q107.85 9.86 107.71 9.95Q107.57 10.04 107.39 10.02Q107.21 10 107.03 9.84Q107.06 9.6 106.96 9.35Q106.87 9.1 106.74 8.95ZM105.86 9.21Q105.86 9.25 105.76 9.31Q105.66 9.38 105.51 9.42Q105.36 9.47 105.19 9.47H105.07V6.26V5.88L105.91 6.26H109.16V6.57H105.86ZM105.87 12.96Q105.87 13 105.77 13.05Q105.67 13.11 105.52 13.15Q105.36 13.2 105.2 13.2H105.09V10.97V10.61L105.92 10.97H109.12V11.29H105.87ZM106.63 13.61Q106.59 13.69 106.51 13.73Q106.42 13.77 106.23 13.75Q105.95 14.2 105.44 14.68Q104.93 15.16 104.32 15.48L104.21 15.34Q104.5 15.04 104.76 14.66Q105.02 14.27 105.23 13.87Q105.44 13.47 105.55 13.14ZM107.73 14.78Q107.73 15.08 107.66 15.31Q107.58 15.55 107.36 15.69Q107.13 15.82 106.67 15.88Q106.66 15.71 106.63 15.57Q106.61 15.42 106.52 15.31Q106.44 15.23 106.28 15.16Q106.12 15.09 105.85 15.04V14.89Q105.85 14.89 105.96 14.9Q106.07 14.91 106.23 14.92Q106.39 14.92 106.53 14.93Q106.67 14.95 106.74 14.95Q106.85 14.95 106.89 14.9Q106.92 14.86 106.92 14.77V12.47H107.73ZM108.06 13.2Q108.65 13.34 109 13.55Q109.36 13.77 109.51 14Q109.67 14.23 109.69 14.44Q109.71 14.65 109.6 14.79Q109.5 14.92 109.33 14.95Q109.16 14.98 108.96 14.84Q108.92 14.56 108.75 14.27Q108.59 13.99 108.37 13.73Q108.16 13.47 107.95 13.29ZM108.63 10.97 109.03 10.54 109.92 11.21Q109.87 11.26 109.76 11.32Q109.65 11.37 109.51 11.4V12.9Q109.51 12.92 109.39 12.98Q109.28 13.04 109.13 13.08Q108.98 13.12 108.85 13.12H108.73V10.97ZM109.11 12.33V12.65H105.55V12.33ZM108.66 6.26 109.09 5.78 110.04 6.5Q109.98 6.56 109.85 6.62Q109.72 6.68 109.56 6.72V9.07Q109.56 9.1 109.45 9.16Q109.33 9.21 109.18 9.26Q109.04 9.31 108.9 9.31H108.77V6.26ZM109.06 8.53V8.85H105.49V8.53ZM109.08 7.38V7.71H105.52V7.38ZM109.73 9.35Q109.73 9.35 109.89 9.47Q110.05 9.6 110.27 9.78Q110.5 9.95 110.68 10.13Q110.63 10.3 110.39 10.3H104.32L104.23 9.98H109.22Z"/><path d="M146.16 13.75Q146.29 13.75 146.37 13.78Q146.45 13.81 146.53 13.9Q147.05 14.45 147.73 14.65Q148.41 14.86 149.45 14.86Q150.04 14.86 150.63 14.85Q151.21 14.85 151.81 14.82V14.97Q151.62 15 151.5 15.19Q151.39 15.37 151.36 15.64Q151.04 15.64 150.7 15.64Q150.35 15.64 149.99 15.64Q149.64 15.64 149.26 15.64Q148.54 15.64 148.02 15.49Q147.5 15.34 147.11 15.02Q146.72 14.7 146.37 14.21Q146.2 14 146.03 14.21Q145.93 14.35 145.73 14.59Q145.53 14.84 145.32 15.1Q145.12 15.37 144.95 15.59Q144.99 15.74 144.86 15.82L144.21 14.93Q144.47 14.79 144.76 14.59Q145.06 14.39 145.35 14.2Q145.63 14.01 145.85 13.88Q146.06 13.75 146.16 13.75ZM149.58 6.05Q149.56 6.15 149.46 6.21Q149.36 6.28 149.17 6.29Q148.97 7.05 148.62 7.76Q148.28 8.48 147.81 9.08Q147.34 9.68 146.73 10.09L146.58 9.98Q147.02 9.51 147.37 8.84Q147.71 8.17 147.96 7.37Q148.21 6.57 148.33 5.76ZM150.18 8.74 150.56 8.27 151.52 8.99Q151.47 9.05 151.35 9.12Q151.22 9.18 151.04 9.2V13.24Q151.04 13.53 150.98 13.75Q150.91 13.97 150.7 14.09Q150.49 14.22 150.05 14.26Q150.04 14.1 150.01 13.95Q149.98 13.8 149.9 13.71Q149.82 13.62 149.68 13.56Q149.54 13.49 149.3 13.45V13.28Q149.3 13.28 149.46 13.3Q149.63 13.31 149.82 13.32Q150.02 13.33 150.11 13.33Q150.29 13.33 150.29 13.15V8.74ZM143.94 6.46 144.44 5.98 145.36 6.87Q145.26 6.98 144.86 6.99Q144.71 7.32 144.47 7.8Q144.22 8.28 143.97 8.75Q143.71 9.23 143.48 9.55Q144.24 10.18 144.55 10.86Q144.86 11.54 144.86 12.17Q144.86 12.96 144.57 13.34Q144.27 13.72 143.5 13.76Q143.5 13.58 143.47 13.39Q143.43 13.21 143.37 13.13Q143.31 13.06 143.18 13.01Q143.05 12.96 142.88 12.94V12.78Q143.04 12.78 143.25 12.78Q143.45 12.78 143.55 12.78Q143.72 12.78 143.81 12.71Q143.93 12.65 143.99 12.47Q144.06 12.29 144.06 11.99Q144.06 11.4 143.87 10.8Q143.69 10.19 143.2 9.6Q143.3 9.3 143.42 8.89Q143.54 8.49 143.66 8.04Q143.78 7.6 143.89 7.18Q143.99 6.77 144.06 6.46ZM144.53 6.46V6.78H142.51V6.46ZM142.06 5.99 143 6.46H142.87V15.62Q142.87 15.67 142.69 15.79Q142.51 15.91 142.19 15.91H142.06V6.46ZM146.49 13.94 145.71 14.14V10.46H144.75L144.69 10.14H145.56L146.02 9.52L147.02 10.36Q146.97 10.42 146.85 10.48Q146.72 10.54 146.49 10.58ZM145.29 6.32Q145.82 6.67 146.12 7.03Q146.42 7.38 146.54 7.7Q146.66 8.03 146.63 8.28Q146.61 8.53 146.5 8.68Q146.38 8.82 146.21 8.82Q146.04 8.83 145.85 8.64Q145.85 8.28 145.74 7.87Q145.62 7.47 145.47 7.07Q145.31 6.68 145.15 6.38ZM150.56 11.67V11.99H148.15V11.67ZM150.56 10.18V10.5H148.15V10.18ZM150.57 8.74V9.06H148.15V8.74ZM148.48 14.03Q148.48 14.08 148.31 14.2Q148.13 14.32 147.84 14.32H147.71V8.85L147.95 8.46L148.61 8.74H148.48ZM150.89 6.51Q150.89 6.51 150.99 6.6Q151.09 6.68 151.24 6.81Q151.4 6.94 151.57 7.09Q151.74 7.23 151.88 7.38Q151.84 7.55 151.58 7.55H146.63L146.55 7.22H150.34ZM156.31 12.69Q156.41 12.69 156.46 12.66Q156.51 12.63 156.59 12.47Q156.64 12.35 156.69 12.24Q156.74 12.14 156.83 11.93Q156.92 11.71 157.1 11.28Q157.28 10.85 157.58 10.11Q157.87 9.37 158.35 8.2L158.56 8.25Q158.45 8.61 158.31 9.08Q158.17 9.54 158.02 10.03Q157.86 10.51 157.74 10.96Q157.61 11.4 157.51 11.73Q157.41 12.06 157.38 12.22Q157.32 12.45 157.28 12.69Q157.24 12.93 157.24 13.13Q157.25 13.38 157.33 13.66Q157.41 13.94 157.49 14.29Q157.57 14.64 157.54 15.1Q157.53 15.47 157.36 15.68Q157.18 15.89 156.88 15.89Q156.73 15.89 156.63 15.75Q156.52 15.61 156.5 15.33Q156.59 14.76 156.6 14.28Q156.61 13.8 156.55 13.48Q156.5 13.16 156.38 13.09Q156.27 13.01 156.14 12.98Q156.02 12.94 155.84 12.92V12.69Q155.84 12.69 156.03 12.69Q156.22 12.69 156.31 12.69ZM156.47 5.8Q157.09 5.9 157.47 6.09Q157.84 6.28 158.02 6.5Q158.2 6.73 158.22 6.93Q158.24 7.14 158.14 7.28Q158.05 7.42 157.87 7.45Q157.69 7.49 157.48 7.36Q157.4 7.1 157.21 6.83Q157.03 6.55 156.8 6.31Q156.58 6.07 156.37 5.88ZM155.84 8.28Q156.42 8.37 156.77 8.55Q157.12 8.73 157.28 8.94Q157.45 9.15 157.45 9.35Q157.46 9.54 157.36 9.68Q157.26 9.82 157.08 9.84Q156.91 9.86 156.7 9.73Q156.61 9.37 156.33 8.99Q156.05 8.61 155.74 8.38ZM158.99 10.24H161.44V10.54H158.99ZM159.01 11.69H161.45V12H159.01ZM158.3 7.28H161.11L161.58 6.61Q161.58 6.61 161.73 6.74Q161.88 6.88 162.09 7.07Q162.31 7.26 162.46 7.42Q162.42 7.6 162.19 7.6H158.39ZM157.8 13.33H161.15L161.63 12.65Q161.63 12.65 161.78 12.78Q161.93 12.91 162.14 13.1Q162.35 13.29 162.52 13.47Q162.47 13.65 162.23 13.65H157.89ZM163.07 6.55H165.08V6.87H163.07ZM163.07 8.96H165.08V9.28H163.07ZM163.07 11.44H165.06V11.76H163.07ZM164.68 6.55H164.57L164.98 6.06L165.96 6.79Q165.9 6.86 165.78 6.93Q165.65 6.99 165.5 7.01V14.77Q165.5 15.09 165.43 15.32Q165.35 15.55 165.11 15.69Q164.86 15.84 164.34 15.89Q164.32 15.69 164.28 15.53Q164.23 15.37 164.13 15.29Q164.03 15.19 163.84 15.12Q163.64 15.04 163.32 15V14.82Q163.32 14.82 163.47 14.84Q163.62 14.85 163.81 14.86Q164.01 14.88 164.19 14.89Q164.38 14.9 164.45 14.9Q164.6 14.9 164.64 14.85Q164.68 14.79 164.68 14.67ZM162.58 6.55V6.44V6.17L163.5 6.55H163.35V10.34Q163.35 11.08 163.29 11.85Q163.23 12.61 163.02 13.34Q162.81 14.06 162.38 14.72Q161.94 15.37 161.21 15.9L161.05 15.79Q161.74 15.05 162.06 14.19Q162.38 13.33 162.48 12.35Q162.58 11.38 162.58 10.34ZM159.84 5.78 161.01 5.89Q161 6 160.91 6.08Q160.82 6.16 160.64 6.18V8.96H159.84ZM159.84 11.72H160.64V15.66Q160.64 15.69 160.46 15.78Q160.28 15.87 159.98 15.87H159.84ZM158.62 8.8V8.44L159.43 8.8H161.53V9.12H159.37V12.16Q159.37 12.2 159.28 12.26Q159.18 12.32 159.04 12.36Q158.9 12.4 158.73 12.4H158.62ZM161.14 8.8H161.23L161.58 8.38L162.32 9.06Q162.26 9.13 162.15 9.18Q162.04 9.24 161.91 9.26V12.11Q161.9 12.14 161.71 12.23Q161.52 12.32 161.3 12.32H161.14ZM175.63 9.26Q175.26 10.54 174.49 11.79Q173.71 13.03 172.6 14.1Q171.48 15.16 170.05 15.94L169.92 15.79Q170.84 15.11 171.65 14.18Q172.45 13.25 173.1 12.13Q173.75 11.01 174.21 9.74Q174.68 8.48 174.9 7.11ZM174.84 7.44Q174.81 7.32 174.62 7.21Q174.42 7.1 174.12 7Q173.82 6.9 173.49 6.82Q173.15 6.73 172.84 6.65Q172.9 6.54 173 6.34Q173.11 6.15 173.22 5.95Q173.34 5.76 173.41 5.66Q173.86 5.89 174.27 6.17Q174.68 6.45 174.98 6.75Q175.29 7.05 175.36 7.33Q175.61 8.54 176.03 9.66Q176.46 10.79 177.09 11.75Q177.72 12.71 178.55 13.47Q179.38 14.22 180.41 14.7L180.37 14.86Q179.86 14.91 179.52 15.21Q179.18 15.52 179.06 15.92Q178.17 15.31 177.47 14.41Q176.77 13.5 176.25 12.39Q175.74 11.28 175.39 10.03Q175.04 8.77 174.84 7.44ZM191.84 7.37Q192.09 7.94 192.51 8.43Q192.93 8.92 193.44 9.29Q193.94 9.66 194.45 9.89L194.44 10Q194.19 10.05 194.01 10.24Q193.83 10.42 193.75 10.74Q193.05 10.23 192.52 9.39Q191.98 8.55 191.68 7.45ZM191.58 7.54Q191.16 8.55 190.4 9.34Q189.64 10.12 188.55 10.69L188.44 10.52Q189.24 9.92 189.79 9.1Q190.34 8.29 190.64 7.37H191.58ZM187.06 7.55Q186.68 8.6 185.99 9.45Q185.31 10.29 184.33 10.93L184.2 10.77Q184.91 10.08 185.41 9.2Q185.9 8.32 186.15 7.38H187.06ZM187.14 8.18Q187.76 8.26 188.14 8.43Q188.52 8.6 188.7 8.81Q188.88 9.02 188.91 9.21Q188.95 9.41 188.87 9.55Q188.78 9.7 188.61 9.73Q188.44 9.76 188.23 9.64Q188.16 9.4 187.96 9.14Q187.77 8.88 187.53 8.66Q187.29 8.43 187.06 8.28ZM187.65 5.83Q187.64 5.94 187.56 6.01Q187.47 6.08 187.26 6.11V10.79Q187.26 10.83 187.17 10.9Q187.07 10.96 186.91 11.01Q186.76 11.05 186.6 11.05H186.45V5.71ZM192.17 5.87Q192.16 5.98 192.07 6.06Q191.98 6.15 191.76 6.17V10.79Q191.76 10.83 191.66 10.9Q191.57 10.96 191.41 11.01Q191.25 11.05 191.08 11.05H190.92V5.74ZM193.3 6.7Q193.3 6.7 193.46 6.83Q193.62 6.97 193.85 7.15Q194.07 7.33 194.25 7.52Q194.21 7.7 193.96 7.7H189.28L189.19 7.37H192.79ZM188.21 6.73Q188.21 6.73 188.37 6.86Q188.53 6.99 188.74 7.17Q188.96 7.36 189.12 7.53Q189.09 7.71 188.85 7.71H184.5L184.42 7.38H187.72ZM188.64 11.25Q188.2 11.76 187.57 12.27Q186.93 12.78 186.18 13.23Q185.42 13.69 184.54 13.99L184.43 13.85Q185.17 13.44 185.86 12.88Q186.55 12.32 187.09 11.71Q187.63 11.11 187.92 10.58L189.13 11.06Q189.09 11.15 188.99 11.21Q188.88 11.26 188.64 11.25ZM187.01 12.22Q187.63 12.3 188.01 12.49Q188.39 12.68 188.58 12.89Q188.77 13.1 188.82 13.3Q188.86 13.5 188.78 13.65Q188.69 13.79 188.54 13.82Q188.39 13.86 188.19 13.75Q188.1 13.48 187.89 13.21Q187.68 12.94 187.42 12.71Q187.17 12.47 186.91 12.32ZM191.58 11.54 192.09 11.05 193.03 11.88Q192.96 11.95 192.84 11.97Q192.71 12 192.5 12.01Q191.68 13.11 190.56 13.87Q189.45 14.64 187.97 15.13Q186.49 15.62 184.56 15.87L184.48 15.69Q186.18 15.3 187.52 14.76Q188.87 14.23 189.9 13.45Q190.94 12.67 191.66 11.54ZM192.08 11.54V11.87H187.42L187.78 11.54Z"/></g></svg></div>
      <svg id="ma-moon" viewBox="0 0 50 50" preserveAspectRatio="none"><g fill="none" stroke="var(--ma-ink)"><path d="M21 11A14.2 14.2 0 1 0 39.7 29Q29 35 22.6 27Q17 20 21 11Z" stroke-width="1.55"/><path d="M16.6 38.5Q9 34.1 8 27M12.5 19.5Q9.5 30.7 19.3 36M25 37L28 36" stroke-width=".62"/><path d="M31 5Q31.6 15.4 39 17Q31.6 17.8 31 27Q30.3 17.8 23 17Q30 16.5 31 5Z" fill="var(--ma-accent)" stroke="none"/><circle cx="31" cy="17" r="1.55" fill="var(--ma-shine)" stroke="none"/><circle cx="41.3" cy="10.7" r="1.2" fill="var(--ma-ink)" stroke="none"/><path d="M38.7 24H43M40.9 21.8V26M24 40V44.5" stroke-width=".86"/><circle cx="13.5" cy="13" r="1.35" stroke-width=".7"/></g></svg><svg id="ma-sun" viewBox="0 0 50 50" preserveAspectRatio="none"><g fill="none" stroke="var(--ma-ink)"><circle cx="25" cy="25" r="8.2" stroke-width="1.3"/><circle cx="25" cy="25" r="11.4" stroke-width=".86" stroke-dasharray=".7 2.55"/><circle cx="25" cy="25" r="3.5" fill="var(--ma-accent)" stroke-width=".68"/><path d="M25 3L26.3 14H23.7ZM25 47L26.3 36H23.7ZM3 25L14 23.7V26.3ZM47 25L36 26.3V23.7Z" fill="var(--ma-ink)" stroke="none"/><path d="M10 10L16 16M40 40L34 34M10 40L16 34M40 10L34 16" stroke-width="1.15"/><path d="M9 18L12 19M9 32L12 31M38 19L41 18M38 31L41 32M18 9L19 12M31 38L32 41M31 12L32 9M19 38L18 41" stroke-width=".7"/></g></svg>
    </div>
    <button id="maree-enter" type="button" aria-label="轻触水影，随潮入梦" disabled></button>
    <button id="maree-phase" type="button" aria-label="切换昼夜" disabled></button>
  </section>`);
  const film=$('#maree'),enter=$('#maree-enter'),change=$('#maree-phase');
  const cover=$('#ma-wait');
  const assets=Promise.allSettled([
    boot,document.fonts.ready,...Array.from(film.querySelectorAll('img'),img=>img.decode())
  ]);
  let canvas=$('#ma-scene'),worker,workerUrl,receive,gesture,done=false;
  const size=()=>({width:film.clientWidth||390,height:film.clientHeight||844,density:devicePixelRatio||1});
  const observer=new ResizeObserver(()=>send({type:'size',...size()}));
  function visibility(){
    send({type:'hide',value:document.hidden});
    if(film.dataset.shot==='entering'){
      for(const a of film.getAnimations({subtree:true}))document.hidden?a.pause():a.play();
    }
  }
  function finish(){
    if(done)return;
    done=true;observer.disconnect();document.removeEventListener('visibilitychange',visibility);
    if(worker)worker.terminate();else if(receive)receive({type:'stop'});
    if(workerUrl)URL.revokeObjectURL(workerUrl);
    close();
  }
  function reveal(){
    if(done)return;
    film.dataset.shot='intro';change.disabled=enter.disabled=false;
    cover.remove();send({type:'play'});
  }
  function notify(phase){
    if(done)return;
    if(phase==='ready'){
      if(cover.isConnected){
        // Composite the real first frame under the cover, without running the intro.
        film.dataset.shot='primed';
        assets.then(()=>requestAnimationFrame(()=>requestAnimationFrame(reveal)));
      }else reveal();
      if(workerUrl){URL.revokeObjectURL(workerUrl);workerUrl=null;}
    }else if(phase==='idle'){
      if(film.dataset.shot==='intro')film.dataset.shot='idle';
    }else if(phase==='failed'&&worker&&film.dataset.shot==='loading'){
      mainThread();
    }else finish();
  }
  function send(m,transfer){
    if(done)return;
    if(worker)worker.postMessage(m,transfer);
    else receive(m).catch(finish);
  }
  function begin(target){
    const night=dark(),i=+night;
    gesture=null;change.disabled=enter.disabled=true;film.dataset.shot='loading';
    change.setAttribute('aria-label',night?'切换到白天':'切换到夜晚');
    film.classList.toggle('noct',night);
    const url=name=>new URL(name+'.webp',import.meta.url).href;
    const art={water:url('water'+i),light:url('light'+i)};
    if(target){art.red=url('swim0');art.pearl=url('swim1');}
    send({type:'load',canvas:target,night,art,freeze:reduced.matches,hidden:document.hidden,...size()},target&&worker?[target]:[]);
  }
  function mainThread(){
    if(worker){
      worker.terminate();worker=null;
      const replacement=canvas.cloneNode(false);canvas.replaceWith(replacement);canvas=replacement;
    }
    receive=mareeStage(notify);begin(canvas);
  }
  change.onclick=()=>{document.getElementById('theme-drop').click();begin();};
  // Disturb the reflection on contact, not after click. A stroke can play
  // with the water indefinitely; only a tap walks through the door.
  function disturb(e,power){
    const b=gesture.box,x=420*(e.clientX-b.left)/b.width,y=880*(e.clientY-b.top)/b.height;
    if(y>=524&&!reduced.matches)send({type:'wake',x,y,power});
  }
  enter.onpointerdown=e=>{
    if(enter.disabled||e.button!==0||e.isPrimary===false)return;
    gesture={id:e.pointerId,x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,box:film.getBoundingClientRect(),moved:false};
    if(enter.hasPointerCapture(e.pointerId)===false&&e.isTrusted)enter.setPointerCapture(e.pointerId);
    disturb(e,1.32);
  };
  enter.onpointermove=e=>{
    if(!gesture||gesture.id!==e.pointerId||!e.buttons)return;
    if(Math.hypot(e.clientX-gesture.x,e.clientY-gesture.y)>8)gesture.moved=true;
    if(Math.hypot(e.clientX-gesture.px,e.clientY-gesture.py)<7)return;
    gesture.px=e.clientX;gesture.py=e.clientY;disturb(e,.72);
  };
  enter.onpointercancel=()=>{gesture=null;};
  function push(x,y){
    if(reduced.matches){finish();return;}
    const night=dark(),theme=night?'.ma-night':'.ma-day';
    const plane=k=>film.querySelector('.ma-'+k+theme);
    const hinge=plane('door').firstElementChild,eye=hinge.querySelector('.ma-eye');
    const start=eye&&new DOMMatrixReadOnly(getComputedStyle(eye).transform);
    const handoff=480,duration=night?2340:2160;
    // Let the touch and the fish play out as the handle turns. Only the
    // architecture travels through the lens; never scale the live canvas.
    sp.classList.add('ibo-clear');
    film.dataset.shot='entering';send({type:'enter',handoff});
    canvas.animate([{opacity:1},{opacity:0}],{delay:handoff-200,duration:200,fill:'forwards'});
    const camera=$('#ma-camera').animate([{transform:'scale(1)'},{transform:'scale(7.04)'}],
      {delay:handoff,duration:duration-handoff,easing:'cubic-bezier(.55,0,.72,1)',fill:'both'});
    plane('well').animate([{opacity:1},{opacity:0}],{delay:duration*.42,duration:duration*.34,easing:'ease-in-out',fill:'forwards'});
    hinge.animate(['0','90'].map(a=>({transform:`perspective(150px) rotateY(${a}deg)`})),
      {delay:night?310:170,duration:night?1260:1180,easing:'ease-in-out',fill:'both'});
    hinge.querySelector('.ma-lever').animate([{transform:'rotate(0)'},{transform:'rotate(-29deg)'}],
      {delay:60,duration:290,easing:'ease-in-out',fill:'forwards'});
    if(eye){
      const gaze=`translate(${(x-.5)*10}%,${(y-.5)*13}%)`;
      eye.animate([{transform:`translate(${start.e}px,${start.f}px) scaleY(${start.d})`},
        {offset:.36,transform:gaze+' scaleY(1)'},{offset:.63,transform:gaze+' scaleY(1)'},{transform:gaze+' scaleY(0)'}],
        {duration:550,fill:'both'});
    }
    camera.onfinish=finish;
  }
  enter.onclick=e=>{
    if(enter.disabled)return;
    const finger=gesture;gesture=null;
    if(e.detail&&finger?.moved)return;
    if(film.dataset.shot!=='idle')return;
    const b=film.getBoundingClientRect();
    const x=e.detail?(e.clientX-b.left)/b.width:.5,y=e.detail?(e.clientY-b.top)/b.height:.74;
    if(!finger||y<524/880)send({type:'wake',x:420*x,y:y<524/880?585:880*y,power:1.24});
    change.disabled=enter.disabled=true;push(x,y);
  };
  try{
    const source=`'use strict';const receive=(${mareeStage.toString()})(s=>postMessage(s));
      onmessage=e=>receive(e.data).catch(()=>postMessage('failed'));`;
    workerUrl=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
    worker=new Worker(workerUrl);
    worker.onmessage=e=>notify(e.data);worker.onerror=()=>notify('failed');
    begin(canvas.transferControlToOffscreen());
  }catch(error){mainThread();}
  observer.observe(film);document.addEventListener('visibilitychange',visibility);
}
