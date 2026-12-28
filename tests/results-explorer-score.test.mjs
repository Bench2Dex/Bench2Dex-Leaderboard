import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import vm from 'node:vm';
import {registry} from './fixtures.mjs';
import {toRuntimeData} from '../scripts/leaderboard-data.mjs';
const sources=await Promise.all(['results-model','overall-table','moonshot-model','moonshot','results-explorer'].map(n=>readFile(new URL('../assets/js/'+n+'.js',import.meta.url),'utf8')));
function page(search=''){
 const nodes=new Map();
 const node=selector=>{
  if(selector.startsWith('[data-task-row'))return null;
  if(!nodes.has(selector))nodes.set(selector,{innerHTML:'',textContent:'',value:'',hidden:false,open:false,style:{setProperty(){}},events:{},attributes:{},addEventListener(t,h){this.events[t]=h;},querySelector:node,querySelectorAll:()=>[],closest:()=>({hidden:false}),setAttribute(name,value){this.attributes[name]=String(value);},focus(){}});
  return nodes.get(selector);
 };
 const root=node('#results-explorer');
 const scopeSelects=['moonshot','table'].map(section=>{
  const select=node(`#${section}-input`);
  node(`#${section}-scope`);
  return select;
 });
 const context=vm.createContext({window:{BENCH:toRuntimeData(registry),addEventListener(){},getSelection:()=>null},document:{querySelector:node,querySelectorAll:selector=>selector==='[data-policy-scope]'?scopeSelects:[],getElementById:id=>id.startsWith('moonshot')?node('#'+id):null,addEventListener(){}},location:{search,pathname:'/',hash:''},history:{replaceState(_a,_b,url){this.url=url;},pushState(_a,_b,url){this.url=url;}},URLSearchParams,CSS:{escape:s=>s}});
 for(const source of sources)vm.runInContext(source,context);
 return {nodes,context,click(data){root.events.click({target:{closest(selector){return selector==='button'?{dataset:data}:null;}}});}};
}
test('a new visit defaults to Score and the task matrix inherits its model order',()=>{
 const p=page(),html=p.nodes.get('#overview-table').innerHTML;
 assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Score ↓');
 assert.equal(p.nodes.get('#ranking-count').textContent,'28 results');
 assert.match(p.nodes.get('#moonshot-updated').innerHTML,/<time datetime="2026-12-23">December 23, 2026<\/time>/);
 assert.match(p.nodes.get('#ranking-updated').innerHTML,/December 23, 2026/);
 assert.match(p.nodes.get('#task-updated').innerHTML,/December 28, 2026/);
 assert.equal(p.nodes.get('#moonshot-input').value,'all');
 assert.equal(p.nodes.get('#table-input').value,'all');
 assert.match(html,/data-policy-row="pyrua-dex"[^<]*<td[^>]*><span[^>]*aria-label="Agent track"[^<]*>—/);
 assert.match(html,/data-policy-row="unitacwam-v1"[^<]*<td[^>]*><span[^>]*aria-label="Rank 3: bronze medal"/);
 assert.ok(p.context.history.url.includes('rank_metric=score'));
 assert.ok(html.indexOf('data-policy-row="GR00T_N17"')<html.indexOf('data-policy-row="PI05"'));
 assert.ok(p.nodes.get('#task-sort-label').textContent.includes('Models: overall Score ↓'));
 assert.match(p.nodes.get('#task-matrix').innerHTML, /w\/ Privileged inputs/);
 assert.equal(p.nodes.get('#ranking-reset').hidden,true);
});
test('Overall labels tactile policies next to the model name',()=>{
 const {nodes}=page(),html=nodes.get('#overview-table').innerHTML;
 const names=Object.fromEntries(Array.from(html.matchAll(/<tr data-policy-row="([^"]+)">[\s\S]*?<a class="model-name policy-label"[^>]*>([\s\S]*?)<\/a>/g),
  ([,id,name])=>[id,name.replace(/<[^>]+>/g,'')]));
 assert.equal(names['me-dex-1-5'],'ME-Dex 1.5 w/ Tactile');
 assert.deepEqual(Object.keys(names).filter(id=>names[id].includes('w/ Tactile')).sort(),
  ['GR00T_N15_TACTILE','GR00T_N17_TACTILE','me-dex-1-5','touchwam-preview','unitacwam-v1']);
 assert.equal(names.GR00T_N17_TACTILE,'GR00T N1.7 w/ Tactile');
 assert.equal(names.GR00T_N17,'GR00T N1.7');
 assert.equal(names['pyrua-dex'],'PyRUA-Dex');
 assert.equal(names.gpt6_astra_1x_icl,'GPT-6 Astra 1× + ICL');
 assert.doesNotMatch(html,/w\/o Tactile/i);
 assert.equal(Object.values(names).filter(name=>name.includes('(Single Task)')).length,0);
});
test('Overall displays checkpoint setup after Type for every policy row',()=>{
 const html=page().nodes.get('#overview-table').innerHTML;
 assert.match(html,/>Type<\/th><th[^>]*>Checkpoint<\/th><th[^>]*>Contributor<\/th>/);
 const rows=Array.from(html.matchAll(/<tr data-policy-row="([^"]+)">[\s\S]*?<td class="checkpoint-cell">([^<]+)<\/td>/g),
  ([,id,setup])=>[id,setup]);
 assert.equal(rows.length,28);
 const ids=setup=>rows.filter(([,label])=>label===setup).map(([id])=>id).sort();
 assert.deepEqual(ids('Single Task'),['ACT','DPC','DexWLA','DexWLA-preview','GR00T_N15','GR00T_N15_TACTILE','GR00T_N17','GR00T_N17_TACTILE','PI05','TouchWAM-vision-only','isovla-1','me-dex-1-5','mora_v0','touchwam-preview']);
 assert.deepEqual(ids('Multi-Task'),['DexMan','Gamma-Brain','HWM-0','VITRA2-preview','WAX','gigaworld-policy-06','paidex-4b-256-30k','phoenix-mwa','unitacwam-v1','worldscape_policy_2_5-preview']);
 assert.deepEqual(ids('—'),['gpt6_astra_10x_icl','gpt6_astra_1x_icl','grimodex','pyrua-dex']);
});
test('Score sorting keeps Agent results in the default table without ranks',()=>{
 const p=page();p.click({rankColumn:'score'});
 assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Score ↑');
 const html=p.nodes.get('#overview-table').innerHTML;
 assert.ok(html.indexOf('data-policy-row="DPC"')<html.indexOf('data-policy-row="GR00T_N17_TACTILE"'));
 assert.ok(html.indexOf('data-policy-row="GR00T_N17_TACTILE"')<html.indexOf('data-policy-row="gpt6_astra_10x_icl"'));
 assert.match(html,/data-policy-row="pyrua-dex"[^<]*<td[^>]*><span[^>]*aria-label="Agent track"/);
});
test('reset restores Score after exploring another ranking column',()=>{
 const p=page();p.click({rankColumn:'sr'});assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by SR ↓ · Four-channel mean');
 p.nodes.get('#ranking-reset').events.click();
 assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Score ↓');assert.equal(p.nodes.get('#ranking-reset').hidden,true);
});
test('per-task metric changes preserve the independent Score ranking',()=>{
 const p=page();p.click({taskMetric:'lscr'});
 assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Score ↓');
 assert.match(p.nodes.get('#task-matrix').innerHTML,/Per-Task Scores/);
 assert.ok(p.context.history.url.includes('metric=lscr'));
});
test('an explicit legacy SR sort remains a usable shared view',()=>{
 const p=page('?rank_metric=sr&rank_channel=full&rank_dir=ascending');
 assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Full SR ↑');
 p.nodes.get('#ranking-reset').events.click();assert.equal(p.nodes.get('#ranking-label').textContent,'Sorted by Score ↓');
});

test('either scope control updates both views and reranks the selected policies',()=>{
 const {nodes,context}=page();
 const table=()=>nodes.get('#overview-table').innerHTML;
 const chart=()=>nodes.get('#moonshot-chart').innerHTML;
 assert.match(table(),/data-policy-row="pyrua-dex"/);
 assert.match(chart(),/data-rocket-policy="touchwam-preview"/);
 const selectScope=(section,value)=>{
  const select=nodes.get(`#${section}-input`);
  select.value=value;
  select.events.change?.({target:select});
 };

 selectScope('moonshot','tactile');
 assert.equal(Array.from(table().matchAll(/data-policy-row="([^"]+)"/g),m=>m[1]).length,5);
 assert.doesNotMatch(table(),/data-policy-row="worldscape_policy_2_5-preview"/);
 assert.match(table(),/data-policy-row="me-dex-1-5"[^<]*<td[^>]*><span[^>]*aria-label="Rank 3: bronze medal"/);
 assert.match(chart(),/data-plot-policy="me-dex-1-5" data-rank="3"/);
 assert.equal(nodes.get('#table-input').value,'tactile');
 assert.doesNotMatch(chart(),/data-plot-policy="pyrua-dex"/);

 selectScope('table','without-tactile');
 assert.equal(Array.from(table().matchAll(/data-policy-row="([^"]+)"/g),m=>m[1]).length,19);
 assert.doesNotMatch(table(),/data-policy-row="me-dex-1-5"/);
 assert.doesNotMatch(chart(),/data-plot-policy="me-dex-1-5"/);
 assert.match(table(),/data-policy-row="DexWLA"[^<]*<td[^>]*><span[^>]*aria-label="Rank 1: gold medal"/);
 assert.match(chart(),/data-rocket-policy="DexWLA"/);
 assert.match(chart(),/data-plot-policy="HWM-0" data-rank="9"/);
 assert.match(chart(),/data-plot-policy="isovla-1" data-rank="13"/);
 assert.equal(nodes.get('#moonshot-input').value,'without-tactile');
 assert.match(context.history.url,/policy_scope=without-tactile/);
});

test('entering the Agent chart preserves the table view and returning restores the Policy chart',()=>{
 const {nodes,context}=page('?moonshot=agent&policy_scope=tactile');
 const chart=()=>nodes.get('#moonshot-chart').innerHTML;
 const table=()=>nodes.get('#overview-table').innerHTML;
 assert.match(chart(),/data-rocket-policy="grimodex"/);
 assert.match(chart(),/data-plot-policy="grimodex" data-rank="1"/);
 assert.match(table(),/data-policy-row="unitacwam-v1"/);
 assert.doesNotMatch(table(),/data-policy-row="pyrua-dex"/);
 assert.equal(nodes.get('#moonshot-scope').hidden,true);
 assert.equal(nodes.get('#table-scope').hidden,false);
 assert.equal(nodes.get('#table-input').value,'tactile');
 assert.match(context.history.url,/moonshot=agent/);

 const input=nodes.get('#table-input');
 input.value='without-tactile';
 input.events.change?.({target:input});
 assert.match(table(),/data-policy-row="worldscape_policy_2_5-preview"/);
 assert.doesNotMatch(table(),/data-policy-row="unitacwam-v1"/);
 assert.match(chart(),/data-rocket-policy="grimodex"/);

 nodes.get('#moonshot-tracks').events.click?.({target:{closest:()=>({dataset:{moonshotTrack:'policy'}})}});
 assert.equal(nodes.get('#moonshot-scope').hidden,false);
 assert.equal(nodes.get('#moonshot-input').value,'without-tactile');
 assert.match(chart(),/data-rocket-policy="DexWLA"/);
 assert.match(chart(),/data-plot-policy="HWM-0" data-rank="9"/);
 assert.match(chart(),/data-plot-policy="isovla-1" data-rank="13"/);
});

test('GCWM-DEX appears only in the task matrix and reports Task 44',()=>{
 const {nodes}=page('?task_detail=44');
 for(const id of ['#overview-table','#moonshot-chart','#moonshot-unplotted']){
  assert.doesNotMatch(nodes.get(id).innerHTML,/GCWM-DEX/);
 }
 const html=nodes.get('#task-matrix').innerHTML;
 const columns=Array.from(html.matchAll(/data-task-sort="([^"]+)"/g),m=>m[1]);
 const index=columns.indexOf('GCWM-DEX');
 assert.ok(index>=0);
 const rows=Array.from(html.matchAll(/<tr data-task-row="([^"]+)"[^>]*>(.*?)<\/tr>/g));
 assert.equal(rows.length,26);
 for(const [,id,row] of rows){
  const cell=Array.from(row.matchAll(/<td\b[^>]*>(.*?)<\/td>/g))[index][1];
  assert.match(cell,id==='44'?/99\.0%/:/NR/);
 }
 assert.match(html,/data-policy-row="GCWM-DEX"/);
});

test('DexA2P-0 appears only in the task matrix and reports Task 73',()=>{
 const {nodes}=page('?task_detail=73&moonshot=agent');
 for(const id of ['#overview-table','#moonshot-chart','#moonshot-unplotted']){
  assert.doesNotMatch(nodes.get(id).innerHTML,/DexA2P-0/);
 }
 const html=nodes.get('#task-matrix').innerHTML;
 const columns=Array.from(html.matchAll(/data-task-sort="([^"]+)"/g),m=>m[1]);
 const index=columns.indexOf('DexA2P-0');
 assert.ok(index>=0);
 const rows=Array.from(html.matchAll(/<tr data-task-row="([^"]+)"[^>]*>(.*?)<\/tr>/g));
 assert.equal(rows.length,26);
 for(const [,id,row] of rows){
  const cell=Array.from(row.matchAll(/<td\b[^>]*>(.*?)<\/td>/g))[index][1];
  assert.match(cell,id==='73'?/64\.0%/:/NR/);
 }
 assert.match(html,/data-policy-row="DexA2P-0".*?DexA2P-0<span class="policy-variant">w\/ Privileged inputs<\/span>/);
});
