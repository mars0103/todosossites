import os, json
import numpy as np
from PIL import Image, ImageFilter
from rembg import remove, new_session
from scipy import ndimage as ndi
S = 'D:/sites/subway/assets/site/'
O = 'D:/sites/subway/assets/opt/'
os.makedirs(O, exist_ok=True)
sess = new_session('isnet-general-use')
M = {
 'pao-italiano': 'PAO_ITALIANO_301f1b76a0.png',
 'pao-integral': 'Pao_Integral_300x300_8e06e78aeb.png',
 'pao-aveia': 'Pao_Integral_com_Aveia_300x300_1_bf578db1b7.png',
 'pao-queijos': 'foto_mobile_paes_pao_3_queijos_58de2b89c8.png',
 'pao-parmesao': 'foto_mobile_paes_pao_parmesao_e_oregano_e1ca13a00d.png',
 'pao-alho': 'im_SZA_0008_26_AH_pao_manteiga_e_alho_c2d3c69f69.png',
 'm-alioli': 'SZA_0008_26_CX_Molho_Alioli_626x626_1_0d28e318ad.png',
 'm-barbecue': 'SZA_0008_26_CX_Molho_Barbecue_626x626_1_979663019c.png',
 'm-cebola': 'SZA_0008_26_CX_Molho_Cebola_Agridoce_626x626_1_f7cba32ec1.png',
 'm-chipotle': 'SZA_0008_26_CX_Molho_Chipotle_626x626_1_51aa393f36.png',
 'm-maionese': 'SZA_0008_26_CX_Molho_Maionese_626x626_1_47d2a9f75a.png',
 'm-temperada': 'SZA_0008_26_CX_Molho_Maionese_Temperada_626x626_1_fbe80c156a.png',
 'm-mostarda': 'SZA_0008_26_CX_Molho_Mostarda_e_Mel_626x626_1_222937b0b5.png',
 'm-parmesao': 'SZA_0008_26_CX_Molho_Parmesao_626x626_1_c2bd22d297.png',
 'm-biquinho': 'SZA_0008_26_CX_Molho_Pimenta_Biquinho_626x626_1_22ed201501.png',
 'm-ranch': 'SZA_0008_26_CX_Molho_Ranch_300x300_1_180020f825.png',
 'm-supreme': 'SZA_0008_26_CX_Molho_Supreme_626x626_1_3f2d886009.png',
 'b-agua': 'foto_mobile_bebidas_agua_crystal_e9112ea996.png',
 'b-energetico': 'foto_mobile_bebidas_energetico_monster_juice_65554e673c.png',
 'b-cha': 'foto_mobile_bebidas_ice_tea_leao_pessego_zero_8f61ac3ab8.png',
 'b-suco': 'foto_mobile_bebidas_suco_del_valle_1_bc8c7d861e.png',
 'b-refri': 'im_SZA_0008_26_AN_6ca811d535.png',
 'c-moca': 'cookie_preview_9d1f82959e.png',
 'c-nutella': 'SZA_0008_26_EC_Cookie_Nutella_site_1_1_098f5e1b2c.png',
 'c-brigadeiro': 'cookie_recheado_b14fe140e0.png',
 'c-macadamia': 'foto_mobile_acompanhamentos_cookie_macadamia_frontal_4e027c7574.png',
 'c-gotas': 'foto_mobile_acompanhamentos_cookies_gotas_de_chocolate_127c911454.png',
 'c-chocolate': 'foto_mobile_acompanhamentos_cookie_double_choco_chip_405500886f.png',
 'a-batata': 'foto_mobile_acompanhamentos_batata_rustica_242a22c194.png',
 'a-chips': 'foto_mobile_acompanhamentos_chips_9e47d7b431.png',
}
meta = {}
def clean(r, fill=True):
    a = np.array(r.getchannel('A')).astype(float)
    m = a > 150
    lab, n = ndi.label(m)
    if n > 1:
        sz = ndi.sum(m, lab, range(1, n + 1))
        m = np.isin(lab, [i + 1 for i, s in enumerate(sz) if s > sz.max() * 0.03])
    if fill:
        m = ndi.binary_fill_holes(m)
    al = Image.fromarray((m * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(0.9))
    r.putalpha(al)
    return r.crop(al.point(lambda v: 255 if v > 20 else 0).getbbox())
for k, f in M.items():
    im = Image.open(S + f).convert('RGB')
    rr = remove(im, session=sess).convert('RGBA'); rr = Image.merge('RGBA', (*im.split(), rr.getchannel('A'))); r = clean(rr, fill=not k.startswith('b-refri'))
    r.thumbnail((520, 520), Image.LANCZOS)
    r.save(O + k + '.webp', quality=92, method=6)
    meta[k] = r.size
    print(k, r.size, flush=True)
# cuba (bowl de salada): recorte circular
im = Image.open('D:/sites/subway/assets/raw/bowl.png').convert('RGB')
rr = remove(im, session=sess).convert('RGBA'); rr = Image.merge('RGBA', (*im.split(), rr.getchannel('A'))); r = clean(rr)
r.thumbnail((1100, 1100), Image.LANCZOS)
r.save('D:/sites/subway/assets/layer/bowl.webp', quality=92, method=6)
print('bowl', r.size)
json.dump(meta, open(O + 'meta.json', 'w'))
