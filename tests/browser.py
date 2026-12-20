"""Browser QA. Launch on a disposable profile. No remote services are contacted.
Set CHROME_BIN for a non-default Chromium executable. SECOND_BRAIN_SRC points
at a checkout of Second Brain v0.3.0 with its dev dependencies installed.
"""
from pathlib import Path
import tempfile, os, sys, secrets, json
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]
src=root/'extension'
demo=next((root/'dist').glob('*-Demo.html')).as_uri()
expect.set_options(timeout=4000)
def capture(page):
    # Exercise the actual isolated function with a real selection in a publisher fixture.
    fixture="""<html><head><title>Fallback</title>
    <meta name="citation_title" content="Learning & Attention">
    <meta name="citation_author" content="Gray, Ana">
    <meta name="citation_author" content="Kai Li">
    <meta name="citation_journal_title" content="Review">
    <meta name="citation_publication_date" content="2025/07/01">
    <meta name="citation_doi" content="10.1000/test">
    <link rel="canonical" href="https://journals.example/p/7">
    </head><body><article><p>First line of text.</p><p>Private local snapshot.</p></article></body></html>"""
    page.route('https://journals.example/**',lambda r:r.fulfill(body=fixture,content_type='text/html'))
    page.goto('https://journals.example/p/7?utm_source=abc')
    page.add_script_tag(path=str(src/'capture.js'))
    draft=page.evaluate("""async () => {
        window.chrome=window.chrome||{};
        chrome.scripting={executeScript:async ({func})=>[{result:func()}]};
        const range=document.createRange();range.selectNodeContents(document.querySelector('p'));
        window.getSelection().addRange(range);
        return captureTab({id:42,url:location.href});
    }""")
    assert draft['authors']=='Gray, Ana; Kai Li' and draft['quote']=='First line of text.'
    assert draft['title']=='Learning & Attention' and draft['type']=='Paper'
    assert draft['doi']=='10.1000/test' and draft['year']=='2025'
    assert draft['url']=='https://journals.example/p/7' and 'Private' in draft['snapshot']
    print('Publisher metadata, canonical URL, quote and snapshot passed')
    return draft

def screen(p,name):
    if os.environ.get('QA_DIR'):p.screenshot(path=str(Path(os.environ['QA_DIR'])/(name+'.png')))
def click(p,action):
    p.locator('[data-a="'+action+'"]:visible').first.click()
def nav(p,key):
    p.locator('.nav[data-key="'+key+'"]').click()
def submit(p):
    p.locator('button[type=submit]').click()
def fill(p,name,value):
    p.locator('[name="'+name+'"]').fill(value)
def checkWidth(p):
    assert p.evaluate('document.documentElement.scrollWidth <= innerWidth+1')

def demo_test(p):
    p.goto(demo)
    expect(p.locator('.card')).to_have_count(9)
    checkWidth(p)
    p.locator('#search').fill('transcripts')
    expect(p.locator('.card')).to_have_count(1)
    p.locator('#search').fill('')
    p.locator('.pill[data-key=Book]').click()
    expect(p.locator('.card')).to_have_count(2)
    p.locator('[data-key=list]').click()
    expect(p.locator('.list')).to_have_count(1)
    nav(p,'quote')
    expect(p.locator('.entry')).to_have_count(8)
    nav(p,'note')
    expect(p.locator('.entry')).to_have_count(10)
    nav(p,'favorites')
    expect(p.locator('.card')).to_have_count(3)
    click(p,'favorite')
    expect(p.locator('.card')).to_have_count(2)
    nav(p,'bib')
    p.select_option('#scope',label='Design & UX')
    expect(p.locator('#bibCount')).to_have_text('3 references')
    click(p,'selectNone');p.locator('.bibcheck').first.check()
    expect(p.locator('#bibCount')).to_have_text('1 reference')
    for s in ['Chicago','MLA','BibTeX','RIS','APA']:
        p.select_option('#style',label=s)
        assert 'Bennett' in p.inner_text('#preview')
    p.select_option('#style',label='BibTeX')
    with p.expect_download() as dl:click(p,'bibDownload')
    assert '@book' in dl.value.path().read_text()
    screen(p,'bib')
    nav(p,'all')
    click(p,'detail');click(p,'brainSend')
    expect(p.locator('dialog')).to_contain_text('only previews')
    click(p,'back');click(p,'close')
    p.set_viewport_size({'width':390,'height':844})
    p.reload();expect(p.locator('.card')).to_have_count(9)
    checkWidth(p);screen(p,'mobile')
    click(p,'detail');screen(p,'detail');checkWidth(p)
    click(p,'close');click(p,'menu');nav(p,'bib');checkWidth(p)
    p.set_viewport_size({'width':1280,'height':875})
    print('Demo, filtering, citations, favorites, download, mobile layout passed')

def library_test(p,draft):
    # Headless Shell has no browser chrome. Feed the captured fixture to the popup.
    p.add_init_script("""if (location.protocol==='file:'){
        window.chrome=window.chrome||{};
        chrome.permissions={request:async()=>true};
        chrome.tabs={query:async()=>[{id:1,url:'https://journals.example/p/7'}]};
        chrome.scripting={executeScript:async()=>[{result:"""+json.dumps(draft)+"""}]};
    }""")
    index=(src/'index.html').as_uri()
    p.set_viewport_size({'width':402,'height':600})
    p.goto(index+'?clip')
    expect(p.locator('[name=quote]')).to_have_value('First line of text.')
    p.select_option('[name=project]',value='+new')
    fill(p,'projectName','New research')
    fill(p,'note','Look at the graphs.')
    fill(p,'locator','p. 7')
    p.check('[name=snapshot]');screen(p,'popup')
    submit(p)
    expect(p.locator('h2')).to_have_text('Source saved')
    p.reload()
    expect(p.locator('body')).to_contain_text('Already saved')
    fill(p,'quote','Further passage.');submit(p)
    expect(p.locator('h2')).to_have_text('Entry added to the existing source')
    p.set_viewport_size({'width':1280,'height':875})
    p.goto(index)
    expect(p.locator('.card')).to_have_count(1)
    click(p,'detail');expect(p.locator('.entry')).to_have_count(2)
    click(p,'entryNew');fill(p,'note','Test note');submit(p)
    expect(p.locator('.entry')).to_have_count(3)
    click(p,'entryEdit');fill(p,'note','Test note (edited)');submit(p)
    expect(p.locator('dialog')).to_contain_text('Test note (edited)')
    click(p,'entryDelete');click(p,'confirm');expect(p.locator('.entry')).to_have_count(2)
    click(p,'edit')
    fill(p,'title','Learning & Attention <safe>')
    fill(p,'tags','attention, review')
    p.set_input_files('[name=pdf]',{'name':'Research.pdf','mimeType':'application/pdf','buffer':b'%PDF-1.6 test file\n%%EOF'})
    submit(p);expect(p.locator('.detail-title')).to_have_text('Learning & Attention <safe>')
    expect(p.locator('safe')).to_have_count(0)
    with p.expect_download() as dl:click(p,'pdf')
    assert dl.value.path().read_bytes().startswith(b'%PDF')
    click(p,'close')
    click(p,'project');click(p,'projectEdit');fill(p,'project','Thesis');submit(p)
    expect(p.locator('.badge')).to_have_text('Thesis')
    click(p,'settings')
    with p.expect_download() as dl:click(p,'backup')
    saved=dl.value.path()
    assert json.loads(saved.read_text())['sources'][0]['file']
    click(p,'close');click(p,'detail');click(p,'delete');click(p,'confirm')
    expect(p.locator('.card')).to_have_count(0)
    click(p,'settings');p.set_input_files('#importFile',saved)
    expect(p.locator('.card')).to_have_count(1)
    p.reload();click(p,'detail')
    expect(p.locator('.entry')).to_have_count(2)
    expect(p.locator('dialog')).to_contain_text('Research.pdf')
    click(p,'close');click(p,'add')
    fill(p,'title','A second source');fill(p,'authors','Test Author')
    fill(p,'url','javascript:alert(1)');submit(p)
    expect(p.locator('#status')).to_contain_text('HTTP')
    fill(p,'url','https://journal.example/article');submit(p)
    expect(p.locator('.card')).to_have_count(2)
    click(p,'add');click(p,'ris')
    ris=b'TY  - JOUR\nTI  - Real-world test\nAU  - Smith, Ana\nDO  - 10.1000/test2\nER  -\n'
    p.set_input_files('[name=ris]',{'name':'batch.ris','mimeType':'text/plain','buffer':ris+ris})
    expect(p.locator('#importPreview')).to_contain_text('1 duplicate')
    submit(p)
    expect(p.locator('.card')).to_have_count(3)
    print('Popup fixture, RIS import, duplicate append, notes, PDF, backup, projects and manual sources passed')

def brain_test(p,folder):
    if not os.environ.get('SECOND_BRAIN_SRC'):
        print('Second Brain integration skipped. Set SECOND_BRAIN_SRC to enable it.');return
    sys.path.insert(0,os.environ['SECOND_BRAIN_SRC'])
    from second_brain.api import create_app
    from fastapi.testclient import TestClient
    token=secrets.token_urlsafe(34)
    auth={'Authorization':'Bearer '+token}
    with TestClient(create_app(Path(folder)/'empty.sqlite3',token)) as client:
        def bridge(route):
            req=route.request
            headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'POST,GET,OPTIONS,PUT','Access-Control-Allow-Headers':'authorization,content-type,if-match','Access-Control-Allow-Private-Network':'true'}
            if req.method=='OPTIONS':
                route.fulfill(status=204,headers=headers)
                return
            res=client.request(req.method,urlparse(req.url).path,content=req.post_data_buffer,headers={k:v for k,v in req.all_headers().items() if k in ['authorization','if-match','content-type']})
            route.fulfill(status=res.status_code,headers=headers,content_type='application/json',body=res.content)
        p.route('http://127.0.0.1:8081/**',bridge)
        p.locator('.cardtitle',has_text='Learning').click()
        click(p,'brainSend')
        fill(p,'token','wrong'*8);submit(p)
        expect(p.locator('#status')).to_contain_text('Invalid token')
        fill(p,'token',token);submit(p)
        expect(p.locator('[data-a=send]')).to_be_visible()
        click(p,'send');expect(p.locator('#status')).to_have_text('Research note sent')
        def notes():return client.get('/api/v1/notes',headers=auth).json()
        note,=notes()
        assert note['kind']=='research' and note['project']=='Thesis' and note['tags']==['attention','review']
        assert 'First line of text.' in note['body'] and 'Private local snapshot' not in note['body']
        click(p,'entryNew');fill(p,'note','Sent annotation');submit(p)
        click(p,'brainSend');click(p,'send')
        expect(p.locator('#status')).to_have_text('Research note updated')
        latest,=notes()
        assert latest['id']==note['id'] and 'Sent annotation' in latest['body']
        # A concurrent dashboard edit must win.
        other={k:latest[k] for k in ('title','body','project','tags','source','kind')}
        other['body']='External edit'
        assert client.put('/api/v1/notes/'+note['id'],headers=auth,json=other).status_code==200
        click(p,'brainSend');click(p,'send')
        expect(p.locator('#status')).to_contain_text('changed in Second Brain')
        assert notes()[0]['body']=='External edit'
        click(p,'disconnect')
        expect(p.locator('[name=token]')).to_be_visible()
        assert token not in p.evaluate("async ()=>JSON.stringify(await DB.read())")
        print('Second Brain API auth, create, update, conflict protection and disconnect passed')

with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
    browser=pw.chromium.launch(headless=True,executable_path=os.environ.get('CHROME_BIN'),args=['--disable-gpu','--no-zygote','--single-process'])
    page=browser.new_page(viewport={'width':1366,'height':880},accept_downloads=True)
    page.set_default_timeout(4500)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    try:
        draft=capture(page)
        demo_test(page)
        library_test(page,draft)
        brain_test(page,tmp)
        assert not errors,errors
    except Exception:
        print('Browser errors:',errors)
        print('Status:',page.locator('#status').all_text_contents())
        screen(page,'failed')
        raise
    finally:
        browser.close()

