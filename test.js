// Run: node --test test.js
const test = require('node:test'), assert = require('node:assert/strict');
const { CONFIG, createAssistant, jobMessage, readTime } = require('./assistant.js');
const run = (...lines) => { const a = createAssistant(); let r = a.start(); for (const l of lines) r = a.send(l); return r; };

test('buttons only: a full job from start to finish', () => {
  const r = run('AC', 'Not cooling', 'Sharjah', 'Tomorrow morning', 'Sara');
  assert.equal(r.done, true);
  assert.equal(jobMessage(r.job), 'New job request\nJob: AC, not cooling\nArea: Sharjah\nWhen: Tomorrow morning\nName: Sara');
});
test('one sentence fills several details and only the name is left', () => {
  const r = run('My AC is leaking in Al Nahda Sharjah, can you come tomorrow morning?');
  assert.deepEqual([r.job.trade, r.job.problem, r.job.area, r.job.time], ['AC', 'Leaking water', 'Al Nahda, Sharjah', 'Tomorrow morning']);
  assert.match(r.say.at(-1), /name/);
});
test('a leaking tap is plumbing, not AC', () => { const r = run('the kitchen tap is leaking'); assert.deepEqual([r.job.trade, r.job.problem], ['Plumbing', 'Leaking']); });
test('a price question is answered and not saved as the problem', () => {
  const r = run('AC', 'how much is it?');
  assert.match(r.say[0], /AED 100/); assert.equal(r.job.problem, null); assert.match(r.say.at(-1), /problem/);
});
test('a price question can carry details too', () => { const r = run('How much for AC cleaning in Ajman?'); assert.match(r.say[0], /AED 100/); assert.deepEqual([r.job.trade, r.job.problem, r.job.area], ['AC', 'Needs cleaning', 'Ajman']); });
test('trades with no fixed price say so', () => assert.match(run('Painting', 'what does it cost').say[0], /after a visit/));
test('hours and areas', () => { assert.equal(run('what are your opening hours').say[0], CONFIG.hours); assert.match(run('do you cover Mirdif?').say[0], /Yes, we cover Mirdif/); });
test('danger gives the emergency numbers first and marks the job', () => {
  const r = run('there is smoke from the socket');
  assert.match(r.say[0], /997/); assert.equal(r.job.urgent, true); assert.match(jobMessage(r.job), /URGENT/); assert.equal(r.job.trade, 'Electrical');
});
test('danger text is never taken as a name', () => assert.equal(run('AC', 'Not cooling', 'Dubai', 'today', 'I see smoke').job.name, null));
test('unknown first message is passed to a person, not guessed', () => { const r = run('can you fix my piano'); assert.match(r.say[0], /not sure/); assert.deepEqual(r.job.questions, ['can you fix my piano']); assert.equal(r.job.trade, null); });
test('own words are kept for problem, area and time', () => {
  const r = run('Plumbing', 'the ceiling has a wet patch', 'Hamriyah', 'after Eid', 'my name is Omar');
  assert.deepEqual([r.job.problem, r.job.area, r.job.time, r.job.name], ['the ceiling has a wet patch', 'Hamriyah', 'after Eid', 'Omar']);
});
test('asking for a person is noted and the job goes on', () => { const r = run('I want to speak to a real person'); assert.deepEqual(r.job.questions, ['Wants to speak to a person']); assert.equal(r.done, false); });
test('after the end: extra notes are added, start again clears all', () => {
  const full = ['AC', 'Not cooling', 'Dubai', 'today', 'Lina'];
  assert.deepEqual(run(...full, 'please bring a ladder').job.questions, ['please bring a ladder']);
  const r = run(...full, 'Start again'); assert.equal(r.job.trade, null); assert.equal(r.done, false);
});
test('empty and very long messages are safe', () => { assert.equal(run('   ').job.trade, null); assert.ok(run('AC', 'x'.repeat(5000)).job.problem.length <= 120); });
test('times', () => { assert.equal(readTime('friday at 5 pm'), 'Friday at 5 pm'); assert.equal(readTime('asap please'), 'As soon as possible'); assert.equal(readTime('hello'), null); });
test('danger text is never saved as an area or time, and the team sees the exact words', () => {
  const r = run('Electrical', 'No power', 'sparks near the kitchen');
  assert.equal(r.job.area, null); assert.deepEqual(r.job.questions, ['sparks near the kitchen']); assert.match(r.say.at(-1), /area/);
  assert.equal(run('AC', 'Not cooling', 'Dubai', 'I smell gas').job.time, null);
});
test('danger after the job card is ready still marks it urgent', () => {
  const r = run('AC', 'Not cooling', 'Dubai', 'today', 'Lina', 'now there is smoke');
  assert.equal(r.job.urgent, true); assert.match(r.say[0], /997/); assert.equal(r.done, true);
});
