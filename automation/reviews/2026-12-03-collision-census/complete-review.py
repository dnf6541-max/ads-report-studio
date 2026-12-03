"""Build immutable review artifacts from the recorded case decisions; no API calls."""
import csv, json, gzip, hashlib, collections, io, zipfile
from pathlib import Path
p=Path(__file__).parent
read=lambda n:json.loads((p/n).read_bytes() if (p/n).exists() else gzip.decompress((p/(n+'.gz')).read_bytes()))
write=lambda n,x:(p/n).write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
src=read('source-records.json'); decisions=list(csv.DictReader((p/'decisions.tsv').open(),delimiter='\t'))
# Sample re-read found that case 45 does not establish which of two contacts occurred first.
r=decisions[44]
if r['sequence']!='multiple_order_unknown':
 before=r.copy();r['sequence']='multiple_order_unknown';r['noteKo']+=' 옆차와 SV 접촉의 선후 순서는 원문에서 확정할 수 없음.'
 log=read('revisions.json');log.append({'index':45,'before':before,'after':r.copy(),'reasonKo':'무작위 표본 원문 재확인: as well as는 두 접촉을 열거할 뿐 순서를 특정하지 않음.'});write('revisions.json',log)
 with (p/'decisions.tsv').open('w') as f:
  w=csv.DictWriter(f,fieldnames=decisions[0].keys(),delimiter='\t',lineterminator='\n');w.writeheader();w.writerows(decisions)
forms={
 'RE':'직접 후미추돌','FR':'전방–후방 접촉 · 직접 후미추돌 외','FS':'전방–측면 접촉','RS':'후방–측면 접촉','FF':'전방끼리 접촉','SS':'측면끼리 접촉','DO':'열린 문 접촉','RR':'후방끼리 접촉','SW':'측면 스침·접촉 명시','MI':'미러·돌출 부속품 접촉','ND':'보고 SV 직접 접촉 없음','UN':'형태 미정'}
definitions={
 'RE':'후행 차량이 앞으로 진행해 선행 또는 앞 정지·주차 차량 후면에 직접 접촉. SV가 추돌한 경우와 추돌당한 경우 모두 포함. 피추돌로 밀려온 상대차, 후진, 통과·차로변경 중 모서리 접촉은 제외.',
 'FR':'한 차량 전면·앞모서리와 다른 차량 후면·뒤모서리의 접촉 중 RE에 해당하지 않는 경우. 후진, 옆으로 통과·회전·차로변경, 선행 충돌로 밀림 등 발생상황을 반드시 함께 읽어야 함.',
 'FS':'한 차량 전면·앞모서리와 다른 차량 측면. 교차로 직각충돌뿐 아니라 회전·출차·합류도 포함하며 90도 충돌을 뜻하지 않음.',
 'RS':'한 차량 후면·뒤모서리와 다른 차량 측면. 후진·회전·측방 통과·피추돌 후 밀림 등을 별도 기록.',
 'FF':'양 차량 전면 또는 앞모서리 접촉. 정확 각도·대향 관계가 없는 경우 정면충돌로 바꾸지 않음.',
 'SS':'양 차량 측면끼리 접촉. 지속적인 긁힘·스침이 원문에 명시되지 않으면 SW로 추정하지 않음.',
 'DO':'열렸거나 열리는 문이 실제 접촉한 경우. 하차 중이어도 차체만 접촉했거나 닫힌 문에 부딪힌 경우는 제외.',
 'RR':'양 차량 후면 또는 뒤모서리 접촉. 주차장 후진뿐 아니라 통과 중 뒤모서리 접촉도 포함.',
 'SW':'원문에 swiped/scraped 등 스침이 명시된 접촉. 단순 passing 또는 측면 손상만으로 이 분류를 부여하지 않음.',
 'MI':'미러·센서 또는 열린 리프트게이트 등 돌출 부속품이 접촉 대상으로 명시된 경우. 일반 트레일러 차체는 부속품으로 보지 않음.',
 'ND':'경위가 보고 SV에 직접 접촉하지 않았다고 명시. 차량별 보고 분모에 남기되 실제 SV 접촉 건수에서는 분리.',
 'UN':'보고 상대·실제 접촉·부위를 특정할 수 없는 보류 후보.'}
sequences={'single':'추가 접촉 순서가 명시되지 않은 단일 SV 접촉','push':'다른 충돌로 밀려온 상대차가 SV 접촉','sv_multiple':'SV가 여러 차례·여러 대상과 접촉','prior_other':'SV 접촉 전에 상대차의 다른 충돌','after_other':'SV 접촉 후 상대차의 다른 충돌','sv_repeated':'같은 상대와 SV의 반복 접촉','other_only':'다른 차량 충돌만 서술','push_sv_multiple':'밀려온 상대와 접촉 및 SV 추가 접촉','prior_environment':'노면·환경 접촉 후 차량 접촉','unclear':'순서·당사자 미확정','after_person':'차량 접촉 뒤 사람 피해·접촉','person_and_vehicle':'사람과 차량 접촉 함께 서술','prior_person':'선행 사람 접촉 후 차량 접촉','prior_and_after_other':'SV 접촉 전후로 다른 차량 충돌','multiple_order_unknown':'복수 차량 접촉이나 순서는 미확정'}
statusLabels={'confirmed':'보고 근거상 형태 확정','conflict':'자료 상충 · 확정 보류','insufficient':'정보 부족 · 확정 보류'}
rawSupplement={20,114,141,143,151,243,274,299,301,369,437,440}
movementIssues={61,208,257,425}
records=[]
for s,d in zip(src,decisions):
 assert s['index']==int(d['index'])
 rec={**d,'index':s['index'],'id':s['id'],'version':s['version'],'narrativeVersion':s['narrativeVersion'],'month':s['month'],'company':s['company'],'oldForm':s['oldForm'],'control':s['control'],'rawFingerprint':s['rawFingerprint'],'narrativeFingerprint':s['narrativeFingerprint']}
 rec['candidateForm']=rec.pop('form');rec['finalForm']=rec['candidateForm'] if rec['status']=='confirmed' else None
 rec['evidenceBasis']='raw_contact_supplement' if s['index'] in rawSupplement else 'narrative_and_raw_comparison'
 rec['movementReview']='conflict_retained' if s['index'] in movementIssues else 'see_case_note'
 rec['reviewMethod']='ChatGPT session full substantive Narrative + both movement/contact field review; no paid API; not independent human verification'
 records.append(rec)
counts=collections.Counter(r['status'] for r in records)
summary={**read('manifest.json'),'reviewed':len(records),'unreadWithinTarget':0,'outOfScopePreviouslyClassified':814-501,'statusCounts':dict(counts),'transitions':{old:dict(collections.Counter(r['status'] for r in records if r['oldForm']==old)) for old in ['other_insufficient','unreviewed']},'confirmedForms':dict(collections.Counter(r['finalForm'] for r in records if r['status']=='confirmed')),'sequenceCounts':dict(collections.Counter(r['sequence'] for r in records)),'controlCounts':dict(collections.Counter(r['control'] for r in records)),'unit':'검토된 사고·차량 기준 대표 Report ID. 동일 실제 사고의 다른 차량 보고가 포함될 수 있음.','publishedAppCountsChanged':False,'scopeNote':'2026년 1~8월 / 보고된 검토 대상 / 자동차 상대 814건 중 기존 기타 455건과 미검토 46건. 이 범위 밖의 기존 분류 313건은 이번 재검토 대상이 아님.'}
write('summary.json',summary)
write('review-results.json',{'schemaVersion':1,'reviewDate':'2026-12-03','statusLabels':statusLabels,'forms':forms,'definitions':definitions,'sequences':sequences,'records':records})
# Literal evidence from the original, uncondensed Narrative for a seeded stratified sample.
sampleNotes={122:'CP 트레일러 후면과 주차 SV 전면, 후진 순서가 모두 양립.',38:'타 SUV 충돌 후 궤적이 바뀐 CP 좌전부와 SV 좌후부. 직접 후미추돌 제외가 적절.',170:'CP 좌측면과 SV 좌전부. 중앙선 침범과 접촉면을 분리해 해석.',291:'선행 충돌로 밀린 CP 좌측과 SV 좌전부가 일치.',251:'SV 재정지 후 앞 SUV 후진. Front Right/Rear Right와 양립.',78:'다른 Waymo 열린 뒷문과 보고 SV 우측 접촉. 다른 차량 보고와 실제 사고 건수를 구분.',326:'CP 우전부 경위와 Front Left 원값 상충 확인. 보류 유지.',206:'조수석 앞부분 경위와 Front Left 원값 상충, CP 면은 미기재. 보류 유지.',83:'CP 우전부 경위와 Front Left 원값 상충. 보류 유지.',499:'수동전환과 CP 우전부/Front Left 상충은 별개이며 형태 보류 유지.',45:'문 접촉 자체는 명시되나 어느 문인지 불명. 두 접촉 선후를 확정할 수 없어 순서 태그 수정, 보류 유지.',310:'경위의 전면·후면은 명확하지만 양측 raw Unknown. 교차대조 부족으로 보류 유지.',267:'수동전환 후 SV 전면과 SUV 우측 접촉 일치. 형태 확정이 ADS 유지로 바뀌지 않음.',475:'수동상태에서 SV 뒤로 밀림, SV 후면과 수직 주차 SUV 좌측 접촉 일치.'}
selection=read('sample-selection.json')
checks=[]
for i in selection['indexes']:
 s=src[i-1];r=records[i-1]
 checks.append({'index':i,'id':s['id'],'status':r['status'],'finalForm':r['finalForm'],'candidateForm':r['candidateForm'],'svMovement':s['svMovement'],'cpMovement':s['cpMovement'],'svContact':s['svContact'],'cpContact':s['cpContact'],'narrative':s['narrative'],'result':'sequence_corrected_status_retained' if i==45 else 'decision_retained','noteKo':sampleNotes[i]})
write('sample-checks.json',{**selection,'reviewMethod':'동일 ChatGPT 세션에서 무작위 층화표본 원문을 별도로 다시 읽은 확인. 사람 검수 또는 독립 검증자 검증이 아님.','statusChanges':0,'sequenceCorrections':1,'checks':checks})
# UTF-8 BOM CSV with exact source fields and full Narrative.
fields=['index','Report ID','Report Version','Narrative Version','발생월','보고회사','이전분류','형태검토결과','확정형태','보류후보형태','발생상황코드','충돌순서','검토의견','기존운행상태','SV Pre-Crash Movement','CP Pre-Crash Movement','SV Contact Area','CP Contact Area','Narrative','rawFingerprint','narrativeFingerprint']
out=io.StringIO(newline='');w=csv.DictWriter(out,fieldnames=fields);w.writeheader()
for s,r in zip(src,records):
 w.writerow(dict(zip(fields,[r['index'],r['id'],r['version'],r['narrativeVersion'],r['month'],r['company'],r['oldForm'],statusLabels[r['status']],forms[r['finalForm']] if r['finalForm'] else '',forms[r['candidateForm']] if not r['finalForm'] else '',r['maneuver'],sequences[r['sequence']],r['noteKo'],r['control'],s['svMovement'],s['cpMovement'],' | '.join(s['svContact']),' | '.join(s['cpContact']),s['narrative'],s['rawFingerprint'],s['narrativeFingerprint']])))
(p/'case-review.csv').write_text('\ufeff'+out.getvalue(),encoding='utf-8')
sourceBytes=(p/'source-records.json').read_bytes() if (p/'source-records.json').exists() else gzip.decompress((p/'source-records.json.gz').read_bytes());(p/'source-records.json.gz').write_bytes(gzip.compress(sourceBytes,mtime=0))
manifest=read('manifest.json');manifest['sourceFileSha256']=hashlib.sha256(sourceBytes).hexdigest();manifest['compressedFileSha256']=hashlib.sha256((p/'source-records.json.gz').read_bytes()).hexdigest();write('manifest.json',manifest)
print(json.dumps({'counts':dict(counts),'forms':summary['confirmedForms'],'transitions':summary['transitions'],'sampleChecks':len(checks)},ensure_ascii=False))
