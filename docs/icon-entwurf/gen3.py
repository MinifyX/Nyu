import math
exec(open('gen2.py').read().replace("for n,(sym,props) in V.items():","V2=V\nfor n,(sym,props) in []:"))
def carrow(cx,cy,r,a0,a1,col,w=20,hl=34,hw=28):
    p=lambda a,rr=r:(cx+rr*math.cos(math.radians(a)),cy+rr*math.sin(math.radians(a)))
    (x0,y0),(x1,y1)=p(a0),p(a1)
    arc=f'M{x0:.1f} {y0:.1f} A{r} {r} 0 0 1 {x1:.1f} {y1:.1f}'
    t=math.radians(a1); tx,ty=-math.sin(t),math.cos(t)
    tip=(x1+tx*hl,y1+ty*hl); b1,b2=p(a1,r+hw),p(a1,r-hw)
    head=f'M{b1[0]:.1f} {b1[1]:.1f} L{tip[0]:.1f} {tip[1]:.1f} L{b2[0]:.1f} {b2[1]:.1f}Z'
    return (f'<path d="{arc}" fill="none" stroke="{O}" stroke-width="{w+16}" stroke-linecap="round"/>'
            f'<path d="{head}" fill="{col}" stroke="{O}" stroke-width="8" stroke-linejoin="round"/>'
            f'<path d="{arc}" fill="none" stroke="{col}" stroke-width="{w}" stroke-linecap="round"/>')
cloud=f'<path d="M150 372 a74 74 0 0 1 -6 -148 a100 100 0 0 1 192 -26 a82 82 0 0 1 42 174Z" fill="{L}" {S}/>'
W2={
'mail-b':(f'<g transform="rotate(-10 256 260)"><rect x="100" y="150" width="312" height="216" rx="36" fill="{P}" {S}/>'
          f'<path d="M110 168 L256 278 L402 168" fill="none" {S}/>'+heart(256,214,1.5,W)+'</g>', spark(410,116,1.3)+spark(112,400,0.9)),
'sync-b':(cloud+carrow(256,274,58,200,318,P,24,40,32)+carrow(256,274,58,20,138,W,24,40,32), spark(410,110,1.2)+heart(120,404,0.7)),
}
for n,(sym,props) in W2.items():
    open('v2/'+n+'.svg','w').write(head+f'<g filter="url(#sticker)">{sym}</g><g filter="url(#sticker)">{props}</g></svg>')
