versions.push({
 id:'v1',
 name:"Tamsus ekranas",
 screen:'linear-gradient(#263c5e,#0c172e)', eye:'#39cfff',
 video:'versions/v1.mp4',
 vs:`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform mat3 turn;
uniform float height;
uniform float zoom;
out vec3 localPos;
out vec3 vNorm;
out vec3 vPos;
void main(){
    localPos = position;
    vNorm = turn*normal;
    vPos = turn*position;
    gl_Position=vec4((vPos.xy+vec2(0.,height))*zoom, -.8*vPos.z,1.);
}`,
 fs:`#version 300 es
precision highp float;
precision highp int;
in vec3 localPos;
in vec3 vNorm;
in vec3 vPos;
uniform int material;
uniform vec4 eyes;
uniform float blink;
uniform float energy;
out vec4 outColor;
float sat(float v){return clamp(v,0.,1.);}
float peak(vec3 v,vec3 p,float power){return pow(sat(dot(v,normalize(p))),power);}
float s(float a,float b,float v){return smoothstep(a,b,v);}
float sq(float x){return x*x;}
const bool blueEyes=true, redPalette=false;
const vec3 eyeLight=vec3(.014,.30,.71);
const vec3 leftCore=vec3(.639,.935,1.),leftEdge=vec3(.099,.725,1.);
const vec3 rightCore=vec3(.421,.86,1.),rightEdge=vec3(.031,.60,1.);
${emotionShader}
void main(){
    beginMotion();
    vec3 N=normalize(vNorm);
    vec3 R=reflect(vec3(0,0,-1),N);
    float edge=pow(1.-sat(N.z),3.);
    float radius=length(localPos.xy);
    float key=peak(N,vec3(-.34,.83,.5),1.85);
    float side=peak(N,vec3(.82,.36,.33),2.1);
    float strip=peak(R,vec3(-.32,.90,.38),10.);
    float bottom=peak(R,vec3(.41,-.73,.14),10.);
    float softbox=peak(R,vec3(-.9,.45,.18),12.);
    vec3 col;
    if(material==0){
        float h=s(-.47,.98,N.y+.08*N.x);
        col=mix(vec3(.701,.684,.663),vec3(.892,.876,.862),h);
        col+=vec3(.056,.067,.081)*key+vec3(.054,.065,.078)*side;
        col+=.035*strip+.031*bottom+.028*softbox;
        col+=vec3(.021,.031,.048)*peak(N,vec3(.34,-.9,.1),5.);
        col+=vec3(.14,.16,.19)*pow(sat(1.-N.z),2.)*(.92+.40*N.y);
        col+=vec3(.028,.046,.069)*peak(N,vec3(-.90,.2,-.22),7.);
        col-=vec3(.09,.084,.066)*exp(-abs(localPos.z-.7002)*110.);
        col-=.019*pow(1.-sat(dot(N,vPos)),.40);
        col=min(col,vec3(.936))+.065*(1.-exp(-max(vec3(0.),col-.936)*13.));
        col=illuminateShell(col);
    }else if(material==4){
        col=vec3(0.);
        col=animateGlass(col,N,R,edge);
    }else{
        float spot=peak(R,vec3(.89,.18,.43),18.);
        float shade=.74+.25*N.y+.17*R.x+.19*R.z;
        float light=strip*.35+bottom*.40+softbox*.31+spot*.14;
        light+=.42*peak(R,vec3(.48,.82,-.34),13.)+.35*peak(R,vec3(.46,-.71,-.35),12.);
        vec3 blue=vec3(.25,.414,.59);
        if(material==2)blue=vec3(.179,.305,.455);
        if(material==3)blue=vec3(.34,.55,.788);
        if(material==5)blue=vec3(.134,.345,.605);
        if(material==6)blue=vec3(.042,.083,.15);
        col=blue*shade;
        col+=vec3(.641,.838,1.)*light*(material==6?.15:1.);
        col+=vec3(.25,.54,.79)*edge*(material==6?.09:.3);
        if(material==2)col*=.72+.28*s(.600,.654,radius);
        col=illuminateTrim(col,radius,N,light);
    }
    outColor=vec4(col,1.);
}`
});
