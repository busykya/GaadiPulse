"""Drives the interface against DevServer. Usage: ui.py OUTDIR"""
import sys, json, time, pathlib, datetime as D
from playwright.sync_api import sync_playwright
out = pathlib.Path(sys.argv[1]); out.mkdir(exist_ok=True)
root = pathlib.Path(__file__).resolve().parent.parent / 'app/src/main/assets/index.html'
MOCK = '''(()=>{const c=(m,a)=>{const x=new XMLHttpRequest();x.open('POST','http://127.0.0.1:8099/call',false);x.send(JSON.stringify([m,a]));return x.responseText};
const PNG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';const T={nowPlaying:()=>'{"title":"Home","artist":"Test Band"}',albumArt:()=>'',canSeeMusic:()=>false,canOverlay:()=>false,pickImage:i=>setTimeout(()=>App.on('image',{id:i}),50),image:()=>PNG,hasPerm:()=>true,isHome:()=>false,appIcon:()=>'',fix:()=>'{"lat":19.2047,"lon":72.8397}',apps:()=>'[{"pkg":"com.maps","name":"Maps"},{"pkg":"com.music","name":"Music"}]',save:(...a)=>c('save',a)==='true'};
window.Native=new Proxy({},{get:(_,m)=>T[m]||((...a)=>c(m,a))});
(async()=>{for(;;){try{const r=await(await fetch('http://127.0.0.1:8099/events')).json();for(const e of r)window.App&&App.on(e[0],e[1])}catch(e){await new Promise(r=>setTimeout(r,300))}}})()})()'''
bad = 0
def check(n, ok, got=''):
    global bad; bad += not ok; print('PASS' if ok else 'FAIL', n, got)
with sync_playwright() as p:
    b = p.chromium.launch(args=['--disable-web-security', '--allow-file-access-from-files'])
    c = b.new_context(viewport={'width': 400, 'height': 860}, device_scale_factor=2, has_touch=True, is_mobile=True)
    c.add_init_script(MOCK); g = c.new_page(); errs = []
    g.on('pageerror', lambda e: errs.append(str(e))); g.on('console', lambda m: m.type == 'error' and errs.append(m.text))
    g.goto(root.as_uri()); g.wait_for_timeout(500)
    shot = lambda n: (g.wait_for_timeout(280), g.screenshot(path=str(out / f'{n}.png')))
    A = lambda a, v=None: g.click(f'[data-a="{a}"]' + (f'[data-v="{v}"]' if v else '') + ' >> visible=true')
    day = lambda n: (D.date.today() - D.timedelta(days=n)).isoformat()
    shot('01-welcome'); A('vehicle'); 
    # picking a brand narrows models, a model narrows engines, and both fill in fuel and cc
    val = lambda n: g.input_value(f'.sheet [name={n}]'); pick = lambda n, v: g.select_option(f'.sheet [name={n}]', v)
    pick('brand', 'Maruti Suzuki'); shot('40-pick-model'); pick('model', 'Grand Vitara'); pick('engine', '1.5 Strong hybrid'); check('engine fills fuel and size', (val('fuel'), val('cc')) == ('hybrid', '1490'), (val('fuel'), val('cc')))
    pick('brand', 'Hyundai'); check('new brand clears model', val('model') == '' and g.locator('.sheet [name=engine]').count() == 0)
    models = g.eval_on_selector_all('.sheet [name=model] option', 'e=>e.map(x=>x.value)'); check('models follow brand', 'Creta' in models and 'Swift' not in models, len(models))
    g.click('.sheet [data-t=bike]'); brands = g.eval_on_selector_all('.sheet [name=brand] option', 'e=>e.map(x=>x.value)'); check('bikes have their own brands', 'Royal Enfield' in brands and 'Maruti Suzuki' not in brands, len(brands))
    pick('brand', 'Royal Enfield'); pick('model', 'Himalayan 750'); check('bike fills name and cc', (val('name'), val('cc')) == ('Himalayan 750', '743'), (val('name'), val('cc')))
    pick('brand', 'Ather'); pick('model', '450X'); check('electric', val('fuel') == 'ev'); g.click('.sheet [data-t=car]')
    pick('brand', 'Maruti Suzuki'); pick('model', 'Swift'); g.fill('[name=name]', ''); g.click('[data-x=ok]'); check('asks for name or engine', g.locator('.sheet').count() == 1)
    pick('engine', '1.2 CNG'); check('CNG', val('fuel') == 'cng'); pick('engine', '1.2 Petrol'); pick('trim', 'VXi'); check('name follows model and variant', val('name') == 'Swift VXi', val('name'))
    for k, v in dict(year='2021', odo='40000', plate='mh 47 ab 1234').items(): g.fill(f'[name={k}]', v)
    shot('02-vehicle'); g.click('[data-x=ok]'); g.wait_for_timeout(200)
    # fuel: two full fills must give a tank-to-tank figure
    A('tab', 'fuel'); shot('03-fuel-empty')
    for i, (d, km, q) in enumerate([(75, 40000, 30), (60, 40520, 27.1), (44, 41080, 30.4), (29, 41590, 26.2), (12, 42150, 29.8), (2, 42610, 24.9)]):
        A('fillNew'); g.fill('[name=date]', day(d)); g.fill('[name=km]', str(km)); g.fill('[name=price]', '103.5'); g.fill('[name=qty]', str(q))
        if i == 0: check('total computed', g.input_value('[name=amount]') == '3105.00', g.input_value('[name=amount]')); shot('04-fill')
        g.click('[data-x=ok]'); g.wait_for_timeout(80)
    t = g.inner_text('#main'); want = (42610 - 40000) / (27.1 + 30.4 + 26.2 + 29.8 + 24.9)
    check('average economy', f'{want:.1f}' in t, f'{want:.1f}'); shot('05-fuel')
    check('odometer follows fills', g.evaluate('odo(car())') == 42610, g.evaluate('odo(car())'))
    # care
    A('tab', 'care'); A('kits'); g.click('[data-k="0"]'); g.wait_for_timeout(150); A('kits'); g.click('[data-k="1"]'); g.wait_for_timeout(150)
    g.evaluate(f"db.care[0].km=33000;db.care[0].date='{day(250)}';db.care.find(c=>c.name.startsWith('PUC')).dueDate='{day(-9)}';db.care.find(c=>c.name.startsWith('Ins')).dueDate='{day(4)}';commit()")
    t = g.inner_text('#main'); check('overdue and upcoming', 'Overdue' in t and '4 days late' in t and 'in 390 km' in t and 'Engine oil' in t, ''); shot('06-care')
    g.click('.item:has-text("Insurance renewal") [data-a=done]'); g.fill('[name=cost]', '14200'); g.click('[data-x=ok]'); g.wait_for_timeout(150)
    check('done moves it a year on', g.evaluate("due(car(),db.care.find(c=>c.name.startsWith('Ins'))).days") > 360, '')
    rem = json.loads(json.loads(g.evaluate("(()=>{syncReminders();return Native.load('last_remind')})()"))[0]); check('reminders scheduled', len(rem) > 0, rem[0])
    A('careAdd'); shot('07-care-add'); g.click('.wrap .btn >> nth=4'); g.click('[data-x=ok]'); g.wait_for_timeout(100)
    A('careTab', 'log'); shot('08-history'); A('report'); g.wait_for_timeout(100); g.pdf(path=str(out / 'report.pdf'), format='A4')
    A('expense'); g.select_option('[name=cat]', 'Parking'); g.fill('[name=cost]', '120'); g.click('[data-x=ok]'); g.wait_for_timeout(150); t = g.inner_text('#main'); check('running cost adds fuel, papers and parking', all(x in t for x in ['Fuel', 'Insurance and tax', 'Parking', 'Per km, all costs']) and '31,749' in t, t[:140].replace('\n', ' ')); shot('41-costs')
    A('careTab', 'docs'); shot('42-papers-empty'); A('docNew'); g.select_option('[name=kind]', 'PUC certificate'); g.fill('[name=expiry]', day(-12)); g.click('[data-x=photo]'); g.wait_for_timeout(250); check('photo added', g.locator('.shots img').count() == 1); shot('43-paper'); g.click('[data-x=ok]'); g.wait_for_timeout(150)
    A('docNew'); g.select_option('[name=kind]', 'Insurance'); g.fill('[name=expiry]', day(3)); g.click('[data-x=ok]'); g.wait_for_timeout(150); t = g.inner_text('#main'); check('papers show expiry', '12 days left, 1 photo' in t and 'Expired' in t); shot('44-papers')
    rem = json.loads(json.loads(g.evaluate("Native.load('last_remind')"))[0]); check('paper reminders', any(x['title'].startswith('PUC certificate') and '7 days' in x['text'] for x in rem))
    A('garage'); g.click('.sheet [data-a=vehicle][data-v]'); g.wait_for_timeout(200); check('edit reopens the picks', (val('brand'), val('model'), val('engine'), val('trim')) == ('Maruti Suzuki', 'Swift', '1.2 Petrol', 'VXi')); shot('45-edit'); g.evaluate('App.back();App.back()')
    # live on the demo car
    A('tab', 'live'); shot('09-live-off'); A('demo'); g.wait_for_timeout(9000); shot('10-live')
    check('dial shows speed', g.inner_text('#spd') if False else g.text_content('#spd') != '–', g.text_content('#spd') + ' ' + g.text_content('#rpmT'))
    vals = g.eval_on_selector_all('.tile .n span', 'e=>e.map(x=>x.textContent)'); check('tiles filled', '–' not in vals[:2], vals)
    A('tile', '05'); g.wait_for_timeout(1300); shot('11-gauge'); g.evaluate('App.back()')
    A('editTiles'); shot('12-choose'); g.evaluate('App.back()'); A('hud'); g.wait_for_timeout(400); shot('13-hud'); g.evaluate('App.back()'); A('timer'); g.wait_for_timeout(500); shot('14-timer'); g.evaluate('App.back()')
    # scan, clear
    A('tab', 'diag'); A('scan'); g.wait_for_selector('.code'); shot('15-scan'); t = g.inner_text('#main'); check('codes shown', 'P0171' in t and 'P0420' in t, '')
    A('clear'); g.wait_for_timeout(100); shot('16-clear'); g.click('.ask [data-y]'); g.wait_for_timeout(2500); check('codes cleared', 'No trouble codes' in g.inner_text('#main'), '')
    A('info'); g.wait_for_timeout(1200); shot('17-info'); check('VIN shown', 'DEMO0GAADIPULSE00' in g.inner_text('.sheet'), ''); g.evaluate('App.back()')
    A('terminal'); g.fill('[name=c]', '04'); g.click('form .btn'); g.wait_for_timeout(500); check('terminal blocks clear', 'Only read' in g.inner_text('pre'), ''); g.evaluate('App.back()')
    # trip
    g.wait_for_timeout(int(float(sys.argv[2]) * 1000) if len(sys.argv) > 2 else 8000)
    A('tab', 'trips'); A('trip'); g.click('.ask [data-y]'); g.wait_for_timeout(900); shot('18-trips'); check('trip saved', g.locator('[data-a=tripOpen]').count() == 1, '')
    check('ended trip does not restart', g.locator('text=End trip').count() == 0, '')
    A('tripOpen'); g.wait_for_timeout(200); shot('19-trip'); g.evaluate('App.back()')
    # ai hand-off: codes go, identity does not
    g.evaluate("scan={at:Date.now(),codes:[{code:'P0171',kind:'stored',ecu:'7E8'}],monitors:{mil:true,list:[]}};car().vin='MA3SECRET';act.askAi()"); t = json.loads(g.evaluate("Native.load('last_shareText')"))[0]; check('ai question has codes and no identity', 'P0171' in t and 'Swift' in t and 'MA3SECRET' not in t and 'MH 47' not in t.upper(), t[:150])
    # drive mode
    last = lambda m: json.loads(g.evaluate(f"Native.load('last_{m}')") or '[]')
    A('tab', 'live'); A('drive'); g.wait_for_timeout(400); shot('30-drive-empty'); check('drive mode marks the demo', 'Demo, not your car' in g.inner_text('#dInfo'), '')
    A('driveEdit')
    for n, a in [('Home', 'Kandivali West, Mumbai'), ('Office', 'Andheri East, Mumbai')]: g.fill('[name=pn]', n); g.fill('[name=pa]', a); g.click('[data-x=place]')
    g.fill('[name=cn]', 'Asha'); g.fill('[name=cp]', 'abc'); g.click('[data-x=contact]'); check('bad phone number refused', g.evaluate('db.drive.contacts.length') == 0)
    g.fill('[name=cp]', '+91 98200 00000'); g.click('[data-x=contact]'); g.fill('[name=sosName]', 'Asha'); g.fill('[name=sosPhone]', '+919820000000'); g.click('[data-x=apps]'); g.click('[name="app:com.maps"]'); g.click('[name="app:com.music"]'); shot('31-drive-edit')
    g.evaluate('App.back()'); g.wait_for_timeout(200); check('edits kept', g.evaluate('db.drive.sosPhone') == '+919820000000' and g.locator('#drive .dbtn').count() == 9, g.locator('#drive .dbtn').count())
    A('goTo', '1'); check('navigate', last('navigate') == ['Andheri East, Mumbai']); A('callTo', '0'); check('call', last('dial') == ['+91 98200 00000']); A('media', 'next'); check('music key', last('media') == ['next']); A('openApp', 'com.maps'); check('app opens', last('launchApp') == ['com.maps'])
    g.evaluate("Native.launchApp('none');App.on('live',{t:Date.now(),v:{'0D':40}});launch('com.google.android.youtube')"); check('video blocked while moving', last('launchApp') == ['none'])
    g.evaluate("live={'0D':0};launch('com.google.android.youtube')"); check('video opens when stopped', last('launchApp') == ['com.google.android.youtube'])
    g.evaluate("Native.launchApp('none');live={};launch('com.google.android.youtube')"); check('asks when speed is unknown', last('launchApp') == ['none'] and 'Are you parked' in g.inner_text('.ask')); g.click('.ask [data-n]')
    A('assistant'); check('assistant opens', g.evaluate("Native.load('last_assistant')") == '[]')
    for _ in range(2): A('limit')
    g.evaluate("App.on('live',{t:Date.now(),v:{'0D':72,'0C':2300,'05':90,VBAT:14.1}})"); check('over limit shown', 'Over limit: 40' in g.inner_text('#dLimit'), g.inner_text('#dLimit')); shot('32-drive')
    g.set_viewport_size({'width': 860, 'height': 400}); g.wait_for_timeout(300); shot('33-drive-land'); check('drive fits sideways', g.evaluate("(e=>e.scrollHeight<=innerHeight&&e.scrollWidth<=innerWidth)(document.querySelector('#drive'))")); g.set_viewport_size({'width': 400, 'height': 860})
    check('song shown', 'Test Band' in g.inner_text('#dSong')); A('driveLock'); shot('35-locked'); g.evaluate('App.back()'); check('lock holds', g.locator('#drive').count() == 1 and g.locator('[data-a=driveClose]').count() == 0 and g.locator('#drive [data-a=sos]').count() == 1)
    g.click('#dUnlock'); check('a tap does not unlock', g.locator('#dUnlock').count() == 1); b2 = g.locator('#dUnlock').bounding_box(); g.mouse.move(b2['x'] + 40, b2['y'] + 20); g.mouse.down(); g.wait_for_timeout(1100); g.mouse.up(); check('holding unlocks', g.locator('#dUnlock').count() == 0)
    A('sos'); g.wait_for_timeout(200); shot('34-sos'); g.click('[data-x=sms]'); check('sos message has location', '19.204700,72.839700' in last('sms')[1], last('sms')); g.evaluate('App.back()'); g.evaluate('App.back()'); check('back leaves drive mode', g.locator('#drive').count() == 0); g.evaluate('db.set.speedMax=0;commit()')
    A('disconnect') if False else g.evaluate('Native.disconnect()'); g.wait_for_timeout(500); g.evaluate("App.on('live',{t:Date.now(),v:{GPS:41,HEAD:92}})"); shot('50-home'); check('home shows plate and what is due', 'MH 47 AB 1234' in g.inner_text('.plate') and 'Insurance' in g.inner_text('.home'), g.inner_text('.home .list').replace('\n', ' ')); act = g.evaluate("act.drive();document.querySelector('#dHead').textContent"); check('GPS speed without adapter', g.text_content('#dSpd') == '41', g.text_content('#dSpd')); check('direction', act == 'East', act); g.evaluate('App.back()'); A('demo'); g.wait_for_timeout(1500)
    # adapter, settings, light theme, big text, landscape
    A('adapter'); g.wait_for_timeout(200); shot('20-adapter'); g.click('[data-x=off]'); g.wait_for_timeout(300); g.evaluate('App.back()')
    A('settings'); shot('21-settings'); g.select_option('[name=theme]', 'light'); g.evaluate('App.back()'); A('tab', 'care'); shot('22-care-light'); A('tab', 'live'); shot('51-home-light'); A('demo'); g.wait_for_timeout(5000); shot('23-live-light')
    g.evaluate("db.set.text='huge';db.set.theme='dark';theme();draw()"); shot('24-huge'); 
    for tb in ['diag', 'trips', 'care', 'fuel', 'live']:
        A('tab', tb); w = g.evaluate('document.documentElement.scrollWidth>innerWidth||$("#main").scrollWidth>$("#main").clientWidth'); check('no sideways overflow, huge text: ' + tb, not w, '')
    g.evaluate("db.set.text='';theme();draw()"); g.set_viewport_size({'width': 860, 'height': 400}); g.wait_for_timeout(500); shot('25-landscape'); g.set_viewport_size({'width': 400, 'height': 860})
    # languages, festive dates, stale GPS, old settings
    A('settings'); g.select_option('[name=lang]', 'hi'); g.wait_for_timeout(200); g.evaluate('App.back()'); g.evaluate('Native.disconnect()'); g.wait_for_timeout(400); A('tab', 'live'); t = g.inner_text('#nav') + g.inner_text('#main'); check('Hindi', 'देखभाल' in t and 'ड्राइव मोड' in t); check('plate is not translated', 'MH 47' in g.inner_text('.plate')); shot('60-hindi'); act = g.evaluate("(()=>{act.drive();return document.querySelector('#dSong b').textContent})()"); check('song title is not translated', act == 'Home', act); shot('61-drive-hindi'); g.evaluate('App.back()')
    g.evaluate("db.set.lang='mr';theme();draw()"); g.wait_for_timeout(100); check('Marathi', 'तपासणी' in g.inner_text('#nav')); shot('62-marathi'); g.evaluate("db.set.lang='en';theme();draw()"); g.wait_for_timeout(100); check('back to English', 'Care' in g.inner_text('#nav'))
    check('festive dates', g.evaluate("[festive('2026-12-25'),festive('2027-01-01'),festive('2027-10-29'),festive('2027-06-01')]") == [True, True, True, False])
    g.evaluate("act.drive();App.on('live',{t:Date.now(),v:{GPS:60}})"); g.wait_for_timeout(8500); check('old GPS speed is dropped', g.text_content('#dSpd') == '–', g.text_content('#dSpd')); g.evaluate('App.back()')
    # CSV import and backup round trip, hostile content
    n0 = g.evaluate('db.fuel.length'); g.evaluate("importFor='csv'")
    g.evaluate("App.on('file',{text:'\"## Log\"\\n\"Data\",\"Odo (km)\",\"Fuel (litres)\",\"Full\",\"Price\"\\n\"2026-01-05 10:00\",\"38000\",\"25.5\",\"1\",\"2600\"\\n\"2026-01-20\",\"38500\",\"26\",\"0\",\"2650\"\\n'})")
    shot('26-import'); g.select_option('[name=date]', '0'); g.click('.sheet [data-x=ok]'); g.wait_for_timeout(200); check('csv import', g.evaluate('db.fuel.length') == n0 + 2, g.evaluate("db.fuel.slice(-1)[0].full") )
    g.evaluate("db.vehicles[0].name='<img src=x onerror=window.pwn=1>';commit();act.garage()"); g.wait_for_timeout(200); check('names are escaped', not g.evaluate('window.pwn||0'), '')
    g.evaluate('App.back();act.settings()'); A('backup'); last = json.loads(g.evaluate("Native.load('last_exportFile')")); g.evaluate("App.back();db.fuel=[];commit();importFor='backup'"); g.evaluate("t=>App.on('file',{text:t})", last[2]); g.click('.ask [data-y]'); g.wait_for_timeout(200); check('backup restores', g.evaluate('db.fuel.length') == n0 + 2, '')
    g.reload(); g.wait_for_timeout(500); check('data survives restart', g.evaluate('db.fuel.length') == n0 + 2, '')
    check('no script errors', not errs, errs[:5]); b.close()
sys.exit(bad > 0)
