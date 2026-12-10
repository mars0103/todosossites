import re, pathlib
root=pathlib.Path(__file__).resolve().parent.parent
def sub(m):
    s=(root/'assets/img'/(m.group(1)+'.svg')).read_text(encoding='utf8')
    return s.replace('<svg ','<svg aria-hidden="true" focusable="false" class="svg-'+m.group(1)+'" ',1)
for tplname,outp in (('index.tpl.html','index.html'),('pedido.tpl.html','pedido/index.html')):
    tpl=(root/'_build'/tplname).read_text(encoding='utf8')
    out=re.sub(r'<!--svg:([\w-]+)-->',sub,tpl)
    (root/outp).parent.mkdir(parents=True,exist_ok=True)
    (root/outp).write_text(out,encoding='utf8'); print('ok',outp,len(out))
