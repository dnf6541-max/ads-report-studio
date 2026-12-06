"""Recompute every selected raw-contact/movement result independently of JS rules."""
import collections,json,pathlib,subprocess
here=pathlib.Path(__file__).resolve().parent
repo=here.parents[2]
program="""
import zlib from 'node:zlib';import encoded from './data-base64.mjs';
import {buildModel} from './analysis.mjs';import {structuredCollision} from './structured-collision.mjs';
const m=await buildModel(JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))));
console.log(JSON.stringify(m.ads.map(r=>({id:r.id,month:r.month,counterpart:r.counterpart,raw:Object.fromEntries(Object.entries(r.raw).filter(([k])=>/^(SV|CP) (Contact Area - |Pre-Crash Movement)/.test(k))),js:structuredCollision(r)}))));
"""
reports=json.loads(subprocess.check_output(['node','--input-type=module','-e',program],cwd=repo,text=True))
faces={'Front Left':'F','Front':'F','Front Right':'F','Left':'S','Right':'S','Rear Left':'R','Rear':'R','Rear Right':'R','Top':'V','Bottom':'V'}
known={'Stopped','Parked','Proceeding Straight','Making Left Turn','Making Right Turn','Making U-Turn','Changing Lanes','Merging','Passing','Backing','Entering Traffic','Crossing into Opposing Lane','Traveling Wrong Way','Parking Maneuver','Lane / Road Departure'}
car={'Passenger Car','SUV','Pickup Truck','Heavy Truck','Van','Bus','First Responder Vehicle'}
def classify(r):
 lists=[[k.split(' - ',1)[1] for k,v in r['raw'].items() if k.startswith(w+' Contact Area - ') and v.strip().upper()=='Y'] for w in ['SV','CP']]
 actual=[{faces[x] for x in xs if x in faces} for xs in lists]
 clash=any(any(x not in faces and x!='Unknown' for x in xs) or ('Unknown' in xs and bool(ff)) for xs,ff in zip(lists,actual))
 if clash:key='field_conflict'
 elif any(not ff for ff in actual):key='insufficient'
 elif any('V' in ff for ff in actual):key='vertical'
 elif any(len(ff)!=1 for ff in actual):key='multiple'
 else:key='_'.join(next(iter(ff)) for ff in actual)
 single='_' in key and key not in ['field_conflict']
 complete=single and all(r['raw'].get(w+' Pre-Crash Movement','').strip() in known for w in ['SV','CP'])
 return key,single,complete
out=[];mismatches=[]
for r in reports:
 if r['counterpart'] not in car:continue
 k,s,c=classify(r);out.append({'id':r['id'],'month':r['month'],'key':k,'single':s,'complete':c})
 if (k,s,c)!=(r['js']['key'],r['js']['single'],r['js']['complete']):mismatches.append(r['id'])
def counts(rs):return {'total':len(rs),'single':sum(r['single'] for r in rs),'complete':sum(r['complete'] for r in rs),'classes':dict(collections.Counter(r['key'] for r in rs))}
summary=json.loads((here/'summary.json').read_text());year=[r for r in out if '2026-01'<=r['month']<='2026-08']
assert len(out)==summary['allCars']['total']
assert counts(out)['single']==summary['allCars']['singleContactPair']
assert counts(out)['complete']==summary['allCars']['contactAndBothMovements']
assert counts(year)['single']==summary['selectedCars']['singleContactPair']
assert counts(year)['complete']==summary['selectedCars']['contactAndBothMovements']
old=json.loads((here.parent/'2026-12-03-collision-census/review-results.json').read_text())['records']
oldmap={r['id']:r for r in old};held=[r for r in out if r['id'] in oldmap and oldmap[r['id']]['status']!='confirmed']
assert len(held)==227 and counts(held)['single']==212 and counts(held)['complete']==201
assert not mismatches,mismatches
result={'date':'2026-12-07','method':'Independent Python sets and explicit movement whitelist; no Narrative input','allCars':counts(out),'janAug2026':counts(year),'previousHeld':counts(held),'perReportMatches':len(out),'mismatches':mismatches}
(here/'independent-verification.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'checked':len(out),'matched':len(out)-len(mismatches),'additional':counts(held)['single'],'alsoBothMovements':counts(held)['complete']}))
