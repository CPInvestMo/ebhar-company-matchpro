"""One bounded discovery pass. Run every 30 min on a scheduler; no private groups/login scraping."""
import os,re,json,sys,concurrent.futures as cf
from pathlib import Path
from urllib.parse import urljoin,urlparse,unquote
import requests
from bs4 import BeautifulSoup as Soup
from xml.etree import ElementTree as ET
# Local credentials never leave the designated localhost preview.
preview='--preview' in sys.argv
if preview:
 for ln in Path('.dev.vars').read_text().splitlines():
  k,_,v=ln.partition('=');os.environ.setdefault(k,v)
def sources(k):
 real='retaj-real-estate' if k=='retaj' else 'ibhar-enterprises';pf=real+('-103' if k=='retaj' else '-96');ql=real+('-385' if k=='retaj' else '-298');s=[('Property Finder','https://www.propertyfinder.qa/en/broker/'+pf,r'/en/plp/'),('Saakin','https://www.saakin.qa/real-estate-agencies/'+real,r'/property/[^/]+-\d+'),('Qatar Living','https://www.qatarliving.com/en/properties/agencies/'+ql,r'/properties/(?:rent|sale)/[^/]+/'),('Reddit','https://www.reddit.com/r/qatar/new/.rss','rss'),('MzadQatar','https://mzadqatar.com/عقارات-سكنية-للبيع/مطلوب','wanted'),('Facebook',None,''),('WhatsApp',None,'')];return ([('Retaj catalog','https://retaj-realestate.com/property-sitemap.xml','xml')] if k=='retaj' else [])+s

def scan(entry):
 label,url,pat=entry
 if label in ('Facebook','MzadQatar') and os.getenv(label.upper()+'_PUBLIC_FEED_URL'):
  url=os.environ[label.upper()+'_PUBLIC_FEED_URL'];pat='feed'
  if not url.startswith('https://'):raise ValueError('Approved feeds require HTTPS')
 items={};p=dict(source=label,status='requires access',note='Approved feed or direct source integration required. Not monitored.',items=[])
 if not url:return p
 try:
  with requests.get(url,timeout=(5,10),stream=True,headers={'User-Agent':'MatchPro public-source monitor/1.0'}) as r:
   r.raise_for_status();buf=bytearray();
   for chunk in r.iter_content(65536):
    buf.extend(chunk)
    if len(buf)>3500000:raise ValueError('response exceeds read limit')
  if pat=='xml':
   pairs=[(x.text or '',None) for x in ET.fromstring(buf).findall('{*}url/{*}loc') if re.search(r'/property/[^/]+/?$',x.text or '')]
  elif pat=='feed':
   payload=json.loads(buf);pairs=[(x['url'],x['title']) for x in payload['items'] if x.get('publishable') is True]
  elif pat=='wanted':
   s=Soup(bytes(buf),'html.parser');pairs=[(a['href'],a.get_text(' ',strip=True)) for a in s.select('a[href*="/products/"]') if 'مطلوب' in unquote(a['href']) or a.get_text(' ',strip=True).startswith('مطلوب')]
  elif pat=='rss':pairs=[(e.find('{*}link').get('href'),e.findtext('{*}title')) for e in ET.fromstring(buf).findall('{*}entry')]
  else:
   s=Soup(bytes(buf),'html.parser');pairs=[(a.get('href'),a.get_text(' ',strip=True) or a.get('title')) for a in s.select('a[href]') if re.search(pat,a.get('href',''))]
  for link,title in pairs:
   href=urljoin(url,link).split('#')[0].split('?')[0];h=urlparse(href)
   if h.scheme!='https' or (pat!='feed' and h.hostname!=urlparse(url).hostname) or href in items:continue
   if pat=='feed' and h.hostname not in {'MzadQatar':('mzadqatar.com','www.mzadqatar.com'),'Facebook':('www.facebook.com',),'WhatsApp':()}.get(label,()):continue
   title=title or unquote(h.path.strip('/').split('/')[-1]).replace('-',' ')
   if pat=='rss' and not re.search(r'apartment|rent|villa|studio|buy|flat|bhk',title,re.I):continue
   items[href]=dict(url=href,title=title[:220],kind='demand candidate' if pat in ('rss','feed','wanted') else 'listing')
  if not items and pat not in ('rss','feed'):raise ValueError('no recognizable listing links; source coverage unconfirmed')
  p.update(status='checked',note='Public links observed, not verified availability or buyer intent.',items=list(items.values())[:100]);
 except Exception as e:p.update(status='unavailable',note=('HTTP '+str(e.response.status_code) if isinstance(e,requests.HTTPError) else 'Feed unavailable or unsupported response'));
 return p

def main():
 for k in ['ibhar','retaj']:
  base='http://localhost:3000' if preview else os.environ.get(k.upper()+'_BASE_URL');key=os.environ.get(k.upper()+'_MONITOR_KEY');
  if not base or not key:raise SystemExit('Configure base URL and separate company monitor key first.')
  if not preview and not base.startswith('https://'):raise SystemExit('HTTPS required')
  with cf.ThreadPoolExecutor(max_workers=3) as pool:
   for p in pool.map(scan,sources(k)):
    r=requests.post(base.rstrip('/')+'/api/'+k+'/monitor',json=p,headers={'Authorization':'Bearer '+key},timeout=25,allow_redirects=False);r.raise_for_status();print(k,p['source'],p['status'],len(p['items']),flush=True)
  r=requests.post(base.rstrip('/')+'/api/'+k+'/match-alerts',headers={'Authorization':'Bearer '+key},timeout=25,allow_redirects=False);r.raise_for_status();print(k,'new match alerts',r.json()['created'],flush=True)
if __name__=='__main__':main()
