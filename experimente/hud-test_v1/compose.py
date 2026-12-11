import sys
from PIL import Image, ImageDraw, ImageFont
names=[('heute','Heute (V0.3.4)'),('a','A · Klar'),('b','B · Märchenbuch'),('c','C · Mondlicht')]
def font(sz):
    for f in ['C:/Windows/Fonts/segoeuib.ttf','C:/Windows/Fonts/arialbd.ttf']:
        try: return ImageFont.truetype(f,sz)
        except: pass
    return ImageFont.load_default()
W,H,BAR,GAP=1200,540,64,16
for sit,title in [('1_flug','Im Flug: neuer Ort'),('2_greifen','Sitzen: Fundstück in Reichweite'),('3_tragen_menue','Mit Fundstück im Flug, Menü offen')]:
    head=80
    sheet=Image.new('RGB',(2*W+3*GAP, head+2*(H+BAR)+3*GAP),(14,18,28))
    d=ImageDraw.Draw(sheet); d.text((GAP,22),'HUD-Vergleich · '+title,fill=(255,220,150),font=font(38))
    for i,(n,label) in enumerate(names):
        im=Image.open(f'shots/{n}_{sit}.png').convert('RGB').resize((W,H),Image.LANCZOS)
        x=GAP+(i%2)*(W+GAP); y=head+GAP+(i//2)*(H+BAR+GAP)
        d.text((x+4,y+10),label,fill=(240,235,225),font=font(36))
        sheet.paste(im,(x,y+BAR))
    sheet.save(f'hud_vergleich_{sit}.jpg',quality=86)
    print('ok',sit,sheet.size)
