import test from 'node:test'
import assert from 'node:assert/strict'
import {runSdkBrowserMatrix, sdkBrowserMatrix} from '../rbac-ui-probe/sdk-browser-matrix.mjs'

// Offline shard contract for the 949-row SDK matrix: configurations are
// independent and behavior rows belong to the offset-0 slice. A synthetic
// adapter satisfies the interface contract; real browser semantics are
// covered by the online matrix itself.
function syntheticPage({expectBuildId} = {}) {
  const frame = () => ({mounted: true, disposed: false, shadowNodes: 3, themePreference: 'light', locale: 'en',
    rootLanguage: 'en', filterMode: 'desktop', raw: false, buildId: expectBuildId, errors: [],
    documentOverlays: 0, owned: true, sentinelBefore: {}, sentinelAfter: {}, bodyOverflow: '',
    documentWidth: 100, viewport: {width: 1280, height: 900}, opened: null, drawer: null, focus: null})
  return {goto: async () => {}, reload: async () => {}, click: async () => {}, fill: async () => {},
    press: async () => {}, focus: async () => {}, selectOption: async () => {},
    evaluate: async callback => (typeof callback === 'function' ? callback(frame()) : frame()),
    setViewport: async () => {}, setColorScheme: async () => {},
    diagnostics: async () => ({events: []}), captureFailure: async () => {}}
}

test('matrix declares 156 configurations and 949 rows unsharded',()=>{
  assert.equal(sdkBrowserMatrix.configurations,156)
  const behaviorNames=13
  assert.equal(156*6+behaviorNames,949)
})

test('offset-0 slice includes behavior rows and the rest exclude them',async()=>{
  const expectBuildId='a'.repeat(64)
  for(const [offset,count,withBehavior] of [[0,52,true],[52,52,false],[104,52,false]]){
    const reports=[]
    const report=await runSdkBrowserMatrix(syntheticPage({expectBuildId}),'http://127.0.0.1:1',
      {expectedBuildId:expectBuildId,timeoutMs:20,configurationSlice:{offset,count}},value=>reports.push(value))
    assert.equal(report.sharded,true)
    assert.deepEqual(report.slice,{offset,count,totalConfigurations:156})
    assert.equal(report.expectedRows,count*6+(withBehavior?13:0))
    assert.equal(report.rows.filter(row=>row.id.startsWith('behavior/')).length>0,withBehavior)
    // A synthetic adapter cannot satisfy real drawer semantics, so rows may
    // fail here; the shard contract is about counting and ownership.
    assert.equal(report.rows.length,report.expectedRows)
    assert.deepEqual(reports.at(-1).expectedRows,report.expectedRows)
  }
})

test('behavior rows are skipped outside the offset-0 slice',async()=>{
  const expectBuildId='b'.repeat(64)
  const report=await runSdkBrowserMatrix(syntheticPage({expectBuildId}),'http://127.0.0.1:1',
    {expectedBuildId:expectBuildId,timeoutMs:20,configurationSlice:{offset:52,count:52}},()=>{})
  assert.equal(report.rows.filter(row=>row.id.startsWith('behavior/')).length,0)
  assert.equal(report.expectedRows,52*6)
})

test('unsharded invocation keeps the legacy single-report contract',async()=>{
  const expectBuildId='c'.repeat(64)
  const report=await runSdkBrowserMatrix(syntheticPage({expectBuildId}),'http://127.0.0.1:1',
    {expectedBuildId:expectBuildId,timeoutMs:20},()=>{})
  assert.equal(report.sharded,undefined)
  assert.equal(report.expectedRows,949)
  assert.equal(report.rows.length,949)
})
