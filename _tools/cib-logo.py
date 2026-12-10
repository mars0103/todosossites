import fitz, sys
d=fitz.open(r'D:/sites/chinainbox/_src/logo/2022_LOGO CHINA IN BOX/CIB_LOGOTIPO_V4_20-09-22.pdf')
def f(x): return f'{x:.2f}'.rstrip('0').rstrip('.')
def export(pno, clip, out, keep=lambda c: True, recolor=None):
    p=d[pno]; clip=fitz.Rect(clip); paths=[]
    for dr in p.get_drawings():
        r=dr['rect']
        if not clip.contains(r) : continue
        fill=dr.get('fill')
        if fill is None or not keep(fill): continue
        s=''; cur=None
        def mv(pt):
            nonlocal_s=''
            return '' if (cur is not None and abs(cur.x-pt.x)<0.01 and abs(cur.y-pt.y)<0.01) else f'M{f(pt.x)} {f(pt.y)}'
        for it in dr['items']:
            if it[0]=='l': s+=mv(it[1])+f'L{f(it[2].x)} {f(it[2].y)}'; cur=it[2]
            elif it[0]=='c': s+=mv(it[1])+f'C{f(it[2].x)} {f(it[2].y)} {f(it[3].x)} {f(it[3].y)} {f(it[4].x)} {f(it[4].y)}'; cur=it[4]
            elif it[0]=='re': cur=None; R=it[1]; s+=f'M{f(R.x0)} {f(R.y0)}H{f(R.x1)}V{f(R.y1)}H{f(R.x0)}Z'
            elif it[0]=='qu': cur=None; q=it[1]; s+=f'M{f(q.ul.x)} {f(q.ul.y)}L{f(q.ur.x)} {f(q.ur.y)}L{f(q.lr.x)} {f(q.lr.y)}L{f(q.ll.x)} {f(q.ll.y)}Z'
        # collapse redundant M after same point
        import re
        s=re.sub(r'([\d.]+ [\d.]+)M\1(?=[LC])', r'\1', s) if False else s
        col='#%02x%02x%02x'%tuple(int(c*255) for c in fill)
        paths.append((s,col, dr.get('even_odd',False)))
    # bbox
    xs=[];ys=[]
    for dr in p.get_drawings():
        r=dr['rect']
        if clip.contains(r) and dr.get('fill') is not None and keep(dr['fill']): xs+= [r.x0,r.x1]; ys+=[r.y0,r.y1]
    x0,y0,x1,y1=min(xs),min(ys),max(xs),max(ys)
    body=''.join(f'<path fill="{recolor(c) if recolor else c}" fill-rule="{"evenodd" if eo else "nonzero"}" d="{s}"/>' for s,c,eo in paths)
    svg=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x0)} {f(y0)} {f(x1-x0)} {f(y1-y0)}">{body}</svg>'
    open(out,'w').write(svg); print(out,len(paths),len(svg),(x0,y0,x1,y1))

O='D:/sites/chinainbox/assets/img/'
export(0,(200,150,760,900),O+'logo-stack.svg')
for i in [6,8]:
  for dr in d[i].get_drawings(): print(i, dr['rect'], dr.get('fill'))
