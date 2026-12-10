import os
import numpy as np, cv2
from PIL import Image, ImageFilter
from scipy import ndimage as ndi
S = os.path.join('D:' + os.sep, 'sites', '_tools', 'out', 'sd')
C = os.path.join(S, 'cut')
back = Image.open(os.path.join(C, '15469288882420_2.png')).convert('RGBA')
front = Image.open(os.path.join(C, '15469288882420_1.png')).convert('RGBA')
bw, bh = back.size
ba = np.array(back)
al = ba[..., 3] > 128
# remove skin (mao) no recorte de costas
hsv = np.array(back.convert('RGB').convert('HSV')).astype(int)
sk = (hsv[..., 0] <= 22) & (hsv[..., 1] >= 60) & (hsv[..., 1] <= 205) & (hsv[..., 2] > 55)
z = np.zeros_like(al); z[int(.45 * bh):, int(.8 * bw):] = True
al &= ~(sk & z)
al = ndi.binary_opening(al, iterations=3)
lab, n = ndi.label(al); sz = ndi.sum(al, lab, range(1, n + 1)); al = lab == (1 + int(np.argmax(sz)))
al = ndi.binary_fill_holes(al)
# silhueta "cheia" (sem decote) por envoltoria de linha
hull = np.zeros_like(al)
for y in range(bh):
    xs = np.where(al[y])[0]
    if len(xs): hull[y, xs.min():xs.max() + 1] = True
# inpaint da estampa PFC (pixels marrons/escuros no miolo)
rgb = ba[..., :3].copy()
lum = rgb.astype(int).sum(axis=2) / 3
mask = np.zeros(al.shape, np.uint8)
core = np.zeros_like(al); core[int(.08 * bh):int(.82 * bh), int(.28 * bw):int(.70 * bw)] = True
mask[(lum < 205) & core & al] = 255
mask = cv2.dilate(mask, np.ones((9, 9), np.uint8))
inp = cv2.inpaint(cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR), mask, 9, cv2.INPAINT_TELEA)
inp = cv2.cvtColor(inp, cv2.COLOR_BGR2RGB)
# suaviza o miolo (remove restos da estampa) com blur forte na regiao do inpaint
bl = cv2.GaussianBlur(inp, (0, 0), 14)
m3 = cv2.GaussianBlur(mask, (0, 0), 6)[..., None] / 255.0
base = (inp * (1 - m3) + bl * m3).astype(np.uint8)
# estende a frente: escala por largura de decote
fa = np.array(front)
fw, fh = front.size
s = bw / fw
fr = front.resize((int(fw * s), int(fh * s)), Image.LANCZOS)
frA = np.array(fr)
ph, pw = frA.shape[:2]
# white balance do patch para casar com a base
def med(a, x0, x1, y0, y1, al_=None):
    reg = a[int(y0 * a.shape[0]):int(y1 * a.shape[0]), int(x0 * a.shape[1]):int(x1 * a.shape[1])]
    return np.median(reg[..., :3].reshape(-1, 3), axis=0)
mb = med(base, .35, .65, .55, .8)
mf = med(frA, .08, .25, .55, .85)
gain = np.clip(mb / np.maximum(mf, 1), 0.7, 1.4)
print('gain', gain, mb, mf)
fo = frA[..., :3].astype(float)
L = fo.mean(axis=2, keepdims=True)
Lref = np.median(L[int(.55 * ph):int(.85 * ph), int(.08 * pw):int(.25 * pw)])
tint = mb[None, None, :]
Lb = cv2.GaussianBlur(L[..., 0], (0, 0), 22)[..., None]
shade = np.clip(0.86 + 0.14 * (Lb / Lref), 0.86, 1.03)
det = np.clip(L / np.maximum(Lb, 1), 0, 1.3)
grey = np.clip(tint * shade * det, 0, 255)
t = np.clip((fo[..., 0:1] - fo[..., 2:3]) / 40.0, 0, 1)
frRGB = np.clip(grey * (1 - t) + fo * t, 0, 255).astype(np.uint8)
canvas = base.copy()
H, W = al.shape
fadeH = int(0.14 * bh)
ph2 = min(ph, bh)
alpha_final = np.zeros((H, W), float)
alpha_final[:] = al
# zona do patch
patA = frA[..., 3].astype(float) / 255
ys = np.arange(ph2)[:, None]
wgt = np.clip((ph2 - ys) / fadeH, 0, 1)  # 1 no topo, cai ate 0 na base do patch
x_off = 0
reg = (slice(0, ph2), slice(0, min(pw, W)))
pw2 = min(pw, W)
newrgb = canvas[reg].astype(float) * (1 - wgt[..., None]) + frRGB[:ph2, :pw2].astype(float) * wgt[..., None]
canvas[reg] = newrgb.astype(np.uint8)
# alpha: no topo usa alpha do patch (decote mais fundo) limitado pela silhueta cheia
top = patA[:ph2, :pw2]
a_top = np.minimum(top, hull[:ph2, :pw2].astype(float))
blend = np.clip((ph2 - ys) / fadeH, 0, 1)
a_reg = alpha_final[reg]
alpha_final[reg] = a_top * blend + a_reg * (1 - blend)
# tira o recorte de decote fundo que ficou por cima de preenchimento
alpha_final = np.clip(alpha_final, 0, 1)
b = alpha_final > 0.5
b = ndi.binary_fill_holes(b & True) | (b)
out = Image.fromarray(canvas).convert('RGBA')
out.putalpha(Image.fromarray((alpha_final * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8)))
out.save(os.path.join(C, 'PFC_FRONT.png'))
print(out.size)
