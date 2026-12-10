import os, glob
from PIL import Image
R = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd', 'raw')
O = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd', 'sheets')
os.makedirs(O, exist_ok=True)
ids = '15469430767860 15469330923764 15469288882420 15469121962228 15469334528244 15469338329332 15435726749940 9406956306676 9244093350132 9246331371764 15469444432116 15469446463732'.split()
for i in ids:
    fs = sorted(glob.glob(os.path.join(R, i + '_*.jpg')))
    ims = [Image.open(f).convert('RGB') for f in fs]
    h = 420
    ims = [im.resize((int(im.width * h / im.height), h)) for im in ims]
    sh = Image.new('RGB', (sum(im.width for im in ims), h), 'white')
    x = 0
    for im in ims:
        sh.paste(im, (x, 0)); x += im.width
    sh.save(os.path.join(O, i + '.jpg'), quality=85)
    print(i, len(fs), sh.size)
