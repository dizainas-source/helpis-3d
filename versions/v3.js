versions.push({
 id:'v3',
 name:"Kobalto mėlyna",
 screen:'radial-gradient(circle,transparent 58%,#5479a9 60%,#112c54 72%),linear-gradient(#306bc4,#102d63)', eye:'#fff',
 video:'versions/v3.mp4',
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
    const float angle=.153;
    const float rimRadius=.599, rimDepth=.7279;
    if(material==4){
        // Scale the curved glass about its rim and seat it inside the rotated bezel.
        float scale=cos(angle)+sin(angle)*rimDepth/rimRadius;
        pos.xy*=scale;
        pos.z=(pos.z-rimDepth)*scale+cos(angle)*rimDepth-sin(angle)*rimRadius;
    }else if(pos.z>.42){
        float a=angle*smoothstep(.42,.66,pos.z);
        vec2 radial=normalize(pos.xy);
        mat2 tilt=mat2(cos(a),-sin(a),sin(a),cos(a));
        vec2 rz=tilt*vec2(length(pos.xy),pos.z);
        pos=vec3(radial*rz.x,rz.y);
        vec2 nz=tilt*vec2(dot(n.xy,radial),n.z);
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
// Fine matte grain stays fixed to the shell as the model rotates.
vec4 hash4(uvec4 v){
    v=(v^(v>>16u))*0x7feb352du;
    v=(v^(v>>15u))*0x846ca68bu;
    return vec4(v^(v>>16u))*(1./4294967296.)-.5;
}
float grain(vec3 p){
    vec3 cell=floor(p), f=fract(p);
    f=f*f*(3.-2.*f);
    // Pack the three cell coordinates into non-overlapping 10-bit fields.
    uvec3 c=uvec3(cell+512.);
    uvec4 k=c.x+(c.y<<10u)+(c.z<<20u)+uvec4(0u,1u,1024u,1025u);
    vec4 g=mix(hash4(k),hash4(k+1048576u),f.z);
    vec2 rows=mix(g.xz,g.yw,f.x);
    return mix(rows.x,rows.y,f.y);
}
float matteFinish(vec3 p){
    // Filter subpixel grain at small sizes and grazing angles.
    float pixel=max(length(dFdx(p)),length(dFdy(p)));
    float fine=grain(p*340.)*(1.-s(.002,.006,pixel));
    float base=grain(p*vec3(116.,176.,116.))*(1.-s(.004,.012,pixel));
    return .124*fine+.086*base;
}
// The glass and metal share a cobalt hue, with a deeper navy finish on the trim.
vec3 displayBlue(vec2 p){
    return mix(vec3(.035,.124,.314),vec3(.155,.395,.746),s(-.6,.6,p.y-.14*p.x));
}
vec3 optic(vec2 pt,vec2 origin,vec3 base){
    vec2 d=(pt-origin)/.175;
    d.x*=1.006;
    d.y-=blink*.046*(1.-sq(d.x));
    float h=1.-.887*blink;
    float rad=length(vec2(d.x,d.y/h));
    float border=max(.018,fwidth(rad)*.8);
    float falloff=max(0., length(vec2(d.x,d.y/max(.31,h)))-1.);
    float halo=exp(-falloff*2.52)*(.86-.62*blink);
    vec3 glow=mix(base,vec3(.54,.76,1.),halo*.36);
    vec3 iris=mix(vec3(1.),vec3(.935,.966,1.),pow(sat(rad),4.));
    return mix(iris,glow,s(1.-border,1.+border,rad));
}
void main(){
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
        col=mix(vec3(.665,.706,.764),vec3(.875,.89,.916),h);
        col+=vec3(.056,.067,.081)*key+vec3(.054,.065,.078)*side;
        col+=.035*strip+.031*bottom+.028*softbox;
        col+=vec3(.021,.031,.048)*peak(N,vec3(.34,-.9,.1),5.);
        col+=vec3(.13,.135,.15)*pow(sat(1.-N.z),2.)*(.92+.40*N.y);
        col+=vec3(.028,.046,.069)*peak(N,vec3(-.90,.2,-.22),7.);
        col-=vec3(.09,.084,.066)*exp(-abs(localPos.z-.7002)*110.);
        col-=.019*pow(1.-sat(dot(N,vPos)),.40);
        col=min(col,vec3(.936))+.065*(1.-exp(-max(vec3(0.),col-.936)*13.));
        col+=matteFinish(localPos);
    }else if(material==4){
        vec2 p=localPos.xy;
        float vign=s(.44,.596,radius);
        col=displayBlue(p);
        col+=vec3(.018,.054,.115)*exp(-5.*dot(p,p));
        col=optic(p,eyes.xy,col);
        col=optic(p,eyes.zw,col);
        float k=dot(R,vec3(.65,.17,-.77));
        float highlight=s(.022,.082,k)*(1.-s(.245,.298,k))*s(-.45,.12,R.y);
        float t=dot(R,vec3(.10,-1.,-.03));
        float ground=s(.167,.195,t)*(1.-s(.32,.93,t));
        float refl=.032*highlight+.017*ground;
        col=sqrt(col*col+refl*vec3(.55,.74,1.));
        col+=vec3(.03,.07,.126)*edge;
        col*=1.-.18*vign-.24*s(.56,.60,radius);
        col+=vec3(.039,.065,.09)*peak(N,vec3(.63,.14,.81),14.);
    }else{
        float spot=peak(R,vec3(.89,.18,.43),18.);
        float shade=.74+.25*N.y+.17*R.x+.19*R.z;
        float light=strip*.35+bottom*.40+softbox*.31+spot*.14;
        light+=.42*peak(R,vec3(.48,.82,-.34),13.)+.35*peak(R,vec3(.46,-.71,-.35),12.);
        vec3 blue=mix(vec3(.045,.108,.218),displayBlue(.60*localPos.xy/radius),.42);
        float finish=.48+.60*shade;
        float shine=.77;
        if(material==2)finish*=.54+.34*s(.600,.654,radius);
        if(material==3)finish*=1.48;
        if(material==5)finish*=1.18;
        if(material==6){
            // Preserve a narrow shadow under the glass and tint the side groove.
            finish*=localPos.z>.5?.40:.71;
            shine=.18;
        }
        col=blue*finish;
        col+=vec3(.735,.844,1.)*light*shine;
        col+=vec3(.32,.54,.83)*edge*.23*shine;
        if(material==5||material==3)col+=vec3(.10,.24,.425)*energy;
    }
    outColor=vec4(col,1.);
}`
});
