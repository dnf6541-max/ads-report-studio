import {saeAnalysis,saeAudit} from '../sae-performance.mjs';
import {monthlyGroups} from '../monthly-boxplot.mjs';
import zlib from 'node:zlib';
import encoded from '../data-base64.mjs';
import {buildModel,analysisRows,reviewedRows,audit} from '../analysis.mjs';
import {scenarioReviewAudit} from '../scenario-review.mjs';
import {extendedAudit} from '../extended.mjs';
import {contributionAudit} from '../contribution.mjs';
import {structuredAudit} from '../structured-collision.mjs';
import {reviewAudit,reviewRows} from '../vehicle-review.mjs';
import {vehicleSummaryAudit} from '../vehicle-collision-summary.mjs';
const model=await buildModel(JSON.parse(zlib.gunzipSync(Buffer.from(encoded,'base64'))));
const checks=['basic','reported','confirmed'].flatMap(basis=>{const filter={basis},rows=analysisRows(model,filter),reviewed=reviewedRows(rows),snapshot=reviewRows(filter);
 const groups=monthlyGroups(rows,model.basic,filter);
 const actual=groups.groups.reduce((n,g)=>n+g.total,groups.unknown);
 return [{name:'회사별 월간 집계 합계',actual,expected:rows.length,ok:actual===rows.length},...saeAudit(saeAnalysis(rows)),...audit(model,rows),...scenarioReviewAudit(rows),...extendedAudit(model,rows,reviewed),
   ...contributionAudit(model,reviewed),...structuredAudit(rows),...vehicleSummaryAudit(rows),
   ...reviewAudit(rows,{...filter,vehicleReview:"live"}),...reviewAudit(snapshot,filter),...reviewAudit(snapshot,{...filter,vehicleReview:'extended'})].map(c=>({...c,basis}));
});
const failed=checks.filter(c=>!c.ok);if(failed.length){console.error(JSON.stringify(failed));process.exitCode=1;}else console.log(JSON.stringify({checks:checks.length,status:'passed',basic:model.basic.length,basicPending:model.basicPending.length,batchApproved:model.batchApproved.length,reported:model.ads.length,confirmed:model.impact.length,pending:model.pending.length}));
