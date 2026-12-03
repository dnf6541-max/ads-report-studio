import json,re,sys,gzip
from pathlib import Path
source=Path(__file__).with_name('source-records.json')
rows=json.loads(source.read_bytes() if source.exists() else gzip.decompress(source.with_suffix('.json.gz').read_bytes()))
a=int(sys.argv[1]); b=int(sys.argv[2])
for r in rows[a-1:b]:
 n=r['narrative']
 # Only collapse standard reporting preambles/closing notices; all substantive narrative remains.
 n=re.sub(r'On [^\n]+?was (?:in a collision|involved in a collision) involving[^\n]+\n', '[date/location/reporting preamble]\n',n)
 n=re.sub(r'Waymo is reporting this crash under Request No\. [12] of Standing General Order 2021-01[^\n]*', '[SGO reporting notice]',n)
 n=n.replace('Waymo may supplement or correct its reporting with additional information as it may become available.','[standard update notice]')
 n=n.replace('At the time of the impact, the Waymo AV\'s Level 4 ADS was engaged in autonomous mode.', '[ADS at impact]')
 n=n.replace('Waymo Autonomous Vehicle ("Waymo AV")','Waymo AV').replace('Waymo AV','SV').replace('[XXX]','□')
 n=re.sub(r'\s+',' ',n).strip()
 for old,new in [('made contact with','CONTACT'),('the stationary SV','stopped SV'),('the parked SV','parked SV'),('in the SV\'s lane of travel','in SV lane'),('entered the SV\'s lane of travel','entered SV lane'),('Both vehicles sustained damage.','[both damaged]'),('The SV sustained damage.','[SV damaged]'),('[SGO reporting notice]',''),('[date/location/reporting preamble]','')]:n=n.replace(old,new)
 s=r['oldScenario'] or {}
 print(f"\n{r['index']} | {r['id']} | {r['company']} | {r['control']} | {r['svMovement']} / {r['cpMovement']} | SV={','.join(r['svContact'])}; CP={','.join(r['cpContact'])} | prior={s.get('status')}/{s.get('code')}\n{n}" )
