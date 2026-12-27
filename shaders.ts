/** Small shaders for the Playvo scene. Paint positions use "units": x to the right, y down, 0 at the top left. */
const RECT = "attribute vec2 a;uniform vec4 uBox;uniform vec2 uSize;varying vec2 p;void main(){p=mix(uBox.xy,uBox.zw,a);vec2 q=p/uSize;gl_Position=vec4(q.x*2.-1.,1.-q.y*2.,0.,1.);}";
const COMMON = `precision highp float;varying vec2 p;uniform float uPx;
const vec3 CREAM=vec3(1.,.976,.945);
float smin(float a,float b,float k){float x=max(k-abs(a-b),0.)/k;return min(a,b)-x*x*k*.25;}
vec3 lit(vec3 c,vec2 n,float z){
  vec3 N=normalize(vec3(n*(1.-z),.35+z*.9)),L=normalize(vec3(-.45,-.75,.75)),H=normalize(L+vec3(0.,0.,1.));
  return c*(.74+.42*max(dot(N,L),0.))+pow(max(dot(N,H),0.),46.)*.75*(1.-z*.7);
}
void over(inout vec4 o,vec3 c,float a){o=vec4(c*a+o.rgb*(1.-a),a+o.a*(1.-a));}
`;
/** The paint along the top. Each tile knows the 4 nearest columns (x, length, radius, lean) and up to 5 swelling drops. */
export const PAINT = [RECT, `${COMMON}uniform vec4 uCol[4];uniform vec4 uDrop[5];uniform float uTop,uTime;uniform vec3 uColor;
float goo(vec2 q){
  float d=q.y-uTop-.035-.012*sin(q.x*4.+uTime*.5);
  for(int i=0;i<4;i++){
    vec4 c=uCol[i];vec2 a=vec2(c.x,uTop),b=vec2(c.x+c.w,uTop+max(c.y,.001)),v=b-a;
    float h=clamp(dot(q-a,v)/dot(v,v),0.,1.);
    d=smin(d,length(q-a-v*h)-c.z*(1.-.25*h*(1.-h)*4.*min(1.,c.y*2.)),.13);
  }
  for(int i=0;i<5;i++)if(uDrop[i].z>0.)d=smin(d,length(q-uDrop[i].xy)-uDrop[i].z,max(.001,uDrop[i].w));
  return d;
}
void main(){
  float d=goo(p),e=.004;if(d>.05)discard;
  vec4 o=vec4(0.);
  if(d>-uPx)over(o,vec3(.08,.19,.36),.17*smoothstep(.022,-.02,goo(p-vec2(.008,.02))));
  if(d<uPx){
    vec2 n=vec2(goo(p+vec2(e,0.))-d,goo(p+vec2(0.,e))-d)/e;
    vec3 c=lit(uColor,n,clamp(-d/.036,0.,1.));
    c=mix(c,CREAM,.95*smoothstep(.0045+uPx,.0045-uPx,abs(d+.02))*smoothstep(.8,.93,n.y));
    over(o,c,smoothstep(uPx,-uPx,d));
  }
  gl_FragColor=o;
}`];
/** One round thing: a falling drop, a puddle or a confetti dot. uBlob = centre and half sizes. */
export const BLOB = [RECT, `${COMMON}uniform vec4 uBlob;uniform vec3 uColor;uniform float uShade;
float el(vec2 q){return(length((q-uBlob.xy)/uBlob.zw)-1.)*min(uBlob.z,uBlob.w);}
void main(){
  float d=el(p);vec4 o=vec4(0.);
  over(o,vec3(.08,.19,.36),uShade*.17*smoothstep(.016,-.012,el(p-vec2(.008,.02))));
  if(d<uPx){vec2 n=normalize((p-uBlob.xy)/(uBlob.zw*uBlob.zw)+1e-5);over(o,lit(uColor,n,clamp(-d/min(uBlob.z,uBlob.w),0.,1.)),smoothstep(uPx,-uPx,d));}
  gl_FragColor=o;
}`];
/** The green hill and the orange corners of the business card. */
export const GROUND = [RECT, `${COMMON}uniform vec2 uSize;uniform float uTime,uHill,uSink;
float corner(vec2 q){
  float W=uSize.x,x=min(q.x,W-q.x),s=q.x<W*.5?0.:1.7,k=min(1.,W*.8);vec2 v=vec2(x+uSink,uSize.y-q.y);
  float d=length(v-vec2(0.,.2+.008*sin(uTime*.8+s))*k)-.085*k;
  d=smin(d,length(v-vec2(.17+.008*cos(uTime*.7+s),0.)*k)-.085*k,.03);
  return smin(d,length(v)-.13*k,.13);
}
void main(){
  float g=p.y-(uHill+.13*pow(abs(p.x/uSize.x*2.-1.),2.6)+uSink),e=.004;vec4 o=vec4(0.);
  vec3 c=mix(lit(vec3(.27,.57,.15),vec2(0.,-1.),clamp(g/.035,0.,1.)),lit(vec3(.45,.72,.25),vec2(0.,-1.),clamp((g-.045)/.03,0.,1.)),smoothstep(.045-uPx,.045+uPx,g));
  over(o,c,smoothstep(-uPx,uPx,g));
  if(min(p.x,uSize.x-p.x)<.36){
    float k=corner(p);
    over(o,vec3(.1,.2,.05),.22*smoothstep(.05,0.,k)*o.a*step(0.,k));
    if(k<uPx){
      vec2 n=vec2(corner(p+vec2(e,0.))-k,corner(p+vec2(0.,e))-k)/e;
      vec3 oc=mix(lit(vec3(.957,.66,.13),n,clamp(-k/.04,0.,1.)),CREAM,smoothstep(.0075+uPx,.0075-uPx,abs(k+.036)));
      over(o,oc,smoothstep(uPx,-uPx,k));
    }
  }
  gl_FragColor=o;
}`];
/** Letters and balloons: glossy vinyl. */
export const SOLID = ["attribute vec3 a;attribute vec3 n;uniform mat4 uM;uniform mat4 uVP;uniform float uK;varying vec3 N;varying vec3 P;void main(){vec4 w=uM*vec4(a*uK,1.);P=w.xyz;N=mat3(uM[0].xyz,uM[1].xyz,uM[2].xyz)*n;gl_Position=uVP*w;}",
  `precision highp float;varying vec3 N;varying vec3 P;uniform vec3 uColor;
void main(){
  vec3 n=normalize(N),v=normalize(vec3(0.,0.,15.)-P),l=normalize(vec3(-.4,.7,.75)),h=normalize(l+v);
  float d=max(dot(n,l),0.),f=pow(1.-max(dot(n,v),0.),3.);
  vec3 c=uColor*(.74+.34*d+.08*n.y);
  c+=pow(max(dot(n,h),0.),60.)*.6+smoothstep(.75,.95,dot(reflect(-v,n),normalize(vec3(-.3,.9,.35))))*.16+f*.12;
  gl_FragColor=vec4(c,1.);
}`];
