from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from zipfile import ZipFile,ZIP_DEFLATED
import shutil,json
base=Path('frontend/public/extension');store=Path('store');v=json.loads(Path('chrome/manifest.json').read_text())['version']
zipname='pastehub-'+v+'.zip'
locales=sorted(p.parent.name for p in Path('chrome/_locales').glob('*/messages.json'))
if not locales:raise SystemExit('no _locales found')
with ZipFile(base/zipname,'w',ZIP_DEFLATED) as z:
 for p in sorted(Path('chrome').iterdir()):
  if p.suffix in ('.png','.html','.js','.css','.json','.txt'):z.write(p,p.name)
 for p in sorted(Path('chrome/_locales').rglob('*.json')):z.write(p,p.relative_to('chrome'))
shutil.copy(store/'send.png',base/'send.png')
for name,title,sub in [('send','选中，确认，发送。','文字、链接和图片，随手传到手机。'),('receive','六位码，跨设备取件。','在浏览器打开取件页，无需登录。')]:
 im=Image.new('RGB',(1280,800),'#edf4ff');d=ImageDraw.Draw(im)
 for y,t,size,color in [(194,'PASTEHUB   /   得福传输',27,'#175bcc'),(314,title,52,'#152c47'),(410,sub,28,'#526982'),(568,'10 分钟有效   ·   可选单次提取',22,'#175bcc')]:d.text((72,y),t,font=ImageFont.truetype('/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc',size),fill=color)
 pic=Image.open(store/(name+'.png'));pic=pic.resize((455,round(pic.height*455/pic.width)));im.paste(pic,(735,(800-pic.height)//2));im.save(store/('screen-'+name+'.png'))
for x,y in [(440,280),(1400,560)]:
 im=Image.new('RGB',(x,y),'#1256cc');d=ImageDraw.Draw(im);s=y//2
 for r in [y,y*3//4,y//2]:d.ellipse((x//2-r,y//2-r,x//2+r,y//2+r),outline='#3978de',width=4)
 logo=Image.open('frontend/public/icon-512.png').convert('RGBA').resize((s,s));im.paste(logo,((x-s)//2,(y-s)//2),logo);im.save(store/f'tile-{x}.png')
with ZipFile(base/('store-kit-'+v+'.zip'),'w',ZIP_DEFLATED) as z:
 for p in [base/zipname,Path('chrome/128.png'),store/'listing.txt',*store.glob('screen-*.png'),*store.glob('tile-*.png')]:z.write(p,p.name)
print('built',base/zipname,'locales='+','.join(locales))
print('built',base/('store-kit-'+v+'.zip'))
