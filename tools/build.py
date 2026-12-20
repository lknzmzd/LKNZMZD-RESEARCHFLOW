"""Bundle the offline demo, unpacked extension and reproducible source archives."""
from pathlib import Path
import base64, re, zipfile, json
root = Path(__file__).resolve().parents[1]
src = root/'extension'
output = root/'dist'
output.mkdir(exist_ok=True)
version = json.loads((src/'manifest.json').read_text())['version']
prefix = 'LKNZMZD-ResearchFlow-'+version+'-'
def data(rel,typ):
    return 'data:'+typ+';base64,'+base64.b64encode((src/rel).read_bytes()).decode()
def read(path):
    return path.read_text(encoding='utf-8')
def zip_tree(start,name):
    with zipfile.ZipFile(output/(prefix+name+'.zip'),'w',zipfile.ZIP_DEFLATED) as z:
        for path in sorted(start.rglob('*')):
            rel=path.relative_to(start)
            if set(rel.parts)&{'__pycache__','dist','node_modules','.git','.venv','.pytest_cache'}:continue
            if path.is_file() and not path.name.startswith('.'):
                info=zipfile.ZipInfo(str(rel.as_posix()),(2026,12,20,0,0,0))
                info.external_attr=0o100644<<16
                z.writestr(info,path.read_bytes(),compress_type=zipfile.ZIP_DEFLATED)
html=read(src/'index.html')
css=read(src/'style.css')
for font in (src/'fonts').glob('*.woff2'):
    css=css.replace('fonts/'+font.name,data('fonts/'+font.name,'font/woff2'))
html=html.replace('href="icons/32.png"','href="'+data('icons/32.png','image/png')+'"')
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>')
html=html.replace('<script src="app.js"></script>','<script>'+read(root/'tools/example.js')+'</script>\n<script src="app.js"></script>')
html=re.sub(r'<script src="([^"]+)"></script>',lambda m:'<script>'+read(src/m[1])+'</script>',html)
html=html.replace('<head>',"""<head>
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data:; base-uri 'none'; form-action 'none'">
""")
html+='<!--\n'+read(src/'fonts/OFL.txt').replace('--','–')+'\n-->'
(output/(prefix+'Demo.html')).write_text(html,encoding='utf-8')
# Package an installer whose single allowed website matches this deployment.
import os, shutil, tempfile
from urllib.parse import urlsplit
manifest=json.loads(read(src/'manifest.json'))
requested=os.environ.get('RESEARCHFLOW_ORIGIN','').strip()
if not requested and os.environ.get('CF_PAGES_URL'):
    hostname=urlsplit(os.environ['CF_PAGES_URL']).hostname or ''
    if len(hostname.split('.'))<3 or not hostname.endswith('.pages.dev'):
        raise ValueError('Set RESEARCHFLOW_ORIGIN to your HTTPS production origin.')
    requested='https://' + '.'.join(hostname.split('.')[-3:])
if not requested:
    requested=manifest['homepage_url']
if not re.fullmatch(r'https://(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}/?',requested,re.I):
    raise ValueError('Use one exact HTTPS hostname without a port, path, wildcard or query.')
origin=requested.lower().rstrip('/')+'/'
manifest['homepage_url']=origin
manifest['content_scripts'][0]['matches']=[origin+'*']
with tempfile.TemporaryDirectory() as work:
    package=Path(work)/'extension'
    shutil.copytree(src,package)
    (package/'manifest.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf-8')
    zip_tree(package,'Chrome')
site=output/'site'
if site.exists():
    shutil.rmtree(site)
shutil.copytree(root/'web',site)
shutil.copyfile(root/'tools/icon.svg',site/'assets/mark.svg')
(site/'downloads').mkdir()
shutil.copyfile(output/(prefix+'Chrome.zip'),site/'downloads/ResearchFlow-Chrome.zip')
lib=site/'library'
lib.mkdir()
for name in ['core.js','visual.js','style.css','app.js','db.js']:
    shutil.copyfile(src/name,lib/name)
shutil.copytree(src/'fonts',lib/'fonts')
page=read(src/'index.html').replace('<html lang="en">','<html lang="en" data-host="web">')
page=page.replace('icons/32.png','../assets/mark.svg').replace('  <script src="capture.js"></script>\n','')
(lib/'index.html').write_text(page,encoding='utf-8')
demo=site/'demo'
demo.mkdir()
shutil.copyfile(root/'tools/example.js',demo/'example.js')
page=page.replace('href="style.css"','href="../library/style.css"').replace('src="','src="../library/').replace('<script src="../library/app.js">','<script src="example.js"></script>\n  <script src="../library/app.js">')
(demo/'index.html').write_text(page,encoding='utf-8')
zip_tree(site,'Cloudflare')
zip_tree(root,'Source')
print('Built',prefix,'for',origin,'in',output)
