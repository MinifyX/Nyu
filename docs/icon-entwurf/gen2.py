exec(open('gen.py').read().split('apps={')[0])
head=open('gen.py').read().split("head='''")[1].split("'''")[0]
def arc2(d,col,w=34,iw=16):
    return f'<path d="{d}" fill="none" stroke="{O}" stroke-width="{w}" stroke-linecap="round"/><path d="{d}" fill="none" stroke="{col}" stroke-width="{iw}" stroke-linecap="round"/>'
V={
# --- Mail
'mail-a':(f'<g transform="rotate(-8 256 270)"><rect x="150" y="120" width="212" height="170" rx="18" fill="{W}" {S}/>'
          f'<path d="M190 170 H300 M190 204 H270" stroke="{L}" stroke-width="14" stroke-linecap="round"/>'
          f'<path d="M112 216 L256 312 L400 216 V372 a28 28 0 0 1 -28 28 H140 a28 28 0 0 1 -28 -28Z" fill="{P}" {S}/>'
          f'<path d="M112 380 L220 300 M400 380 L292 300" {S} fill="none"/></g>'+heart(256,322,0.9,W), spark(410,120,1.3)+spark(110,150,0.8)),
'mail-b':(f'<g transform="rotate(-10 256 260)"><rect x="100" y="150" width="312" height="216" rx="36" fill="{P}" {S}/>'
          f'<path d="M110 168 L256 278 L402 168" fill="none" {S}/></g>'+heart(256,232,1.6,W), spark(410,116,1.3)+spark(112,400,0.9)),
'mail-c':(f'<g transform="rotate(-8 256 260)"><rect x="100" y="150" width="312" height="216" rx="36" fill="{L}" {S}/>'
          f'<path d="M100 186 L256 290 L412 186" fill="none" {S}/>'
          f'<circle cx="256" cy="290" r="50" fill="{P}" {S}/></g>'+heart(254,264,0.95,W), spark(404,404,1.2)+heart(118,124,0.7)),
# --- Auth
'auth-a':(f'<path d="M256 96 L392 146 V250 C392 340 330 396 256 424 C182 396 120 340 120 250 V146Z" fill="{P}" {S}/>'
          f'<path d="M256 124 L366 164 V250 C366 324 316 370 256 394Z" fill="#FF8FBA"/>'
          f'<path d="M194 262 L240 306 L324 214" fill="none" stroke="{O}" stroke-width="44" stroke-linecap="round" stroke-linejoin="round"/>'
          f'<path d="M194 262 L240 306 L324 214" fill="none" stroke="{W}" stroke-width="24" stroke-linecap="round" stroke-linejoin="round"/>', spark(410,110,1.3)+spark(104,380,0.8)),
'auth-b':(f'<path d="M196 70 L236 170 M316 70 L276 170" stroke="{O}" stroke-width="30" stroke-linecap="round"/><path d="M196 70 L236 170 M316 70 L276 170" stroke="{L}" stroke-width="14" stroke-linecap="round"/>'
          f'<g transform="rotate(-6 256 300)"><rect x="150" y="160" width="212" height="270" rx="34" fill="{P}" {S}/><rect x="226" y="180" width="60" height="14" rx="7" fill="{O}"/>'
          f'<circle cx="256" cy="262" r="44" fill="{LP}" {S}/><path d="M196 372 a60 50 0 0 1 120 0Z" fill="{LP}" {S}/></g>', heart(388,348,0.9)+spark(116,170,1.0)),
'auth-c':(f'<g transform="rotate(-8 256 256)"><rect x="96" y="150" width="320" height="216" rx="36" fill="{D}" {S}/>'
          f'<circle cx="186" cy="246" r="40" fill="{P}" {S}/><path d="M130 342 a56 48 0 0 1 112 0Z" fill="{P}" {S}/>'
          f'<path d="M272 236 H366 M272 280 H340" stroke="{LP}" stroke-width="18" stroke-linecap="round"/></g>', 
          f'<circle cx="390" cy="372" r="52" fill="#A8F0C8" {S}/><path d="M366 372 L384 390 L414 356" fill="none" stroke="{O}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>'+spark(112,118,1.1)),
# --- RDP
'rdp-a':(f'<g transform="rotate(-6 256 256)"><path d="M228 350 L216 404 H296 L284 350Z" fill="{P}" {S}/><path d="M180 406 H332" {S}/>'
          f'<rect x="96" y="120" width="320" height="236" rx="38" fill="{D}" {S}/>'
          f'<rect x="138" y="160" width="150" height="104" rx="14" fill="{L}"/><rect x="138" y="160" width="150" height="26" rx="12" fill="{P}"/></g>'
          f'<path d="M282 222 L282 336 L310 310 L330 352 L352 342 L332 300 L370 298Z" fill="{W}" stroke="{O}" stroke-width="10" stroke-linejoin="round"/>', spark(412,104,1.3)+heart(112,410,0.7)),
'rdp-b':(f'<g transform="rotate(-6 256 256)"><rect x="70" y="140" width="190" height="140" rx="26" fill="{L}" {S}/><path d="M120 300 H210" {S}/>'
          f'<rect x="252" y="210" width="190" height="140" rx="26" fill="{D}" {S}/><path d="M302 370 H392" {S}/></g>'
          + arc2("M170 330 Q190 400 270 400",P,30,14) + f'<path d="M262 380 L300 400 L262 422Z" fill="{P}" {S} />', spark(400,120,1.2)+heart(130,108,0.7)),
'rdp-c':(f'<g transform="rotate(-6 256 256)"><path d="M128 330 L384 330 L428 392 H84Z" fill="{LP}" {S}/>'
          f'<rect x="124" y="132" width="264" height="200" rx="28" fill="{P}" {S}/><rect x="148" y="156" width="216" height="152" rx="12" fill="{D}"/></g>'
          + heart(254,210,1.3,P), spark(412,112,1.3)+spark(100,190,0.8)),
# --- Sync
'sync-a':(arc2("M136 246 A122 122 0 0 1 350 170",P,62,38)+f'<path d="M318 112 L408 148 L352 228Z" fill="{P}" {S}/>'
          + arc2("M376 266 A122 122 0 0 1 162 342",L,62,38)+f'<path d="M194 400 L104 364 L160 284Z" fill="{L}" {S}/>'+heart(256,232,1.3), spark(412,412,1.1)),
'sync-b':(f'<path d="M150 360 a70 70 0 0 1 -6 -140 a96 96 0 0 1 186 -26 a78 78 0 0 1 40 166Z" fill="{L}" {S}/>'
          + arc2("M204 300 A56 56 0 0 1 302 266",P,40,22)+f'<path d="M286 236 L330 256 L300 296Z" fill="{P}" stroke="{O}" stroke-width="8" stroke-linejoin="round"/>'
          + arc2("M308 316 A56 56 0 0 1 210 350",W,40,22)+f'<path d="M226 380 L182 360 L212 320Z" fill="{W}" stroke="{O}" stroke-width="8" stroke-linejoin="round"/>', spark(410,110,1.2)+heart(120,404,0.7)),
'sync-c':(f'<g transform="rotate(-10 180 250)"><rect x="86" y="170" width="140" height="230" rx="28" fill="{P}" {S}/><rect x="104" y="200" width="104" height="160" rx="10" fill="{LP}"/></g>'
          f'<g transform="rotate(8 340 230)"><rect x="270" y="110" width="150" height="230" rx="28" fill="{D}" {S}/><rect x="290" y="140" width="110" height="160" rx="10" fill="{L}"/></g>'
          + arc2("M196 130 Q240 84 286 118",P,30,14)+arc2("M318 396 Q272 440 226 408",L,30,14), heart(256,250,1.1)+spark(110,104,0.9)),
# --- Suite
'suite-a':(f'<g transform="rotate(-6 256 256)"><rect x="104" y="104" width="140" height="140" rx="36" fill="{P}" {S}/><rect x="268" y="104" width="140" height="140" rx="36" fill="{L}" {S}/>'
           f'<rect x="104" y="268" width="140" height="140" rx="36" fill="{D}" {S}/><rect x="268" y="268" width="140" height="140" rx="36" fill="{Y}" {S}/></g>'
           +heart(174,152,1.0,W)+spark(338,174,1.2)+f'<path d="M150 330 L180 350 L150 370" fill="none" stroke="{LP}" stroke-width="14" stroke-linecap="round" stroke-linejoin="round"/>', ''),
'suite-b':(f'<path d="M110 210 L256 166 L402 210 L402 370 L256 418 L110 370Z" fill="{P}" {S}/>'
           f'<path d="M256 254 L402 210 L402 370 L256 418Z" fill="#E94F8A"/><path d="M110 210 L256 254 L402 210 M256 254 V418" fill="none" {S}/>'
           f'<path d="M110 210 L256 166 L402 210" fill="none" {S}/>'
           f'<path d="M110 210 L70 160 L216 116 L256 166Z M402 210 L442 160 L296 116 L256 166Z" fill="{LP}" {S}/>'+heart(184,300,1.05,W), spark(256,92,1.4)+spark(436,300,0.8)),
'suite-c':(f'<rect x="112" y="196" width="288" height="214" rx="30" fill="{P}" {S}/><rect x="96" y="150" width="320" height="76" rx="26" fill="{LP}" {S}/>'
           f'<rect x="226" y="150" width="60" height="260" fill="{L}" {S}/>'
           f'<path d="M256 150 C200 70 140 110 196 148 M256 150 C312 70 372 110 316 148" fill="{L}" {S}/>', spark(412,110,1.3)+spark(98,120,0.8)+heart(400,410,0.6)),
}
for n,(sym,props) in V.items():
    open('v2/'+n+'.svg','w').write(head+f'<g filter="url(#sticker)">{sym}</g><g filter="url(#sticker)">{props}</g></svg>')
