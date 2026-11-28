const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');

function setup() {
  class Invitation {}
  const SessionState = { Initial: 'Initial', Establishing: 'Establishing', Established: 'Established' };
  const exports = {};
  const source = fs.readFileSync(require('node:path').join(__dirname, '../src/services/sip.ts'), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2021 } }).outputText;
  vm.runInNewContext(code, { exports, require: () => ({ Invitation, SessionState }), Set });
  const session = new Invitation();
  session.state = SessionState.Initial;
  exports.sipService.session = session;
  return { service: exports.sipService, session, SessionState };
}

test('concurrent answer clicks send one SIP acceptance', async () => {
  const { service, session } = setup();
  let finish;
  let count = 0;
  session.accept = () => { count++; return new Promise(resolve => { finish = resolve; }); };
  const first = service.answer();
  await service.answer();
  assert.equal(count, 1);
  finish();
  await first;
});

test('an established or establishing invitation is not accepted again', async () => {
  const { service, session, SessionState } = setup();
  session.accept = () => { throw new Error('duplicate accept'); };
  session.state = SessionState.Establishing;
  await service.answer();
  session.state = SessionState.Established;
  await service.answer();
});

test('failed acceptance releases the lock for a retry', async () => {
  const { service, session } = setup();
  session.accept = async () => { throw new Error('microphone denied'); };
  await assert.rejects(service.answer(), /microphone denied/);
  let retried = false;
  session.accept = async () => { retried = true; };
  await service.answer();
  assert.equal(retried, true);
});
