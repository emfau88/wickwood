#version 300 es
precision highp float;precision highp int;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec3 c;layout(location=3) in float e;
uniform mat4 vp,m;uniform float tm;uniform int kind;out vec3 pos,N,col;out float em;
void main(){vec4 w=m*vec4(p,1.);if(kind==2){float a=sin(w.x*.34+w.z*.18+tm*1.6);w.x+=a*.065;w.z+=a*.035;}pos=w.xyz;N=mat3(m)*n;col=c;em=e;gl_Position=vp*w;}