# Cuts the menu picture (tools/warrior-source.webp, chosen by the game's owner) into three layers: the man, and two signs with
# his hands on them, so that each sign can move when it is pressed. Run from the main folder: python tools/make-menu-art.py
from PIL import Image,ImageDraw,ImageFilter,ImageChops,ImageOps
S=Image.open('tools/warrior-source.webp').convert('RGB');W,H=1108,1200
TOP,BOT,X0,X1,GL,GR=828,1186,18,1087,538,568   # signs: top, bottom, outer sides, inner sides
oB=1408                                         # where the board of the picture ends
def ramp(size,f,down=True):                     # a grey picture that changes only downward (or only across)
    n=size[1] if down else size[0];r=Image.new('L',(1,n) if down else (n,1));r.putdata([int(255*max(0,min(1,f(i)))) for i in range(n)]);return r.resize(size)
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def edges(l,t,r,b):
    m=ramp((W,H),lambda x:smooth(0,l,x)*smooth(0,r,W-1-x),False);return ImageChops.multiply(m,ramp((W,H),lambda y:(smooth(0,t,y) if t else 1)*(smooth(0,b,H-1-y) if b else 1)))
# the man: below the board's top edge he goes on, in shadow
base=S.crop((0,0,W,H));low=ImageOps.flip(S.crop((0,2*(TOP-6)-H,W,TOP-8)));shade=ramp(low.size,lambda i:.46*(1-smooth(0,low.size[1],i))+.05)
base.paste(ImageChops.multiply(low,Image.merge('RGB',[shade]*3)),(0,TOP-4))
def out(rgb,al,box,name):
    o=rgb.copy();o.putalpha(al);o.crop(box).save('art/'+name,quality=88,method=6,alpha_quality=95);return o
man=out(base,edges(46,70,46,60),(0,0,W,H),'warrior.webp')
def sign(left):
    rgb=S.crop((0,0,W,H));xa,xb=(X0,GL) if left else (GR,X1);R=60;cut=BOT-90
    foot=S.crop((xa,oB-130,xb,oB));rgb.paste(foot,(xa,BOT-130),ramp(foot.size,lambda i:i/40))
    # the inner upright and its corners come from the other side of the same board
    ix,ox=(xb-R,X1-R) if left else (xa,X0);rgb.paste(S.crop((ox,960,ox+R,960+cut-900)),(ix,900));c=S.crop((ox,oB-130,ox+R,oB));rgb.paste(c,(ix,BOT-130),ramp(c.size,lambda i:i/30))
    c=ImageOps.flip(c);rgb.paste(c,(ix,TOP),ramp(c.size,lambda i:(130-i)/30))
    al=Image.new('L',(W,H),0);ImageDraw.Draw(al).rounded_rectangle((xa+2,TOP+2,xb-3,BOT-2),6,fill=255);al=al.filter(ImageFilter.GaussianBlur(.8));m=Image.new('L',(W,H),0)
    hand=[(4,850),(8,812),(40,775),(90,748),(140,740),(190,748),(228,775),(238,820),(238,840),(4,880)] if left else [(842,840),(842,800),(858,768),(900,745),(960,738),(1015,752),(1062,785),(1096,825),(1100,880),(1085,900),(842,870)]
    ImageDraw.Draw(m).polygon(hand,fill=255);al=ImageChops.lighter(al,m.filter(ImageFilter.GaussianBlur(3)));al=ImageChops.multiply(al,edges(10,0,10,0))
    return out(rgb,al,(0,730,GL+6,H) if left else (GR-6,730,W,H),'sign-left.webp' if left else 'sign-right.webp')
prev=Image.new('RGBA',(W,H),(25,23,20,255))
for l in (man,sign(True),sign(False)):prev.alpha_composite(l)
prev.convert('RGB').save('../menu-preview.png')
