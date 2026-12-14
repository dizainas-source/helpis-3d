versions.push({
 id:'v4',
 name:"Raudona",
 palette:"crimson",
 screen:'radial-gradient(circle,transparent 58%,#961417 60%,#540d0c 72%),linear-gradient(#900e0e,#c91d21)', eye:'#fff',
 video:'versions/v4.mp4',
 vs:`#version 300 es
precision highp float;
layout(location=0) in vec3 position;
layout(location=1) in vec3 normal;
uniform mat3 turn;
uniform int material;
uniform float height;
uniform float zoom;
out vec3 localPos;
out vec3 vNorm;
out vec3 vPos;
void main(){
    localPos = position;
    // Widen the opening along the sphere, keeping the outer shell and side seams round.
    vec3 pos=position, n=normal;
    // Shrink the bezel cross-section toward its outer seat. The glass and
    // the inner lip share this transform so the lens stays seated on turns.
    const float angle=.153;
    const float widthFactor=.56;
    const vec2 seat=vec2(.714,.697);
    const mat2 tilt=mat2(cos(angle),-sin(angle),sin(angle),cos(angle));
    if(material==4){
        const vec2 rim=vec2(.599,.7279);
        vec2 newRim=tilt*mix(seat,rim,widthFactor);
        float scale=newRim.x/rim.x;
        pos.xy*=scale;
        pos.z=(pos.z-rim.y)*scale+newRim.y;
    }else if(pos.z>.42){
        float a=angle*smoothstep(.42,.66,pos.z);
        vec2 radial=normalize(pos.xy);
        mat2 rotation=mat2(cos(a),-sin(a),sin(a),cos(a));
        vec2 profile=vec2(length(pos.xy),pos.z);
        if(material!=0 && pos.z>.70)profile=mix(seat,profile,widthFactor);
        vec2 rz=rotation*profile;
        pos=vec3(radial*rz.x,rz.y);
        vec2 nz=rotation*vec2(dot(n.xy,radial),n.z);
        n+=vec3(radial*(nz.x-dot(n.xy,radial)),nz.y-n.z);
    }
    vNorm = turn*n;
    vPos = turn*pos;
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
// Broad, diffuse studio reflections give the shell a satin finish.
float satinLight(vec3 r){
    float y=r.y+.14*r.x;
    float overhead=exp(-sq((y-.47)/.37));
    float horizon=exp(-sq((y+.08)/.275));
    float bounce=exp(-sq((y+.69)/.33));
    return .064*overhead-.085*horizon+.088*bounce;
}
// Sample one gradient for the display, bezel and the inlaid stripe.
vec3 displayColor(vec2 p){
    return mix(vec3(.753,.098,.112),vec3(.50,.033,.031),s(-.6,.6,p.y-.14*p.x));
}
const bool blueEyes=false, redPalette=true;
const vec3 eyeLight=vec3(.20,.10,.087);
const vec3 leftCore=vec3(1.),leftEdge=vec3(1.,.963,.965);
const vec3 rightCore=vec3(1.),rightEdge=vec3(1.,.963,.965);
// Keep the illuminated seam and glass in the same warm red as the display.
#define VERSION_LIGHT_TINT
vec3 lightTint(vec3 v){
    return vec3(.38,.057,.055)*v.b+vec3(.24,.18,.15)*v.r;
}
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
        col=mix(vec3(.645,.65,.672),vec3(.858,.858,.868),h);
        col+=vec3(.041,.042,.046)*key+vec3(.043,.043,.049)*side;
        col+=satinLight(R)+.047*strip+.042*bottom+.053*softbox;
        col+=vec3(.027,.027,.034)*peak(N,vec3(.34,-.9,.1),5.);
        col+=vec3(.096,.096,.105)*pow(sat(1.-N.z),2.)*(.92+.40*N.y);
        col+=vec3(.046,.046,.053)*peak(N,vec3(-.90,.2,-.22),7.);
        col-=vec3(.06,.099,.098)*exp(-abs(localPos.z-.7002)*110.);
        col-=.019*pow(1.-sat(dot(N,vPos)),.40);
        col=min(col,vec3(.91))+.062*(1.-exp(-max(vec3(0.),col-.91)*13.));
        col-=.115*pow(1.-sat(N.z),5.);
        col=mix(col,illuminateShell(col),.48);
    }else if(material==4){
        vec2 p=localPos.xy;
        col=displayColor(p);
        col+=vec3(.046,.012,.009)*exp(-5.*dot(p,p));
        col=animateGlass(col,N,R,edge);
    }else{
        float spot=peak(R,vec3(.89,.18,.43),18.);
        float shade=.74+.25*N.y+.17*R.x+.19*R.z;
        float light=strip*.35+bottom*.40+softbox*.31+spot*.14;
        light+=.42*peak(R,vec3(.48,.82,-.34),13.)+.35*peak(R,vec3(.46,-.71,-.35),12.);
        vec3 trim=displayColor(.48*localPos.xy/radius);
        float finish=.49+.31*shade;
        float shine=.38;
        if(material==2)finish*=.54+.32*s(.600,.654,radius);
        if(material==3)finish*=1.22;
        if(material==5)finish*=1.07;
        if(material==6){
            // Preserve a narrow shadow under the glass and tint the side groove.
            finish*=localPos.z>.5?.46:.82;
            shine=.18;
        }
        col=trim*finish;
        col+=vec3(1.,.73,.69)*light*shine;
        col+=trim*edge*.30*shine;
        col=mix(col,illuminateTrim(col,radius,N,light),.56);
    }
    outColor=vec4(col,1.);
}`
});
