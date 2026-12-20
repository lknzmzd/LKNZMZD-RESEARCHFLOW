"""Static link, package integrity and Cloudflare origin checks. Standard library only."""
import os, sys, json, zipfile, shutil, tempfile, subprocess
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit
from io import BytesIO

root=Path(__file__).resolve().parents[1]
class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links=[];self.ids=set()
    def handle_starttag(self,tag,attrs):
        attrs=dict(attrs)
        if 'id' in attrs:
            assert attrs['id'] not in self.ids
            self.ids.add(attrs['id'])
        for key in ('href','src'):
            if key in attrs:self.links.append(attrs[key])

def check(directory):
    pages={}
    for path in directory.rglob('*.html'):
        parser=Links()
        parser.feed(path.read_text(encoding='utf-8'))
        pages[path]=parser
    assert len(pages)==5
    for path,parser in pages.items():
        for link in parser.links:
            target=urlsplit(urljoin('https://test.invalid/'+path.relative_to(directory).as_posix(),link))
            if target.hostname!='test.invalid':
                assert target.scheme=='https'
                continue
            dest=directory/target.path.lstrip('/')
            if dest.is_dir():dest=dest/'index.html'
            assert dest.is_file(),(path,link)
            if target.fragment:assert target.fragment in pages[dest].ids,(link,dest)
    assert (directory/'_headers').exists()
    assert not list(directory.rglob('.env*'))
    with zipfile.ZipFile(directory/'downloads/ResearchFlow-Chrome.zip') as archive:
        assert archive.testzip() is None
        m=json.loads(archive.read('manifest.json'))
        assert m['content_scripts'][0]['matches']==[m['homepage_url']+'*']
        assert m['version']=='1.1.0'
        assert 'website.js' in archive.namelist()
    return m['homepage_url']

site=root/'dist/site'
print('Site and download verified for',check(site))
with zipfile.ZipFile(root/'dist/LKNZMZD-ResearchFlow-1.1.0-Cloudflare.zip') as z:
    assert z.testzip() is None and 'index.html' in z.namelist()
    for path in site.rglob('*'):
        if path.is_file():assert z.read(path.relative_to(site).as_posix())==path.read_bytes()
with tempfile.TemporaryDirectory() as temp:
    temp=Path(temp)
    for name in ['tools','extension','web']:
        shutil.copytree(root/name,temp/name)
    env={**os.environ,'CF_PAGES_URL':'https://f9d01234.lknzmzd-researchflow.pages.dev','RESEARCHFLOW_ORIGIN':''}
    for hostname,expected in [('', 'https://lknzmzd-researchflow.pages.dev/'),('https://researchflow.example.com','https://researchflow.example.com/'),('https://*.example.com',None),('https://example.com/x',None),('http://example.com',None)]:
        env['RESEARCHFLOW_ORIGIN']=hostname
        proc=subprocess.run([sys.executable,'tools/build.py'],cwd=temp,env=env,capture_output=True)
        if expected:
            assert proc.returncode==0,proc.stderr
            assert check(temp/'dist/site')==expected
        else:assert proc.returncode!=0
print("Cloudflare URL, domain override, unsafe origin rejection and archive checks passed")
