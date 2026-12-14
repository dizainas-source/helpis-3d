// Shared Helpis(2) expressions and light animation. Version shaders supply the
// existing lens, iris and shell colors. Coordinates below are in the source model's units.
const emotionShader=`
uniform float phase;
uniform mat3 turn;
uniform vec4 expression;  // curious, focused, joyful, sleeping
uniform vec4 activity;    // listening, computing, speaking, voice amplitude
const float lensScale=1.14017542510;
const float seat=.62826427560;
const float seatAngle=0.89147613866;
const float TAU=6.28318530718;
// Rotate the original blue light into the version's palette.
#ifndef VERSION_LIGHT_TINT
vec3 lightTint(vec3 v){return redPalette?vec3(v.b,.64*v.r+.46*v.g,.62*v.r+.36*v.g):v;}
#endif
vec3 optic(vec2 pt,vec2 origin,vec3 core,vec3 end,vec3 base){

    float joy=expression.z*(1.-blink),sleeping=expression.w;
    vec2 d=pt-origin;
    d.x*=1.006;
    float h=(1.+.135*expression.x-.33*expression.y-.924*sleeping)*(1.-.902*blink);
    float w=1.+.044*expression.x-.047*expression.y-.165*sleeping;
    d.y+=sleeping*.008-blink*.007*(1.-sq(d.x/.184));
    float eyePulse=1.+.016*activity.x+.015*activity.z*activity.w+.008*cos(phase*1.5-.7);
    float scale=.186*eyePulse;
    float rad=length(vec2(d.x/w,d.y/h))/scale;
    float falloff=max(0., length(vec2(d.x/w,d.y/max(.31,h)))/scale-1.);
    if(joy>0.){
        // The arc is a portion of a circular tube with rounded ends.
        vec2 u=d+vec2(0.,.124);
        float a=clamp(atan(u.x,u.y+1e-6),-.96,.96);
        float dist=length(u-.165*vec2(sin(a),cos(a)));
        rad=mix(rad,dist/.035,joy);
        falloff=mix(falloff,max(0.,(dist-.035)/.132),joy);
    }
    float border=max(.022,fwidth(rad)*.74);
    float halo=exp(-falloff*3.1)*(.73-.48*blink-.55*sleeping-.17*joy);
    vec3 glow=base+eyeLight*halo;
    vec3 iris=mix(core,end,pow(sat(rad),2.6));
    iris+=vec3(.058,.024,.0)*s(-.12,.15,d.y);
    iris*=1.-.29*sleeping;
    return mix(iris,glow,s(1.-border,1.+border,rad));
}
float hash31(vec3 p){
    p=fract(p*vec3(.1031,.11369,.13787));
    p+=dot(p,p.yzx+19.19);
    return fract((p.x+p.y)*p.z);
}
float seamAngle(float a) {
    float x=cos(a+.01658063);
    return 1.04719755+(.11693706+.24870942*sq(x*x))*sq(cos(2.*(a+.01658063)));
}
float groove(float a){
    float angle=seamAngle(a);
    float slope=(seamAngle(a+.003)-seamAngle(a-.003))/.006;
    float q=acos(clamp(normalize(localPos).z,-1.,1.));
    return (q-angle)*inversesqrt(1.+sq(slope/sin(angle)));
}
float pulse(float a){
    float x=2.*(a-2.72+.75*phase+.20*sin(phase));
    float crest=exp(12.*(cos(x)-1.));
    float tail=exp(3.2*(cos(x-.46)-1.));
    return .69*crest+.40*tail;
}
float motes(vec2 p,float seed){
    vec2 g=p*11.5+seed;
    vec2 cell=floor(g);
    vec2 pos=vec2(hash31(vec3(cell,seed)),hash31(vec3(cell,seed+7.13)));
    float h=hash31(vec3(cell,seed-9.));
    float t=TAU*h+phase*(1.+step(.68,h));
    vec2 uv=fract(g)-(.22+.56*pos+.098*vec2(cos(t),sin(t)));
    float d=length(uv);
    float px=11.5*max(length(dFdx(p)),length(dFdy(p)));
    float size=.011+.025*pos.y;
    float f=max(size,px*.52);
    return (.14+.86*sq(.5+.5*cos(t+seed)))*s(.32,.68,h)
    * (exp(-sq(d/f))*sq(size/f)+.07*exp(-sq(d/.094)));
}
float azimuth,awake,power,audio,inward,breath;
void beginMotion(){
    azimuth=atan(localPos.y,localPos.x+1e-8);
    awake=1.-.92*expression.w;
    power=(pulse(azimuth)*(.67+.41*activity.x+.13*activity.y)+energy*.7)*awake;
    audio=activity.z*(.16+.84*activity.w);
    inward=fract(phase*2.0/TAU);
    breath=.5+.5*cos(phase*1.5-.6);
}

vec3 illuminateShell(vec3 col){
    // Align the wave with this model's bezel seat. The side seam shares
    // the same polar curve as the original mesh.
    float shellZ=localPos.z-(.696-seat)*smoothstep(.52,.696,localPos.z);
    vec3 local=normalize(vec3(localPos.xy,shellZ));
    if(shellZ<.61 && shellZ>.018){
        float d=abs(groove(azimuth));
        float scatter=.27*exp(-sq(d/.071))+.89*exp(-sq(d/.033));
        col=mix(col,lightTint(vec3(.204,.73,1.)),scatter*(.086+.16*power)*awake);
        col+=lightTint(vec3(.018,.105,.158))*scatter*power;
    }
    col+=lightTint(vec3(-.038,.022,.061))*exp(-sq((shellZ-seat)/.026))*(.45+power+.42*audio);
    if(activity.x>0. && shellZ>.018 && shellZ<seat+.006){
        float g=seamAngle(azimuth),span=max(.135,g-seatAngle);
        float travel=(g-acos(clamp(local.z,-1.,1.)))/span;
        float light=s(.00,.09,travel)*(1.-s(.87,1.,travel))*exp(-sq((travel+0.28-1.56*inward)/.22));
        col+=lightTint(vec3(-.074,.022,.107))*light*activity.x*(.52+.7*power);
    }
    return col;
}

vec3 animateGlass(vec3 col,vec3 N,vec3 R,float edge){
    vec2 p=localPos.xy;
    // Two soft arcs move below the convex glass at different depths.
    float r=length(p)/.599;
    float vign=s(.92,1.,r);
    vec2 vt=(transpose(turn)*vec3(0.,0.,1.)).xy;
    float wave=.5+.5*cos(2.*azimuth+phase-1.6);
    float sweep=exp(3.2*(cos(azimuth+phase-2.7)-1.));
    float mist=exp(-sq((r-.865-.046*cos(3.*azimuth+phase))/.195));
    float filament=exp(-sq((r-.924-.022*cos(4.*azimuth+phase))/.043));
    float angle=activity.y*.8*sin(phase*1.5)+.058*sin(phase);
    mat2 orbit=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
    vec2 deep=orbit*(p+.090*vt);
    float centerShade=length(deep);
    if(blueEyes){
        col=mix(vec3(.013,.041,.108),vec3(.036,.122,.249),.59-.67*deep.y);
        col+=vec3(.026,.034,.060)*exp(-sq(centerShade/.41));
    }
    col+=lightTint(vec3(.01,.088,.148))*mist*(.33+.36*wave+.28*sweep+.28*activity.y)*awake;
    col+=lightTint(vec3(.026,.14,.245))*filament*(.045+.40*sweep+.12*wave+.44*activity.y)*awake;
    col+=lightTint(vec3(.005,.216,.313))*exp(-sq((r-.947)/.034))*(.19+.44*power+audio);
    col+=lightTint(vec3(.021,.071,.122))*exp(-sq((r-.77)/.22))*(.09+.8*energy+.83*audio);
    float sparks=motes(deep,3.8)+.51*motes(p*1.42+.063*vt,17.4);
    if(activity.y>.001)sparks+=activity.y*(motes(orbit*deep*1.24,2.4)+.37*motes(transpose(orbit)*deep*1.9,9.3));
    col+=lightTint(vec3(.37,.748,.841))*sparks*(.40+.74*activity.y)*(.24+.78*s(.12,.77,r))*(1.-vign)*awake;
    col*=1.-.33*expression.w;
    vec2 underGlass=p*lensScale+.012*vt;
    col=optic(underGlass,eyes.xy,leftCore,leftEdge,col);
    col=optic(underGlass,eyes.zw,rightCore,rightEdge,col);
    float k=dot(R,vec3(.65,.17,-.77))+.026*cos(phase);
    float highlight=s(.022,.082,k)*(1.-s(.245,.298,k))*s(-.43,.2,R.y);
    float t=dot(R,vec3(.10,-1.,-.03));
    float ground=s(.167,.248,t)*(1.-s(.32,.93,t));
    float arc=length(p+vec2(.055,-.099)+vt*.066);
    float crown=exp(-sq((arc-.436-.012*sin(phase))/.011))*s(.22,.48,p.y)*(1.-s(.015,.42,abs(p.x+.194+.127*vt.x)));
    float panel=exp(-sq((arc-.415)/.07))*s(.19,.62,p.y);
    float refl=.026*highlight+.019*ground+.062*crown+.018*panel;
    col=sqrt(col*col+refl*lightTint(vec3(.44,.67,1.)));
    col+=lightTint(vec3(.011,.096,.18))*edge;
    col*=1.-.47*vign;
    col+=lightTint(vec3(.013,.044,.08))*peak(N,vec3(.63,.14,.81),14.);
    float lip=exp(-sq((r-.965)/.008))*(.14+.24*wave+.28*sweep);
    col+=lightTint(vec3(.04,.375,.63))*lip;
    return col;
}

vec3 illuminateTrim(vec3 col,float radius,vec3 N,float light){
    vec3 ice=vec3(.413,.903,1.);
    vec3 blue=vec3(.024,.579,.968);
    float flux=(.065+.085*breath+.87*power+.13*activity.x)*awake;
    float intake=activity.x*exp(-sq((inward-.785)/.135));
    float hot=(.14+.15*breath+.53*power+.74*audio+.6*intake)*awake;
    vec3 emission=mix(blue,ice,.44+.29*breath+.17*power);
    emission=lightTint(emission);
    if(material==5 || ((material==3 || material==6) && localPos.z<.575)){
        float d=abs(groove(azimuth));
        float aa=min(.032,.51*fwidth(d));
        float beam=length(vec2(aa,.0076+.0014*flux));
        float core=exp(-sq(d/beam))*(.0076+.0014*flux)/beam;
        col+=lightTint(vec3(.041,.125,.162))*exp(-sq(d/.014))*(.44+.67*flux);
        col=mix(col,emission,core*(.44+.46*awake));
        col+=lightTint(vec3(.42,.225,.109))*core*flux;
        col+=lightTint(vec3(.03,.16,.205))*flux;
    }else{
        float eyeBounce=exp(-sq((localPos.y-(eyes.y+eyes.w)*.5)/.274))*awake;
        col+=lightTint(vec3(.007,.083,.127))*eyeBounce*exp(-sq((radius-.612)/.025));
        col+=lightTint(vec3(.016,.052,.086))*hot;
        float aa=min(.035,.65*fwidth(radius));
        float hairline=length(vec2(aa,.0039));
        float lipWidth=length(vec2(aa,.0025));
        float outerLip=exp(-sq((radius-.7002)/lipWidth))*.0025/lipWidth;
        float bright=exp(-sq((radius-.6563)/hairline))*.0039/hairline;
        float skirt=exp(-sq((radius-.6563)/.016));
        col+=lightTint(vec3(.10,.301,.431))*outerLip*(.33+.21*N.y+.5*light);
        col+=lightTint(vec3(.028,.14,.245))*skirt*(.70+.79*hot)*awake;
        col=mix(col,emission,sat(bright*(1.12+.22*hot)*(.18+.82*awake)));
        col+=lightTint(vec3(.29,.145,.066))*bright*hot;
        col+=lightTint(vec3(.057,.104,.152))*exp(-sq((radius-.687)/.011))*(.42+.32*N.y+.46*light);
        float guide=exp(-sq((radius-.633)/(.002+audio*.006)));
        col+=lightTint(vec3(.48,.82,1.))*guide*(audio+.41*intake);
        col+=lightTint(vec3(.04,.34,.45))*exp(-sq((radius-.635)/.026))*(.41*audio+.33*intake);
        col+=lightTint(vec3(.008,.113,.198))*exp(-sq((radius-.601)/.009))*(.46+.58*hot);
    }
    return col;
}
`;
