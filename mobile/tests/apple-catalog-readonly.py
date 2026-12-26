"""Read-only App Store public product metadata check; never print API responses, IDs of private records, keys or finances."""
import os, json, time, base64, tempfile, subprocess, urllib.request, urllib.parse, datetime
from pathlib import Path
from decimal import Decimal
def b64(b): return base64.urlsafe_b64encode(b).decode().rstrip('=')
def js(x): return b64(json.dumps(x,separators=(',',':')).encode())
def sign(key,data):
    der=subprocess.run(['openssl','dgst','-sha256','-sign',str(key)],input=data,stdout=subprocess.PIPE,stderr=subprocess.DEVNULL,check=True).stdout
    def tlv(pos):
        tag=der[pos]; size=der[pos+1]; pos+=2
        if size&128:
            n=size&127; size=int.from_bytes(der[pos:pos+n],'big'); pos+=n
        return tag,der[pos:pos+size],pos+size,pos
    tag,_,_,start=tlv(0)
    assert tag==48
    t,r,nxt,_=tlv(start); t2,s,_,_=tlv(nxt)
    assert t==2 and t2==2
    return int.from_bytes(r,'big').to_bytes(32,'big')+int.from_bytes(s,'big').to_bytes(32,'big')
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
def read_all(token,endpoint,query=None):
    rows=[]; included=[]; host='https://api.appstoreconnect.apple.com'
    opener=urllib.request.build_opener(NoRedirect())
    url=host+endpoint
    if query: url+='?'+urllib.parse.urlencode(query)
    while url:
        parts=urllib.parse.urlsplit(url)
        assert parts.scheme=='https' and parts.netloc=='api.appstoreconnect.apple.com'
        req=urllib.request.Request(url,headers={'Authorization':'Bearer '+token,'Accept':'application/json'},method='GET')
        with opener.open(req,timeout=25) as res: data=json.load(res)
        rows.extend(data.get('data',[])); included.extend(data.get('included',[]))
        url=data.get('links',{}).get('next')
    return rows,included
def check():
    with tempfile.TemporaryDirectory() as directory:
        key=Path(directory)/'key.p8';key.write_text(os.environ['ASC_KEY'].replace('\\n','\n'));key.chmod(0o600)
        now=int(time.time());payload=js({'alg':'ES256','kid':os.environ['ASC_KEY_ID'],'typ':'JWT'})+'.'+js({'iss':os.environ['ASC_ISSUER_ID'],'iat':now-5,'exp':now+900,'aud':'appstoreconnect-v1'})
        token=payload+'.'+b64(sign(key,payload.encode()))
        apps,_=read_all(token,'/v1/apps',{'filter[bundleId]':'com.ravnsouth.repbook','limit':'20'})
        assert len(apps)==1
        groups,_=read_all(token,'/v1/apps/'+apps[0]['id']+'/subscriptionGroups',{'limit':'200'})
        subs=[]
        for group in groups:
            rows,_=read_all(token,'/v1/subscriptionGroups/'+group['id']+'/subscriptions',{'limit':'200'})
            subs.extend(rows)
        expected={'com.ravnsouth.'+p+'.monthly' for p in ('jack','jill','both','programmes','premium')}
        found=[s for s in subs if s['attributes'].get('productId') in expected]
        complete=len(found)==len(expected) and {s['attributes']['productId'] for s in found}==expected
        period=complete and all(s['attributes'].get('subscriptionPeriod')=='ONE_MONTH' for s in found)
        print('All five exact monthly subscription identifiers found:',complete)
        print('All five subscription periods are monthly:',period)
        print('All five subscription products approved:',complete and all(s['attributes'].get('state')=='APPROVED' for s in found))
        premium=next((x for x in found if x['attributes']['productId']=='com.ravnsouth.premium.monthly'),None)
        if premium:
            items,inc=read_all(token,'/v1/subscriptions/'+premium['id']+'/prices',{'filter[territory]':'GBR','include':'subscriptionPricePoint,territory','limit':'200'})
            points={x['id']:x.get('attributes',{}).get('customerPrice') for x in inc if x.get('type')=='subscriptionPricePoints'}
            today=datetime.date.today().isoformat()
            active=[x for x in items if (not x['attributes'].get('startDate') or x['attributes']['startDate']<=today) and (not x['attributes'].get('endDate') or x['attributes']['endDate']>today)]
            current={points.get(x.get('relationships',{}).get('subscriptionPricePoint',{}).get('data',{}).get('id')) for x in active}
            print('Current UK Premium price verified as £19.99:',len(current)==1 and None not in current and Decimal(str(next(iter(current))))==Decimal('19.99'))
        else: print('Current UK Premium price verified as £19.99:',False)
try: check()
except Exception as error:
    # HTTP response/body and customer or account data deliberately not printed.
    print('::warning::Read-only Apple catalogue verification incomplete ('+type(error).__name__+'). Review remains blocked.')
