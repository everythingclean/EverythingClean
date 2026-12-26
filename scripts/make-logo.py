# Draws every logo file as pure outlines (no font needed to open them).
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
import os
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..'))
INK,EGG,WHITE='#0B3F43','#86DAD3','#FFFFFF'
def text(f,s,size,x,y,track=0,wght=None):
    font=TTFont(f)
    if wght:
        from fontTools.varLib.instancer import instantiateVariableFont
        font=instantiateVariableFont(font,{'wght':wght})
    gs,cm,k=font.getGlyphSet(),font.getBestCmap(),size/font['head'].unitsPerEm
    out=[]
    for c in s:
        g=cm[ord(c)];p=SVGPathPen(gs,ntos=lambda v:f'{v:.1f}'.rstrip('0').rstrip('.'))
        gs[g].draw(TransformPen(p,(k,0,0,-k,x,y)));out.append(p.getCommands());x+=font['hmtx'][g][0]*k+track
    return ''.join(out),x-track
YS,FT='public/fonts/young-serif.woff2','public/fonts/figtree.woff2'
# Mark: a capital E on a 100 grid whose middle arm is a check mark.
def mark(col):
    return (f'<g fill="none" stroke="{col}" stroke-width="13" stroke-linecap="round" stroke-linejoin="round">'
            '<path d="M70 20H39Q24 20 24 35V65Q24 80 39 80H70"/><path d="M42 49L54 61L82 34"/></g>')
def svg(w,h,body,bg=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" role="img" aria-label="Everything Clean in Texas">{bg}{body}</svg>'
def tile(bg,fg,r=26): return svg(100,100,mark(fg),f'<rect width="100" height="100" rx="{r}" fill="{bg}"/>')
def horiz(fg,tilebg,markc):
    a,x1=text(YS,'Everything Clean',46,118,48); b,_=text(YS,'in Texas',36,118,89)
    m=f'<rect width="100" height="100" rx="26" fill="{tilebg}"/>'+mark(markc)
    return svg(round(x1+2),100,m+f'<path fill="{fg}" d="{a}"/><path fill="{fg}" d="{b}"/>')
def stacked(fg,tilebg,markc):
    a,xa=text(YS,'Everything',64,0,0); b,xb=text(YS,'Clean',64,0,0); c,xc=text(YS,'in Texas',46,0,0)
    W=xa+20;cx=W/2
    g=lambda d,w,y:f'<path fill="{fg}" transform="translate({cx-w/2:.1f} {y})" d="{d}"/>'
    m=f'<g transform="translate({cx-55:.1f} 0) scale(1.1)"><rect width="100" height="100" rx="26" fill="{tilebg}"/>{mark(markc)}</g>'
    return svg(round(W),316,m+g(a,xa,180)+g(b,xb,242)+g(c,xc,298))
F={'mark-egg':tile(EGG,INK),'mark-ink':tile(INK,EGG),'mark-plain-ink':svg(100,100,mark(INK)),'mark-plain-white':svg(100,100,mark(WHITE)),
 'logo-horizontal':horiz(INK,EGG,INK),'logo-horizontal-white':horiz(WHITE,WHITE,INK),'logo-horizontal-on-egg':horiz(INK,INK,EGG),
 'logo-stacked':stacked(INK,EGG,INK),'logo-stacked-white':stacked(WHITE,WHITE,INK),'logo-stacked-on-egg':stacked(INK,INK,EGG)}
os.makedirs('brand/logo',exist_ok=True)
for n,s in F.items(): open(f'brand/logo/{n}.svg','w').write(s)
# Sweep: the arc a cloth leaves on glass, turned four ways.
def sweep(bg,line,name,w=9):
    t=100;body=f'<rect width="400" height="400" fill="{bg}"/><g fill="none" stroke="{line}" stroke-width="{w}">'
    turn=[[0,1,0,3],[2,3,1,2],[1,0,3,0],[3,2,0,1]]
    for r in range(4):
        for c in range(4):
            body+=f'<g transform="translate({c*t} {r*t}) rotate({turn[r][c]*90} 50 50)">'+''.join(f'<path d="M0 {R}A{R} {R} 0 0 0 {R} 0"/>' for R in (24,50,76))+'</g>'
    open(f'brand/{name}.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">{body}</g></svg>')
sweep(EGG,'#9FE3DD','pattern-egg');sweep(INK,'#134E52','pattern-ink');sweep('#FFFFFF','#DDF4F1','pattern-white')
