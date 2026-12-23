import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {registry,fullOnlyPolicy} from './fixtures.mjs';
import {toRuntimeData} from '../scripts/leaderboard-data.mjs';
const sources=await Promise.all(['results-model','overall-table'].map(n=>readFile(new URL('../assets/js/'+n+'.js',import.meta.url),'utf8')));
function api(fixture=registry){const context=vm.createContext({window:{BENCH:toRuntimeData(fixture)}});for(const source of sources)vm.runInContext(source,context);return context.window.BenchResults;}
const state={group:'standard',rankMetric:'score',rankChannel:'mean',rankDir:'descending'};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,`${a} != ${b}`);

test('Score normalizes percentage inputs and uses uncapped raw efficiency',()=>{
 const {model:M}=api();
 for(const p of registry.policies.filter(p=>p.evaluation.recordType==='maintained-reference')){
  const o=p.overall;close(M.score(p.model.id).value,.45*o.sr+.45*o.lscr+10*o.efficiency);
 }
 const fixture=structuredClone(registry),p=fixture.policies.find(p=>p.model.id==='ACT');p.overall.efficiency=3;
 const R=api(fixture),score=R.model.score('ACT');
 close(score.value,.45*18.1+.45*34.9+10*3);
 assert.equal(R.format(score,'score'),score.value.toFixed(2));
 assert.ok(!R.format(score,'score').includes('%'));
});
test('each missing Overall input prevents Score and ranking, without substituting zero',()=>{
 for(const key of ['sr','lscr','efficiency']){
  const fixture=structuredClone(registry),p=fixture.policies.find(p=>p.model.id==='ACT');p.overall[key]=null;
  const {model:M,overall}=api(fixture);
  assert.equal(M.score('ACT').value,null);assert.equal(M.eligible('ACT','score'),false);assert.equal(M.aggregateRank('ACT','score'),null);
  assert.equal(overall.rank(M.policies.find(p=>p.id==='ACT'),{...state,rankMetric:'sr'}),null);
 }
});
test('finite summaries cannot hide incomplete task evidence',()=>{
 const fixture=structuredClone(registry),p=fixture.policies.find(p=>p.model.id==='ACT');delete p.per_task['03'].channels.Full;
 assert.equal(api(fixture).model.score('ACT').value,null);
});
test('default composite order, ranks, best cell and table column agree',()=>{
 const R=api(),M=R.model,rows=R.overall.ordered(M.group('standard'),state);
 assert.deepEqual(Array.from(rows.slice(0,26),p=>p.id),['grimodex','touchwam-preview','DexWLA','unitacwam-v1','WAX','DexWLA-preview','Gamma-Brain','TouchWAM-vision-only','pyrua-dex','paidex-4b-256-30k','me-dex-1-5','DexMan','VITRA2-preview','HWM-0','worldscape_policy_2_5-preview','gigaworld-policy-06','phoenix-mwa','isovla-1','mora_v0','GR00T_N17_TACTILE','GR00T_N17','PI05','GR00T_N15_TACTILE','GR00T_N15','ACT','DPC']);
 assert.equal(M.aggregateRank('pyrua-dex','score'),null);
 assert.equal(R.overall.rank(rows[8],state),null);
 assert.equal(M.aggregateRank('grimodex','score'),null);
 assert.equal(M.score('grimodex').value.toFixed(2),'86.40');
 assert.equal(M.taskRank('pyrua-dex','03','sr'),null);
 assert.equal(M.aggregateRank('touchwam-preview','score'),1);
 assert.equal(M.score('touchwam-preview').value.toFixed(2),'79.04');
 assert.equal(M.aggregateRank('DexWLA','score'),2);
 assert.equal(M.aggregateRank('VITRA2-preview','score'),11);
 assert.equal(M.aggregateRank('unitacwam-v1','score'),3);
 assert.equal(R.overall.rank(rows[0],state),null);
 assert.equal(R.overall.rank(rows[1],state),1);
 assert.equal(M.aggregateRank('WAX','score'),4);
 assert.equal(M.score('WAX').value.toFixed(2),'75.63');
 assert.equal(M.aggregateRank('DexWLA-preview','score'),5);
 assert.equal(M.score('DexWLA-preview').value.toFixed(2),'75.55');
 assert.equal(M.aggregateRank('TouchWAM-vision-only','score'),7);
 assert.equal(M.score('TouchWAM-vision-only').value.toFixed(2),'74.75');
 assert.equal(M.aggregateRank('paidex-4b-256-30k','score'),8);
 assert.equal(M.score('paidex-4b-256-30k').value.toFixed(2),'72.32');
 assert.equal(M.aggregateRank('me-dex-1-5','score'),9);
 assert.equal(M.aggregateRank('DexMan','score'),10);
 assert.equal(M.score('DexMan').value.toFixed(2),'68.72');
 assert.equal(M.aggregateRank('HWM-0','score'),12);
 assert.equal(M.score('HWM-0').value.toFixed(2),'67.16');
 assert.equal(M.aggregateRank('worldscape_policy_2_5-preview','score'),13);
 assert.equal(M.score('worldscape_policy_2_5-preview').value.toFixed(2),'66.39');
 assert.equal(M.aggregateRank('gigaworld-policy-06','score'),14);
 assert.equal(M.aggregateRank('isovla-1','score'),16);
 assert.equal(M.score('isovla-1').value.toFixed(2),'50.66');
 assert.equal(M.aggregateRank('PI05','score'),20);
 const html=R.overall.markup(rows,state);
 assert.match(html,/<tr data-policy-row="pyrua-dex"><td class="rank-cell"><span class="rank-number" aria-label="Agent track" title="Agent track">—<\/span>/);
 const touchWamRow=html.match(/<tr data-policy-row="touchwam-preview">.*?<\/tr>/)[0];
 assert.match(touchWamRow,/>WAM<\/span>/);
 assert.match(touchWamRow,/>PHANES AI<\/a>/);
 assert.match(html.match(/<tr data-policy-row="TouchWAM-vision-only">.*?<\/tr>/)[0],/>PHANES AI<\/a>/);
 assert.match(html.match(/<tr data-policy-row="DexMan">.*?<\/tr>/)[0],/>w\/ Privileged inputs<\/span>/);
 const hwmRow=html.match(/<tr data-policy-row="HWM-0">.*?<\/tr>/)[0];
 assert.match(hwmRow,/<span class="policy-type type-wam"[^>]*>WAM<\/span>/);
 const meDexRow=html.match(/<tr data-policy-row="me-dex-1-5">.*?<\/tr>/)[0];
 assert.match(meDexRow,/<span class="policy-type type-wam" title="World Action Model with visuo-tactile modeling">WAM<\/span>/);
 assert.equal(R.overall.columns.at(-1).id,'score');assert.match(html,/colspan="4" class="summary-group"/);
 assert.match(html,/data-rank-column="score"/);assert.match(html,/<strong class="best-value">86\.40<\/strong>/);
 assert.equal(R.overall.label(state),'Sorted by Score ↓');
 assert.match(R.overall.caption,/0\.45×SR.*0\.45×LSCR.*10×Eff/);
});
test('partial submissions stay unranked even while sorting a reported channel',()=>{
 const fixture=structuredClone(registry);fixture.policies.push(fullOnlyPolicy('PARTIAL',100));
 const R=api(fixture),M=R.model,p=M.policies.find(p=>p.id==='PARTIAL');
 const channelState={...state,rankMetric:'sr',rankChannel:'full'};
 assert.equal(R.overall.rank(p,channelState),null);
 const rows=R.overall.ordered(M.group('standard'),channelState);
 assert.ok(rows.findIndex(p=>p.id==='PARTIAL')>=10);
 assert.equal(M.score('gpt6_astra_1x_icl').value,null);assert.equal(M.score('gpt6_astra_10x_icl').value,null);
});
test('ties share an exact Score rank, while sorting never uses rounded display strings',()=>{
 const fixture=structuredClone(registry),copy=structuredClone(fixture.policies.find(p=>p.model.id==='PI05'));
 copy.model.id='TIE';copy.model.displayOrder=90;fixture.policies.push(copy);
 let M=api(fixture).model;assert.equal(M.aggregateRank('TIE','score'),M.aggregateRank('PI05','score'));
 copy.overall.efficiency+=.0001;M=api(fixture).model;
 assert.ok(M.score('TIE').value>M.score('PI05').value);assert.ok(M.aggregateRank('TIE','score')<M.aggregateRank('PI05','score'));
});
test('CSV exports computed summary scores and leaves partial scores explicitly NR',()=>{
 const M=api().model,csv=M.csv({summaryOnly:true}),lines=csv.trim().split('\r\n');
 assert.match(lines[0],/"score","score_status"$/);
 const good=lines.find(s=>s.includes('"GR00T_N17_TACTILE"')),partial=lines.find(s=>s.includes('"gpt6_astra_1x_icl"'));
 assert.ok(good.endsWith('"'+M.score('GR00T_N17_TACTILE').value.toFixed(6)+'","reported"'));
 assert.ok(partial.endsWith('"","not-reported"'));
});
