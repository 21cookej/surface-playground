import { cell, start, travel, turn } from './math.js';
const $ = id => document.getElementById(id), canvas = $('c');
const gl = canvas.getContext('webgl');
const fragment = `precision highp float;
uniform vec2 size;uniform vec4 frame[4],normals[12];uniform int count,dim;uniform float s,scale,view,line;
float form(vec4 a,vec4 b){return dot(a.xyz,b.xyz)+s*a.w*b.w;}
float side(vec4 p,vec4 n){return s==0.?dot(p,n):form(p,n);}
vec4 refl(vec4 p,vec4 n){vec4 m=n;if(s==0.)m.w=0.;return p-2.*side(p,n)*m;}
float C(float t){return s>0.?cos(t):s<0.?(exp(t)+exp(-t))*.5:1.;}
float S(float t){return s>0.?sin(t):s<0.?(exp(t)-exp(-t))*.5:t;}
vec3 tint(){return s>0.?vec3(1.,.46,.12):s<0.?vec3(.07,.59,.96):vec3(.57,.6,.58);}
void main(){
 vec2 xy=(gl_FragCoord.xy*2.-size)/size.y;
 if(dim==2){
  float r=length(xy),t=min(r*view*scale,6.);
  vec4 v=(frame[0]*xy.x+frame[2]*0.+frame[1]*xy.y)/max(r,.0001);
  vec4 p=frame[3]*C(t)+v*S(t);float flips=0.;
  for(int k=0;k<40;k++){bool moved=false;
   for(int i=0;i<12;i++){if(i>=count)break;if(side(p,normals[i])>0.){p=refl(p,normals[i]);flips+=1.;moved=true;}}
   if(!moved)break;}
  float edge=9.;for(int i=0;i<12;i++){if(i>=count)break;edge=min(edge,-side(p,normals[i]));}
  vec3 col=mix(vec3(.88),tint(),mod(flips,2.)<.5?.75:.5);
  if(edge<line*scale)col=vec3(.12,.17,.2);
  if(s<0.)col=mix(col,tint()*.85,smoothstep(2.8,5.,t));
  if(r<.025)col=vec3(.85,.03,.05);
  gl_FragColor=vec4(col,1.);return;
 }
 vec4 p=frame[3],v=normalize(vec4(xy*.7,1.,0.));
 v=frame[0]*v.x+frame[1]*v.y+frame[2]*v.z;
 float total=0.;vec3 col=vec3(.08,.12,.16);int last=-1;
 for(int k=0;k<14;k++){
  float best=1e5;int hit=-1;
  for(int i=0;i<12;i++){if(i>=count)break;if(i==last)continue;
   float a=side(v,normals[i]);if(a<=0.)continue;
   float q=max(0.,-side(p,normals[i])/a),t=q;
   if(s>0.)t=atan(q);else if(s<0.){if(q>=.9999)continue;t=.5*log((1.+q)/(1.-q));}
   if(t<best){best=t;hit=i;}}
  if(hit<0)break;
  vec4 h=p*C(best)+v*S(best);v=v*C(best)-p*s*S(best);p=h;total+=best;
  float edge=9.;
  for(int i=0;i<12;i++){if(i>=count)break;if(i!=hit)edge=min(edge,-side(p,normals[i]));}
  if(edge<line*scale){col=mix(col,tint(),exp(-total/max(.1,view*scale*.5)));break;}
  for(int i=0;i<12;i++){if(i==hit){v=refl(v,normals[i]);p=refl(p,normals[i]);}}
  last=hit;
 }
 gl_FragColor=vec4(col,1.);
}`;
const program = gl.createProgram();
for (const [type, source] of [[gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'], [gl.FRAGMENT_SHADER, fragment]]) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { $('info').textContent = gl.getShaderInfoLog(shader); throw Error('shader'); }
  gl.attachShader(program, shader);
}
gl.linkProgram(program);
gl.useProgram(program);
gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
const u = name => gl.getUniformLocation(program, name);
const options = {
  2: [[3, 'Elliptic: triangles, three 90° corners'], [4, 'Flat: squares'], [5, 'Hyperbolic: pentagons, five 90° corners'], [6, 'Hyperbolic: hexagons'], [8, 'Hyperbolic: octagons'], [12, 'Hyperbolic: 12-gons']],
  3: [[3, 'Elliptic: tetrahedra (triangle faces)'], [4, 'Flat: cubes'], [5, 'Hyperbolic: dodecahedra (pentagon faces)']]
};
let dim = 2, world, frame = start();
const keys = new Set();
function build() {
  world = cell(dim, +$('shape').value);
  frame = start();
  $('bend').disabled = !world.s;
  $('info').textContent = world.s > 0 ? 'Positive curvature. The world closes on itself.' : world.s < 0 ? 'Negative curvature. Space opens out faster than flat space.' : 'Zero curvature.';
}
function setDim(n) {
  dim = n;
  $('d2').setAttribute('aria-pressed', n === 2);
  $('d3').setAttribute('aria-pressed', n === 3);
  $('shape').replaceChildren(...options[n].map(([v, label]) => new Option(label, v)));
  $('shape').value = 5;
  build();
}
$('d2').onclick = () => setDim(2);
$('d3').onclick = () => setDim(3);
$('shape').onchange = build;
addEventListener('keydown', e => {
  if (/INPUT|SELECT/.test(e.target.tagName)) return;
  if (e.code === 'KeyR') frame = start();
  if (e.code.startsWith('Arrow')) e.preventDefault();
  keys.add(e.code);
});
addEventListener('keyup', e => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
let drag = null;
canvas.onpointerdown = e => { drag = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId); };
canvas.onpointerup = canvas.onpointercancel = () => drag = null;
canvas.onpointermove = e => {
  if (!drag) return;
  const dx = (e.clientX - drag[0]) * .005, dy = (e.clientY - drag[1]) * .005;
  if (dim === 3) { turn(frame, 2, 0, dx); turn(frame, 2, 1, -dy); }
  else turn(frame, 1, 0, dx);
  drag = [e.clientX, e.clientY];
};
let last = performance.now();
function tick(now) {
  const dt = Math.min(.05, (now - last) / 1000);
  last = now;
  const axis = (a, b) => (keys.has(a) ? 1 : 0) - (keys.has(b) ? 1 : 0);
  const scale = world.s ? Math.sqrt(+$('bend').value) : .5;
  const step = dt * +$('speed').value * scale;
  const forward = axis('KeyW', 'KeyS'), yaw = axis('KeyD', 'KeyA') * dt * 1.4;
  if (forward) travel(frame, dim === 2 ? 1 : 2, forward * step, world);
  if (axis('KeyE', 'KeyQ')) travel(frame, 0, axis('KeyE', 'KeyQ') * step, world);
  if (yaw) turn(frame, dim === 2 ? 1 : 2, 0, yaw);
  if (dim === 3) {
    turn(frame, 2, 1, axis('ArrowUp', 'ArrowDown') * dt);
    turn(frame, 2, 0, axis('ArrowRight', 'ArrowLeft') * dt);
  }
  const w = Math.round(innerWidth * .7), h = Math.round(innerHeight * .7);
  if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u('size'), w, h);
  gl.uniform4fv(u('frame'), frame.flat());
  const normals = new Float32Array(48);
  normals.set(world.normals.flat());
  gl.uniform4fv(u('normals'), normals);
  gl.uniform1i(u('count'), world.normals.length);
  gl.uniform1i(u('dim'), dim);
  for (const [name, value] of [['s', world.s], ['scale', scale], ['view', +$('view').value], ['line', +$('line').value]]) gl.uniform1f(u(name), value);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  requestAnimationFrame(tick);
}
setDim(2);
requestAnimationFrame(tick);
