O='#4B1D3F'; P='#FF6FA6'; LP='#FFB8D3'; L='#C9B6F0'; Y='#FFD66E'; W='#FFFFFF'; D='#2A2458'
def heart(x,y,s,fill=P,sw=8):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 6 C-14 -12 -40 2 -26 22 L0 46 L26 22 C40 2 14 -12 0 6Z" fill="{fill}" stroke="{O}" stroke-width="{sw/s}" stroke-linejoin="round"/>'
def spark(x,y,s):
    return f'<path transform="translate({x} {y}) scale({s})" d="M0 -20 Q3 -3 20 0 Q3 3 0 20 Q-3 3 -20 0 Q-3 -3 0 -20Z" fill="{Y}" stroke="{O}" stroke-width="{5/s}" stroke-linejoin="round"/>'
S=f'stroke="{O}" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"'
apps={
'uwumail':( f'<rect x="116" y="160" width="280" height="200" rx="34" fill="{W}" {S}/>'
            f'<path d="M126 178 L256 278 L386 178" fill="{LP}" {S}/>' + heart(256,262,1.05),
            spark(388,122,1.3)+spark(120,390,0.9)),
'uwulock':( f'<path d="M180 230 V178 a76 76 0 0 1 152 0 V230" fill="none" stroke="{O}" stroke-width="44" stroke-linecap="round"/>'
            f'<path d="M180 230 V178 a76 76 0 0 1 152 0 V230" fill="none" stroke="{L}" stroke-width="22" stroke-linecap="round"/>'
            f'<rect x="136" y="222" width="240" height="190" rx="44" fill="{P}" {S}/>' + heart(256,292,1.0,W),
            spark(396,150,1.2)+spark(118,170,0.8)),
'uwuauth':( f'<rect x="96" y="150" width="320" height="220" rx="34" fill="{W}" {S}/>'
            f'<rect x="96" y="150" width="320" height="58" rx="30" fill="{L}" {S}/>'
            f'<circle cx="184" cy="272" r="40" fill="{LP}" {S}/><path d="M136 344 a48 40 0 0 1 96 0" fill="{LP}" {S}/>'
            f'<path d="M262 262 H360 M262 300 H336" {S} fill="none"/>' + spark(380,334,0.9),
            heart(392,126,0.9)),
'uwussh':(  f'<rect x="96" y="140" width="320" height="240" rx="38" fill="{D}" {S}/>'
            f'<circle cx="138" cy="176" r="9" fill="{P}"/><circle cx="166" cy="176" r="9" fill="{Y}"/><circle cx="194" cy="176" r="9" fill="{L}"/>'
            f'<path d="M150 236 L204 276 L150 316" fill="none" stroke="{LP}" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M232 318 H312" stroke="{P}" stroke-width="20" stroke-linecap="round"/>',
            heart(404,384,0.85)+spark(112,108,1.0)),
'uwurdp':(  f'<path d="M226 360 L214 410 H298 L286 360Z" fill="{L}" {S}/><path d="M186 412 H326" {S}/>'
            f'<rect x="96" y="134" width="320" height="230" rx="34" fill="{W}" {S}/>'
            f'<rect x="124" y="162" width="264" height="174" rx="16" fill="{LP}"/>'
            f'<path d="M232 206 L232 300 L256 278 L274 316 L292 308 L274 270 L306 268Z" fill="{W}" stroke="{O}" stroke-width="9" stroke-linejoin="round"/>',
            spark(400,124,1.2)+heart(118,402,0.7)),
'uwunotes':(f'<rect x="132" y="112" width="232" height="296" rx="30" fill="{W}" {S}/>'
            f'<path d="M172 196 H324 M172 244 H324 M172 292 H268" stroke="{L}" stroke-width="14" stroke-linecap="round"/>'
            f'<g transform="rotate(38 330 330)"><rect x="306" y="196" width="48" height="200" rx="12" fill="{Y}" {S}/>'
            f'<path d="M306 396 L330 440 L354 396Z" fill="{LP}" {S}/><rect x="306" y="196" width="48" height="36" rx="12" fill="{P}" {S}/></g>',
            heart(160,112,0.75)+spark(396,160,1.0)),
'uwumirror':(f'<g transform="rotate(-8 220 260)"><rect x="140" y="110" width="160" height="300" rx="34" fill="{P}" {S}/><rect x="160" y="150" width="120" height="210" rx="12" fill="#E8F4FF"/>'
            f'<rect x="196" y="126" width="48" height="10" rx="5" fill="{O}"/></g>' + heart(214,232,1.0)
            + f'<path d="M332 214 a60 60 0 0 1 0 92 M366 180 a108 108 0 0 1 0 160" fill="none" stroke="{O}" stroke-width="34" stroke-linecap="round"/>'
            f'<path d="M332 214 a60 60 0 0 1 0 92 M366 180 a108 108 0 0 1 0 160" fill="none" stroke="{L}" stroke-width="16" stroke-linecap="round"/>',
            spark(400,110,1.3)+spark(116,140,0.8)),
'uwustatus':(f'<rect x="190" y="360" width="132" height="46" rx="16" fill="{L}" {S}/>'
            f'<path d="M176 250 a80 80 0 0 1 160 0 V362 H176Z" fill="#A8F0C8" {S}/>'
            f'<path d="M210 252 a46 46 0 0 1 46 -46" fill="none" stroke="{W}" stroke-width="16" stroke-linecap="round"/>'
            f'<path d="M256 96 V128 M148 140 L170 162 M364 140 L342 162 M108 240 H138 M374 240 H404" stroke="{O}" stroke-width="12" stroke-linecap="round"/>',
            heart(400,380,0.7)),
'uwupulse':(heart(256,166,4.0,P,11) + f'<path d="M118 268 H196 L222 220 L254 320 L284 248 L302 268 H394" fill="none" stroke="{W}" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"/>'
            f'<path d="M118 268 H196 L222 220 L254 320 L284 248 L302 268 H394" fill="none" stroke="{O}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>',
            spark(400,128,1.1)+spark(118,140,0.8)),
'uwusuite':(f'<path d="M110 220 L256 176 L402 220 L402 370 L256 418 L110 370Z" fill="#E7B98A" {S}/>'
            f'<path d="M110 220 L256 266 L402 220 M256 266 V418" fill="none" {S}/>'
            f'<path d="M110 220 L72 168 L218 126 L256 176Z M402 220 L440 168 L294 126 L256 176Z" fill="#F3CFA6" {S}/>' + heart(256,300,1.1),
            spark(394,96,1.3)+spark(128,96,0.8)),
'uwusync':( f'<path d="M150 234 a110 110 0 0 1 196 -60" fill="none" stroke="{O}" stroke-width="54" stroke-linecap="round"/>'
            f'<path d="M150 234 a110 110 0 0 1 196 -60" fill="none" stroke="{P}" stroke-width="32" stroke-linecap="round"/>'
            f'<path d="M318 132 L384 162 L340 218Z" fill="{P}" {S}/>'
            f'<path d="M362 290 a110 110 0 0 1 -196 60" fill="none" stroke="{O}" stroke-width="54" stroke-linecap="round"/>'
            f'<path d="M362 290 a110 110 0 0 1 -196 60" fill="none" stroke="{L}" stroke-width="32" stroke-linecap="round"/>'
            f'<path d="M194 392 L128 362 L172 306Z" fill="{L}" {S}/>' + heart(256,240,0.9),
            spark(404,404,1.1)),
'uwukeygen':(f'<g transform="rotate(-35 256 256)"><circle cx="176" cy="256" r="78" fill="{Y}" {S}/><circle cx="176" cy="256" r="28" fill="#FFF3F8" {S}/>'
            f'<path d="M250 236 H410 V276 H382 V316 H346 V276 H250Z" fill="{Y}" {S}/></g>' ,
            heart(388,368,0.85)+spark(388,120,1.1)+spark(130,400,0.8)),
}
head='''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF3F8"/><stop offset="1" stop-color="#FFD3E5"/></linearGradient>
<filter id="sticker" x="-20%" y="-20%" width="140%" height="150%">
<feMorphology in="SourceAlpha" operator="dilate" radius="14" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="edge"/>
<feDropShadow in="edge" dx="0" dy="10" stdDeviation="10" flood-color="#C2306F" flood-opacity="0.25" result="es"/>
<feMerge><feMergeNode in="es"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
<rect width="512" height="512" rx="116" fill="url(#bg)"/>'''
for n,(sym,props) in apps.items():
    open(n+'.svg','w').write(head+f'<g filter="url(#sticker)">{sym}</g><g filter="url(#sticker)">{props}</g></svg>')
print(len(apps))
