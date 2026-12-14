// Shared by every lens. The version shader supplies its own iris and glow colors.
const emotionShader=`
uniform float phase;
uniform vec4 expression; // curiosity, focus, joy, sleep
uniform vec4 activity;   // listening, thinking, answering, amplitude

vec3 eyeShape(vec2 d,float size){
    float joy=expression.z*(1.-blink),sleeping=expression.w;
    float h=(1.+.135*expression.x-.33*expression.y-.924*sleeping)*(1.-.902*blink);
    float w=1.+.044*expression.x-.047*expression.y-.165*sleeping;
    d.x*=1.006;
    d.y+=sleeping*.008-blink*.007*(1.-sq(d.x/size));
    float scale=size*(1.+.016*activity.x+.015*activity.z*activity.w+.008*cos(phase*1.5-.7));
    float rad=length(vec2(d.x/w,d.y/h))/scale;
    float falloff=max(0.,length(vec2(d.x/w,d.y/max(.31,h)))/scale-1.);
    if(joy>0.){
        vec2 u=d+vec2(0.,.124);
        float a=clamp(atan(u.x,u.y+1e-6),-.96,.96);
        float dist=length(u-.165*vec2(sin(a),cos(a)));
        rad=mix(rad,dist/.035,joy);
        falloff=mix(falloff,max(0.,(dist-.035)/.132),joy);
    }
    float border=max(.022,fwidth(rad)*.74);
    float halo=exp(-falloff*2.9)*(.84-.57*blink-.60*sleeping-.22*joy);
    return vec3(rad,border,max(0.,halo));
}

// Signals drawn in lens coordinates stay on the curved display during rotation.
vec3 showActivity(vec2 p,vec3 col,vec3 lightColor){
    float radius=length(p);
    float angle=atan(p.y,p.x+1e-6);
    float px=max(.002,fwidth(radius));
    float glow=0.;
    if(activity.x>0.){
        float wave=fract(phase*.8);
        float side=s(.64,.89,abs(p.x)/max(.01,radius));
        float r=.554-.058*wave;
        float line=1.-s(.006,.006+px,abs(radius-r));
        glow+=activity.x*side*(.83*line*sin(wave*3.141593)+.49*exp(-sq((radius-.556)/.012)));
    }
    if(activity.y>0.){
        float sweep=cos(angle+phase*2.);
        float arc=1.-s(.009,.009+px,abs(radius-.536));
        glow+=activity.y*arc*(.10+.86*exp(5.*(sweep-1.)));
    }
    if(activity.z>0.){
        float bar=clamp(floor(p.x/.056+.5),-2.,2.);
        float len=(.023+.055*activity.w)*(.95-.23*abs(bar))*(1.+.31*sin(phase*9.+bar*2.));
        vec2 q=vec2(p.x-bar*.056,max(0.,abs(p.y+.32)-len));
        glow+=activity.z*(1.-s(.012,.012+px,length(q)))*.92;
    }
    return mix(col,lightColor,sat(glow));
}
`;
