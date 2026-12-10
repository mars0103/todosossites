import os, urllib.request, json
from PIL import Image
from rembg import remove, new_session
R='https://pikaso.cdnpk.net/private/production/'
items=[
('fone','5954739453/render.png?token=exp=1794182400~hmac=de5c29444eae43cde19b7d6554146ac787f96b2582abd52eb35c320193e4fd61'),
('smartwatch','5954740016/render.png?token=exp=1794182400~hmac=df129f6c8e89e7e997afe82b66fee494b8106b591b003d17ad8408554ed9829d'),
('caixa','5954740185/render.png?token=exp=1794182400~hmac=2574df06a17b553a7dbefbc5bbcd5b58a65479f497fdec147aa168d45ab96b4a'),
('camera','5954740551/render.png?token=exp=1794182400~hmac=363567e23d5c16598b2204cff3a612e9fd918ea3609e2e22c751d7e427f2e14d'),
('controle','5954740763/render.png?token=exp=1794182400~hmac=5a1df27609946bdd238828532529e3178b7831e803eac3e3caedd6d78e2ca75b'),
('celular','5954740612/render.png?token=exp=1794182400~hmac=fb9f1d5cf95003096ea4d517d188fcd60e0476caae3d82de28ebae7ea322f272'),
('airfryer','5954740927/render.png?token=exp=1794182400~hmac=d48b3e5f78d977fcc3ff517508d75084e35afc02d21fb44738231eb584097f18'),
('espresso','5954740970/render.png?token=exp=1794182400~hmac=278ed6d976af65b219d692b1b7362f092a851e8054405d4522f33643860fb7f8'),
('robo','5954741181/render.png?token=exp=1794182400~hmac=b259a53d599c455fa2337fb6d8a2a05ba41013b8ddc0be1bf865e35668321fee'),
('liquidificador','5954741326/render.png?token=exp=1794182400~hmac=219ebac20e813f12a8aea58f6124f3b29c119344bc906362db454f1d29889413'),
('tenis','5954741759/render.png?token=exp=1794182400~hmac=93202ed32d238bf4fea9efe3a4764d29e4b6f1be10ea63318f1689c8fbdf8a92'),
('mochila','5954742161/render.png?token=exp=1794182400~hmac=0c7970e773dd337d0d73ed86161719fefd41f5e10952375700602208b7e99530'),
]
W=os.path.join('D:'+os.sep,'sites','_tools','out','ml'); O=os.path.join('D:'+os.sep,'sites','mercadolivre','img','p')
sess=new_session('isnet-general-use')
for n,u in items:
    raw=os.path.join(W,n+'.png')
    if not os.path.exists(raw): urllib.request.urlretrieve(R+u,raw)
    im=Image.open(raw).convert('RGB'); r=remove(im,session=sess)
    bb=r.getchannel('A').point(lambda v:255 if v>24 else 0).getbbox(); r=r.crop(bb)
    # quadrado com respiro
    s=max(r.size); c=Image.new('RGBA',(int(s*1.12),int(s*1.12)),(0,0,0,0)); c.paste(r,((c.width-r.width)//2,(c.height-r.height)//2),r); c.thumbnail((800,800))
    c.save(os.path.join(O,n+'.webp'),quality=90,method=6); print(n,c.size)
