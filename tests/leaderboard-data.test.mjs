import {fullOnlyPolicy} from "./fixtures.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import vm from "node:vm";
import { toRuntimeData, runtimeScript } from "../scripts/leaderboard-data.mjs";

const registry = JSON.parse(await readFile(new URL("../assets/data/leaderboard.json", import.meta.url), "utf8"));
const policyTemplate = JSON.parse(await readFile(new URL("../leaderboard/policy_template/leaderboard_policy_template.json", import.meta.url), "utf8"));
const modelSource = await readFile(new URL("../assets/js/results-model.js", import.meta.url), "utf8");
const overallSource = await readFile(new URL("../assets/js/overall-table.js", import.meta.url), "utf8");
function model(data) {
  const context = vm.createContext({ window: { BENCH: data } });
  vm.runInContext(modelSource, context);
  return context.window.BenchResults.model;
}
function fullOnlyFixture() {
  const fixture = structuredClone(registry);
  fixture.policies = [fullOnlyPolicy("TEST_FULL_HIGH",100)];
  return fixture;
}

test("the registry supplies every policy, task, and named channel", () => {
  const data = toRuntimeData(registry);
  assert.equal(data.EVALUATION_POLICIES.length, registry.policies.length);
  assert.equal(data.EVALUATION_TASKS.length, registry.policies.length * registry.tasks.length);
  assert.equal(data.EVALUATION_CHANNELS.length, registry.policies.length * registry.tasks.length * 4);
  assert.deepEqual(data.CHANNEL_LABEL, { none: "None", equi: "Equi.", inv: "Inv.", full: "Full" });
});

test("models without a project homepage link to the README in their submission PR", () => {
  const policies = toRuntimeData(registry).EVALUATION_POLICIES;
  const meDex = policies.find(policy => policy.id === "me-dex-1-5");
  assert.equal(meDex.modelUrl, "https://github.com/Bench2Dex/Bench2Dex-Leaderboard/pull/9/files#diff-e38f17d58b4317e7a8e7509764288a6461b0a878ed3cc91d189ac6a87c95001d");
  assert.equal(meDex.contributorUrl, "https://www.lixiang.com/");
  assert.equal(meDex.logoAlt, "");
  const dexMan = policies.find(policy => policy.id === "DexMan");
  assert.equal(dexMan.modelUrl, "https://github.com/Bench2Dex/Bench2Dex-Leaderboard/pull/18/files#diff-0aa11fedbef2f050c3408c62ffa17ea9b8df7222b05f7469d2ca25e8e62c42c1");
  assert.equal(dexMan.contributorUrl, "https://www.shlab.org.cn/");
});

test("Full-only results keep their reported channel score and no four-channel rank", () => {
  const data = toRuntimeData(fullOnlyFixture()), M = model(data);
  assert.equal(M.metric("TEST_FULL_HIGH", "32", "sr", "full").value, 100);
  assert.equal(M.metric("TEST_FULL_HIGH", "32", "sr").value, null);
  assert.equal(M.aggregateMetric("TEST_FULL_HIGH", "sr", "mean").value, null);
  assert.equal(M.aggregateEligible("TEST_FULL_HIGH", "sr", "full"), true);
  assert.equal(M.aggregateEligible("TEST_FULL_HIGH", "sr", "mean"), false);
});

test("missing optional tasks, channels, and summaries become NR rather than zero", () => {
  const fixture = fullOnlyFixture(), policy = fixture.policies[0];
  policy.per_task = { "32": { channels: { Full: policy.per_task["32"].channels.Full } } };
  delete policy.overall;
  const M = model(toRuntimeData(fixture));
  for (const [task, channel] of [["32", "none"], ["26", "full"], ["32", "mean"]]) {
    const result = M.metric(policy.model.id, task, "sr", channel);
    assert.equal(result.value, null);
    assert.equal(result.status, "not-reported");
  }
  assert.equal(M.metric(policy.model.id, null, "sr").value, null);
});

test("zero successes, no-success efficiency, and unreported metrics stay distinct", () => {
  const M = model(toRuntimeData(registry));
  assert.equal(M.metric("GR00T_N17", "24", "sr", "full").value, 0);
  assert.equal(M.metric("GR00T_N17", "24", "efficiency").status, "no-success");
  const partial=model(toRuntimeData(fullOnlyFixture()));
  assert.equal(partial.metric("TEST_FULL_HIGH", "32", "efficiency").status,"not-reported");
});

test("published channel records omit redundant efficiency while pooled results remain", () => {
  const data = toRuntimeData(registry);
  for (const channel of data.EVALUATION_CHANNELS) {
    assert.equal("efficiency" in channel, false);
    assert.equal("efficiencyStatus" in channel, false);
  }
  const M = model(data);
  assert.equal(M.metric("GR00T_N17_TACTILE", "03", "efficiency").value, 1.0159);
  assert.equal(M.metric("GR00T_N17_TACTILE", null, "efficiency").value, 0.9496384615384615);
});

test("duplicate policy IDs, unknown channels, and impossible counts fail validation", () => {
  const duplicate = fullOnlyFixture();
  duplicate.policies.push(structuredClone(duplicate.policies[0]));
  assert.throws(() => toRuntimeData(duplicate), /duplicate policy ID/);
  const alias = fullOnlyFixture();
  alias.policies[0].per_task["32"].channels.cov_only = {};
  assert.throws(() => toRuntimeData(alias), /unknown channel/);
  const invalid = fullOnlyFixture();
  invalid.policies[0].per_task["32"].channels.Full.successes = 100;
  assert.throws(() => toRuntimeData(invalid), /invalid success count/);
});

test("the generated script initializes the standalone page without replacing the homepage catalog", () => {
  const script = runtimeScript(toRuntimeData(registry));
  const standalone = vm.createContext({ window: {} });
  vm.runInContext(script, standalone);
  assert.equal(standalone.window.BENCH, standalone.window.BenchLeaderboardData);
  const homepageCatalog = { homepageOnly: true };
  const homepage = vm.createContext({ window: { BENCH: homepageCatalog } });
  vm.runInContext(script, homepage);
  assert.equal(homepage.window.BENCH, homepageCatalog);
  assert.equal(homepage.window.BenchLeaderboardData.EVALUATION_POLICIES.length, registry.policies.length);
});

test("the submission template fits policies[] directly, retaining percent units and source paths", () => {
  assert.deepEqual(Object.keys(policyTemplate), ["model", "overall", "per_task", "evaluation"]);
  assert.equal(policyTemplate.model.id, "policy_template");
  assert.equal(policyTemplate.model.usesTactile, null);
  assert.equal(policyTemplate.model.usesPerTaskCheckpoints, null);
  assert.deepEqual(Object.keys(policyTemplate.per_task).sort(), registry.tasks.map(task => task.id).sort());
  assert.deepEqual(policyTemplate.evaluation.aggregation.units, { ...registry.units, steps: "physics_steps" });
  assert.equal(policyTemplate.evaluation.isTemplate, true);
  for (const task of Object.values(policyTemplate.per_task)) {
    assert.deepEqual(Object.keys(task.channels), registry.channels);
    assert.equal(task.mean.sr, null);
    for (const channel of Object.values(task.channels)) {
      assert.equal(channel.successes, null);
      assert.equal(channel.lscr, null);
      assert.equal("efficiency" in channel, false);
      assert.equal(channel.status, "not-reported");
    }
  }

  const entry = structuredClone(policyTemplate);
  entry.evaluation.isTemplate = false;
  entry.model.usesTactile = false;
  entry.model.usesPerTaskCheckpoints = false;
  entry.per_task["03"].channels.Full = {
    status: "reported", episodes: 50, successes: 10, lscr: 60,
    source: { runId: "reviewed-run", perEpisodeFile: "per_task_eval/03_wine_glass_plate_balance/Full/per_episode.jsonl", summaryFile: "per_task_eval/03_wine_glass_plate_balance/Full/summary.json" },
  };
  const fixture = structuredClone(registry);
  fixture.policies.push(entry);
  const data = toRuntimeData(fixture), M = model(data);
  assert.equal(M.metric(entry.model.id, "03", "sr", "full").value, 20);
  assert.equal(M.metric(entry.model.id, "03", "lscr", "full").value, 60);
  assert.equal(M.metric(entry.model.id, "03", "sr").value, null);
  assert.equal(M.aggregateEligible(entry.model.id, "sr", "mean"), false);
  assert.deepEqual(data.EVALUATION_CHANNELS.find(r => r.policyId === entry.model.id && r.taskId === "03" && r.channelId === "full").source, entry.per_task["03"].channels.Full.source);
  assert.equal(fixture.policies.at(-1).evaluation.isTemplate, false);
});

test("published entries require a boolean tactile declaration", () => {
  const fixture = structuredClone(registry);
  const entry = fixture.policies.find(policy => policy.model.id === "ACT");
  for (const value of [undefined, null, "false"]) {
    entry.model.usesTactile = value;
    assert.throws(() => toRuntimeData(fixture), /ACT.*usesTactile.*boolean/);
  }
});

test("checkpoint declarations are boolean when present and optional for legacy entries", () => {
  const fixture = structuredClone(registry);
  const entry = fixture.policies.find(policy => policy.model.id === "ACT");
  const checkpointDeclaration = () => toRuntimeData(fixture).EVALUATION_POLICIES.find(policy => policy.id === "ACT").usesPerTaskCheckpoints;
  assert.equal(checkpointDeclaration(), true);
  delete entry.model.usesPerTaskCheckpoints;
  assert.equal(checkpointDeclaration(), undefined);
  entry.model.usesPerTaskCheckpoints = false;
  assert.equal(checkpointDeclaration(), false);
  entry.model.usesPerTaskCheckpoints = "false";
  assert.throws(checkpointDeclaration, /ACT.*usesPerTaskCheckpoints.*boolean/);
});

test("unscored policies follow Full SR descending without receiving a mean rank", () => {
  const fixture=structuredClone(registry);fixture.policies.push(fullOnlyPolicy("TEST_FULL_HIGH",80),fullOnlyPolicy("TEST_FULL_LOW",20));
  const data = toRuntimeData(fixture);
  const context = vm.createContext({ window: { BENCH: data } });
  vm.runInContext(modelSource, context);
  vm.runInContext(overallSource, context);
  const { model: M, overall } = context.window.BenchResults;
  const group = M.group("standard"), state = { rankMetric: "sr", rankChannel: "mean", rankDir: "descending" };
  for (const rankDir of ["descending", "ascending"]) {
    const ids = Array.from(overall.ordered(group, { ...state, rankDir }), p => p.id);
    assert.deepEqual(ids.filter(id=>id.startsWith("TEST_FULL_")), ["TEST_FULL_HIGH", "TEST_FULL_LOW"]);
  }
  for (const id of ["TEST_FULL_LOW", "TEST_FULL_HIGH"]) {
    assert.equal(M.aggregateMetric(id, "sr", "mean").value, null);
    assert.equal(M.aggregateRank(id, "sr", "mean"), null);
  }
  const fullAscending = Array.from(overall.ordered(group, { ...state, rankChannel: "full", rankDir: "ascending" }), p => p.id);
  assert.ok(fullAscending.indexOf("TEST_FULL_LOW") < fullAscending.indexOf("TEST_FULL_HIGH"));
});

test("the 1× ICL cohort retains Full-only scores, counts and NR means in the leaderboard", () => {
  const entry=registry.policies.find(p=>p.model.id==="gpt6_astra_1x_icl");
  assert.equal(entry.model.stepBudgetMultiplier,1);
  assert.equal(entry.evaluation.coverage.evaluatedEpisodeCount,260);
  assert.equal(Object.values(entry.per_task).reduce((n,t)=>n+t.channels.Full.successes,0),68);
  const data=toRuntimeData(registry),M=model(data);
  for(const task of registry.tasks){
    assert.equal(M.channel(entry.model.id,task.id,"full").episodes,10);
    for(const metric of ["sr","lscr","efficiency"])assert.equal(M.metric(entry.model.id,task.id,metric).value,null);
  }
  assert.equal(M.aggregateMetric(entry.model.id,"sr","full").value,100*68/260);
  assert.equal(M.aggregateMetric(entry.model.id,"lscr","full").value,48.76923076923077);
  assert.equal(M.aggregateRank(entry.model.id,"sr","mean"),null);
  const context=vm.createContext({window:{BENCH:data}});
  vm.runInContext(modelSource,context);vm.runInContext(overallSource,context);
  const state={rankMetric:"sr",rankChannel:"mean",rankDir:"descending"};
  const rows=context.window.BenchResults.overall.ordered(context.window.BenchResults.model.group("standard"),state);
  assert.deepEqual(Array.from(rows.slice(-2),p=>p.id),["gpt6_astra_10x_icl","gpt6_astra_1x_icl"]);
  assert.ok(context.window.BenchResults.overall.markup(rows,state).includes("26.2%"));
});
