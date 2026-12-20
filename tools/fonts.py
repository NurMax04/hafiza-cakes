# Қаріптерді Google Fonts-тан сайттың fonts/ папкасына көшіру: әр қаріптен бір файл, тек керекті әріптер.
# Іске қосу: python tools/fonts.py (сайт папкасында). Жаңа әріп керек болса, төмендегі жолға қосыңыз.
import os,re,sys,urllib.parse,urllib.request
UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'
RU=''.join(map(chr,range(0x410,0x450)))+'Ёё'
KZ='ӘәҒғҚқҢңӨөҰұҮүҺһІі'
MORE='ЎўҲҳҶҷӢӣӮӯЄєЇїҐґ'                       # көрші тілдердің аттары: өзбек, тәжік, украин
ASCII=''.join(map(chr,range(0x20,0x7f)))
LAT='ÄÖÜäöüßÇçĞğİıŞşÑñÉéÈèÀàÂâÊêÎîÔôÛû'
PUN='\u00a0«»„“”‘’–—−…•·×≈№°©₸€₽'
SETS={'onest':('Onest:wght@400..700',ASCII+RU+KZ+MORE+LAT+PUN),'fira-sans-extra-condensed':('Fira+Sans+Extra+Condensed:wght@800',ASCII+RU+KZ+MORE+LAT+PUN),
      'pacifico':('Pacifico',ASCII+RU+KZ+MORE+LAT+PUN),'cormorant-garamond':('Cormorant+Garamond:wght@600',RU+KZ+' ')}
OFL={'onest':'onest','fira-sans-extra-condensed':'firasansextracondensed','pacifico':'pacifico','cormorant-garamond':'cormorantgaramond'}
get=lambda u:urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=30).read()
os.makedirs('fonts',exist_ok=True)
for n,(fam,text) in SETS.items():
    css=get('https://fonts.googleapis.com/css2?family='+fam+'&display=swap&text='+urllib.parse.quote(text)).decode()
    urls=re.findall(r'url\((https://fonts\.gstatic\.com/[^)]+)\)',css)
    assert len(urls)==1,(n,len(urls),css[:300])
    b=get(urls[0]);assert b[:4]==b'wOF2',b[:8]
    open(f'fonts/{n}.woff2','wb').write(b)
    lic=get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{OFL[n]}/OFL.txt');open(f'fonts/{n}-OFL.txt','wb').write(lic)
    sys.stdout.buffer.write(f'{n}: {len(b)/1024:.1f} KB, {re.search("font-weight: (.*?);",css)[1]}, {lic.decode().splitlines()[0][:90]}\n'.encode())
