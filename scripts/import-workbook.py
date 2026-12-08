"""Build reproducible agency-specific, read-only snapshots from the supplied XLSX."""
import json,re,sys,io
from PIL import Image as PILImage
def png(path):
 b=io.BytesIO();PILImage.open(path).save(b,format="PNG");b.seek(0);return b
from copy import copy
from pathlib import Path
from openpyxl import load_workbook,Workbook
from openpyxl.styles import PatternFill,Font,Alignment
from openpyxl.drawing.image import Image
from openpyxl.utils import get_column_letter as col
src=load_workbook(sys.argv[1],data_only=True)
def rows(sheet,prefix):
 for row in list(src[sheet].rows)[3:]:
  if str(row[0].value).startswith(prefix):yield [c.hyperlink.target if c.hyperlink else c.value for c in row]
def place(s):return re.sub(r'[^a-z0-9 ]',' ',s.lower())
def audit(a,d):
 reasons=[]
 if a['tx']!=d['tx']:reasons.append('Transaction mismatch')
 if a['price']>d['budget']:reasons.append('Over stated numeric budget')
 # Canonical target fragments for the ten imported records; no general Doha fallback.
 targets=[['al sadd'],['porto arabia','viva bahriya'],['al mansoura','old airport','najma'],['abu hamour','al waab','ain khaled'],['porto arabia','marina'],['al mansoura'],['west bay','madinat khalifa'],['north scala','lusail waterfront'],['al sadd','al muntazah'],['barwa','al thumama','souq al haraj']][int(d['id'][-3:])-1];
 if not any(x in place(a['area']) for x in targets):reasons.append('Outside named districts')
 studio=d['id']=='DMD-ACT-002' and a['type']=='Studio'
 if a['type']!=d['type'] and not studio:reasons.append('Property type mismatch')
 if not studio and a['beds']<d['beds']:reasons.append('Too few bedrooms')
 if d['id'] in ('DMD-ACT-003','DMD-ACT-004','DMD-ACT-006','DMD-ACT-009') and a['beds']!=d['beds']:reasons.append('Exact layout required')
 if d['id'] in ('DMD-ACT-002','DMD-ACT-005') and a['beds']>(1 if d['id'].endswith('002') else 2):reasons.append('Outside requested layout')
 if a['sqm']<d['sqm']:reasons.append('Below minimum floor area')
 wanted={'Semi/Furnished':['Semi-Furnished','Fully Furnished'],'Furnished':['Fully Furnished'],'Fully Furnished':['Fully Furnished'],'Semi-Furnished':['Semi-Furnished'],'Unfurnished':['Unfurnished'],'Fitted':['Fitted'],'Core & Shell':['Core & Shell']}.get(d['furn']);
 if wanted and a['furn'] not in wanted:reasons.append('Furnishing or fit-out mismatch')
 return reasons
D=[dict(id=r[0],profile=r[1],tx=r[2],type=r[3],area=r[4],budget=r[5],beds=r[6],sqm=r[7],furn=r[8],criteria=r[9],url=r[11],platform=r[12],date=str(r[13])) for r in rows('Active Demand','DMD-')];
for k in ['ibhar','retaj']:
 ret=k=='retaj';name='Retaj Real Estate' if ret else 'Ibhar Enterprises';title=k.title()+' Listings';A=[];out=Path('public/static/workbook')/k
 for r in rows(title,'RET-' if ret else 'IBH-'):
  proj=r.pop(2) if ret else '';im={'https://retaj-realestate.com/property/retaj-sunrise-1/':'/static/evidence/retaj/28.jpg','https://retaj-realestate.com/property/golden-1/':'/static/evidence/retaj/27.jpg'}.get(r[12]);A.append(dict(id=r[0],project=proj,title=r[2],type=r[3],tx=r[4],price=r[5],beds=r[6],baths=r[7],sqm=r[8],area=r[9],furn=r[10],url=r[12],evidence=r[13],date=str(r[14]),image=im))
 P={(r[2],r[1]):(r[0],round(sum(r[9:13])*100),r[18]) for r in rows('Qualified Matches','MCH-') if r[3]==name};M=[]
 for a in A:
  for d in D:
   why=audit(a,d);prop=P.get((a['id'],d['id']));
   if why and not prop:continue
   M.append(dict(asset=a['id'],demand=d['id'],submitted=prop[0] if prop else None,submittedScore=prop[1] if prop else None,status='Excluded' if why else 'Needs confirmation',notes='; '.join(why) if why else 'No direct request link. Verify availability and: '+d['criteria']))
 hist=list(rows('Historical & Disqualified','DISQ-'));reviews=[r for r in rows('Needs Review','REV-') if r[3] in (name,'N/A (Inquirer)')];
 (out/'snapshot.json').write_text(json.dumps(dict(assets=A,demands=D,matches=M,reviews=reviews,history=hist),ensure_ascii=False));
 def sheet(w,sname,source,headers,records,images=None):
  s=w.create_sheet(sname);original=src[source];s.merge_cells(start_row=1,end_row=1,start_column=1,end_column=len(headers));c=s.cell(1,1,name+' · '+sname+' | Workbook snapshot · 08 Dec 2026');c.font=copy(original['A1'].font);c.fill=copy(original['A1'].fill);s.row_dimensions[1].height=45;brand=Image(png('public/static/matchpro-logo.webp'));brand.width=60;brand.height=60;s.add_image(brand,col(len(headers))+'1');agency=Image(png('public/static/'+k+'-logo.png'));agency.width=50;agency.height=50;s.add_image(agency,col(len(headers)-1)+'1');s.append(['User-supplied snapshot. Page links are not proof of availability or an active enquiry.']);s.append(headers)
  for c in s[3]:c.font=copy(original['A3'].font);c.fill=copy(original['A3'].fill);c.alignment=Alignment(wrap_text=True)
  for i,row in enumerate(records,4):
   s.append(row);s.row_dimensions[i].height=52
   for c in s[i]:
    c.font=Font(name='Segoe UI',size=10,color='172B42');c.alignment=Alignment(wrap_text=True,vertical='center');
    if i%2==0:c.fill=PatternFill('solid',fgColor='F2F6FA')
    if isinstance(c.value,str) and c.value.startswith('https://'):c.hyperlink=c.value;c.font=Font(name='Segoe UI',size=10,color='1765AB',underline='single')
   if images and images[i-4]:
    im=Image('public'+images[i-4]);im.width,im.height=160,106;s.add_image(im,col(len(headers))+str(i));s.row_dimensions[i].height=90
  for n,h in enumerate(headers,1):s.column_dimensions[col(n)].width=55 if h in ['Requirement','Checks','Listing','Link','Demand channel','Request channel','Listing page'] else 25
  s.auto_filter.ref=f'A3:{col(len(headers))}{s.max_row}';s.freeze_panes='B4';s.sheet_view.showGridLines=False
 def make(kind):
  w=Workbook();w.remove(w.active);assets={a['id']:a for a in A};demands={d['id']:d for d in D}
  if kind!='demand':
   sheet(w,'Match audit','Qualified Matches',['Listing ref','Demand ref','Listing','Requester','Type','Price QAR','Max budget QAR','Submitted ID','Submitted score','Audit decision','Checks','Listing page','Demand channel','Evidence'],[[m['asset'],m['demand'],assets[m['asset']]['title'],demands[m['demand']]['profile'],assets[m['asset']]['tx'],assets[m['asset']]['price'],demands[m['demand']]['budget'],m['submitted'],m['submittedScore'],m['status'],m['notes'],assets[m['asset']]['url'],demands[m['demand']]['url'],'Project screenshot' if assets[m['asset']]['image'] else 'No unit capture'] for m in M],[assets[m['asset']]['image'] for m in M]);
   sheet(w,title,title,['Ref','Listing','Project','Type','Property type','QAR','Beds','Baths','sqm','District','Furnishing','Link','Source scope','Evidence'],[[a['id'],a['title'],a['project'],a['tx'],a['type'],a['price'],a['beds'],a['baths'],a['sqm'],a['area'],a['furn'],a['url'],'Project' if a['image'] else 'Agency / category','' if a['image'] else 'Screenshot unavailable'] for a in A],[a['image'] for a in A]);
  sheet(w,'Demand register','Active Demand',['Ref','Profile','Type','Property type','Area','Max budget QAR','Min beds','Min sqm','Furnishing','Requirement','Platform','Request channel','Checked (workbook)','Verification'],[[d['id'],d['profile'],d['tx'],d['type'],d['area'],d['budget'],d['beds'],d['sqm'],d['furn'],d['criteria'],d['platform'],d['url'],d['date'],'Direct request missing'] for d in D]);
  if kind=='matches':sheet(w,'Review queue','Needs Review',list(next(src['Needs Review'].iter_rows(min_row=3,max_row=3,values_only=True))),reviews)
  if kind=='demand':sheet(w,'Excluded history','Historical & Disqualified',list(next(src['Historical & Disqualified'].iter_rows(min_row=3,max_row=3,values_only=True))),hist)
  w.save(out/f'{k}-{kind}.xlsx')
 for kind in ['matches','demand']:make(kind)
 print(k,len(A),len(D),len(P),len(M),sum(m['status']=='Needs confirmation' for m in M))
