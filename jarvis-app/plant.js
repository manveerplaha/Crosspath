// Use the same grouped OBJ for the built-in model and downloadable asset.
const offsets=[-44,-21,0,34,60]
export function plant(refresh,notify){
 const canvas=document.createElement('canvas')
 let mesh,gl,failed=false,loading=false,render
 function build(text){
  let vertices=[null],faces=[],part=-1
  for(const l of text.split('\n')){
   let [k,...a]=l.split(' ')
   if(k==='o')part++
   if(k==='v'){
    const [x,y,z,v,g]=a.map(Number)
    vertices.push([x/139,(y-105)/139,z/139,g>.75?2:v,offsets[part]/139])
   }
   if(k==='f')faces.push(a.map(Number))
  }
  mesh={vertices,faces}
  try{gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false});if(gl)render=setup(gl,mesh)}catch(e){console.warn(e)}
 }
 function load(){
  if(mesh||loading)return
  loading=true
  fetch('Plant-Doctor.obj').then(r=>{if(!r.ok)throw Error();return r.text()}).then(build).catch(()=>{failed=true;notify('Plant Doctor could not load. Reopen Lab to retry.')}).finally(()=>{loading=false;refresh()})
 }
 function draw(ctx,w,h,x,y,size,a,b,gap){
  if(!mesh){ctx.fillStyle='#fa914d';ctx.fillText(failed?'Model unavailable':'Loading Plant Doctor…',x-64,y);return}
  size*=1.02/(1+.26*gap)
  if(render&&!gl.isContextLost()){
   if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
   render(w,h,x,y,size,a,b,gap)
   ctx.drawImage(canvas,0,0);return
  }
  const p=mesh.vertices.map(v=>{
   if(!v)return
   let [X,Y,Z,k,d]=v;Y+=gap*d
   const H=X*Math.cos(a)-Z*Math.sin(a),L=Z*Math.cos(a)+X*Math.sin(a),U=Y*Math.cos(b)-L*Math.sin(b),D=L*Math.cos(b)+Y*Math.sin(b),s=size/(1-.13*D)
   return [x+s*H,y-s*U,D,k]
  })
  const list=mesh.faces.map(f=>[f.reduce((n,i)=>n+p[i][2],0)/f.length,f]).sort((a,b)=>a[0]-b[0])
  ctx.lineWidth=.72
  for(const [z,f] of list){
   const v=p[f[0]][3]
   ctx.beginPath();for(const i of f)ctx.lineTo(p[i][0],p[i][1]);ctx.closePath()
   ctx.fillStyle=v>1?'#ffdf90':'rgb('+(18+v*130)+' '+(12+v*51)+' 11)'
   ctx.fill();ctx.strokeStyle='rgba(255,128,54,'+(.23+.56*v)+')';ctx.stroke()
  }
 }
 return {draw,load}
}
function setup(g,{vertices,faces}){
 const vs=`attribute vec3 pos;attribute vec3 norm;attribute vec2 info;
 uniform vec4 cam;uniform vec4 rotate;uniform float gap;
 varying float m;varying vec3 normal;varying float depth;
 vec3 turn(vec3 p){
  float z=dot(p.xz,rotate.yx);
  return vec3(p.x*rotate.x-p.z*rotate.y,p.y*rotate.z-z*rotate.w,p.y*rotate.w+z*rotate.z);
 }
 void main(){
  vec3 p=turn(pos+vec3(0.,info.y*gap,0.));normal=turn(norm);
  m=info.x;depth=p.z;
  float w=1.-.13*p.z;
  gl_Position=vec4(cam.xy*w+p.xy*cam.zw,-.35*p.z,w);
 }`
 const fs=`precision mediump float;
 varying float m;varying vec3 normal;varying float depth;uniform float edge;
 void main(){
  vec3 n=normalize(normal);
  float l=.50+.5*dot(n,normalize(vec3(-.4,.85,.55)));
  float rim=pow(1.-abs(n.z),3.);
  float grid=step(.76,fract(gl_FragCoord.y*.31))*step(.66,fract(gl_FragCoord.x*.31));
  vec3 copper=vec3(1.,.37,.095);
  vec3 col=vec3(.058,.041,.042)+copper*(m*(.07+.63*l*l+.13*grid)+.105*rim);
  col+=vec3(1.,.66,.29)*pow(l,18.)*.32*m;
  if(edge>.5)col=vec3(1.,.42,.128)*(.32+.73*m+.11*depth);
  if(m>1.5)col=vec3(1.,.89,.56);
  gl_FragColor=vec4(col,1.);
 }`
 const prog=g.createProgram()
 for(const [type,src] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
  const s=g.createShader(type);g.shaderSource(s,src);g.compileShader(s)
  if(!g.getShaderParameter(s,g.COMPILE_STATUS))throw Error(g.getShaderInfoLog(s));g.attachShader(prog,s)
 }
 g.linkProgram(prog);if(!g.getProgramParameter(prog,g.LINK_STATUS))throw Error(g.getProgramInfoLog(prog))
 g.useProgram(prog)
 const triangles=[],edges=[]
 for(const f of faces){
  const P=vertices[f[0]],A=vertices[f[1]].map((v,i)=>v-P[i]),B=vertices[f[2]].map((v,i)=>v-P[i])
  const N=[A[1]*B[2]-A[2]*B[1],A[2]*B[0]-A[0]*B[2],A[0]*B[1]-A[1]*B[0]],d=Math.hypot(...N)||1
  const add=(array,j)=>{const [x,y,z,v,h]=vertices[f[j]];array.push(x,y,z,N[0]/d,N[1]/d,N[2]/d,v,h)}
  for(let i=1;i<f.length-1;i++){add(triangles,0);add(triangles,i);add(triangles,i+1)}
  for(let i=0;i<f.length;i++){add(edges,i);add(edges,(i+1)%f.length)}
 }
 const total=triangles.length/8,count=edges.length/8
 g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());g.bufferData(g.ARRAY_BUFFER,new Float32Array(triangles.concat(edges)),g.STATIC_DRAW)
 for(const [name,n,offset] of [['pos',3,0],['norm',3,12],['info',2,24]]){
  const id=g.getAttribLocation(prog,name);g.enableVertexAttribArray(id);g.vertexAttribPointer(id,n,g.FLOAT,false,32,offset)
 }
 const [cam,rot,gap,edge]=['cam','rotate','gap','edge'].map(k=>g.getUniformLocation(prog,k))
 g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.polygonOffset(1,1)
 return (w,h,x,y,size,a,b,explode)=>{
  g.viewport(0,0,w,h);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
  g.uniform4f(cam,2*x/w-1,1-2*y/h,2*size/w,2*size/h)
  g.uniform4f(rot,Math.cos(a),Math.sin(a),Math.cos(b),Math.sin(b));g.uniform1f(gap,explode)
  g.enable(g.POLYGON_OFFSET_FILL);g.uniform1f(edge,0);g.drawArrays(g.TRIANGLES,0,total)
  g.disable(g.POLYGON_OFFSET_FILL);g.uniform1f(edge,1);g.drawArrays(g.LINES,total,count)
 }
}
