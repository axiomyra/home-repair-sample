// Home repair assistant: a script that matches words. No live AI, no storage, nothing is sent anywhere.
// Change CONFIG to fit a real company. All values here are samples.
const CONFIG = {
  company: 'Sample Repairs',
  hours: 'Our team works from 8 am to 8 pm, every day.',
  prices: { AC: 100, Plumbing: 90, Electrical: 90, Painting: 0, Cleaning: 120 }, // starting price in AED, 0 means "after a visit"
  areas: ['Al Nahda', 'Al Majaz', 'Al Qasimia', 'Al Khan', 'Muwaileh', 'Al Nuaimiya', 'Al Rashidiya', 'Al Jurf', 'Al Qusais', 'Deira', 'Al Barsha', 'Mirdif', 'Jumeirah'],
  cities: ['Sharjah', 'Ajman', 'Dubai'],
};

const TRADES = [
  { name: 'AC', test: /\bac\b|a\/c|air ?con|cooling|not cold/i, problems: ['Not cooling', 'Leaking water', 'Making a noise', 'Needs cleaning'] },
  { name: 'Plumbing', test: /plumb|\bpipe|\btap\b|toilet|drain|sink|shower|water heater|\bleak/i, problems: ['Leaking', 'Blocked drain', 'No hot water', 'New fitting'] },
  { name: 'Electrical', test: /electric|\blights?\b|socket|switch|breaker|wiring|no power/i, problems: ['No power', 'Breaker keeps tripping', 'Light or socket', 'New fitting'] },
  { name: 'Painting', test: /paint|\bwalls?\b/i, problems: ['One room', 'Whole home', 'Wall repair'] },
  { name: 'Cleaning', test: /clean|maid|sofa|carpet/i, problems: ['Whole home', 'Sofa or carpet', 'Moving in or out'] },
];
const PROBLEM_WORDS = [
  [/not cool|not cold|warm air|hot air|isn.?t cool/i, 'Not cooling', ['AC']], [/leak|dripp|water (is )?coming/i, 'Leaking water', ['AC']], [/leak|dripp/i, 'Leaking', ['Plumbing']],
  [/nois|loud|rattl/i, 'Making a noise', ['AC']], [/clean/i, 'Needs cleaning', ['AC']], [/block|clog/i, 'Blocked drain', ['Plumbing']], [/no hot water|heater/i, 'No hot water', ['Plumbing']],
  [/no power|no electric/i, 'No power', ['Electrical']], [/trip/i, 'Breaker keeps tripping', ['Electrical']], [/light|socket|switch/i, 'Light or socket', ['Electrical']], [/sofa|carpet/i, 'Sofa or carpet', ['Cleaning']],
];
const ORDER = ['trade', 'problem', 'area', 'time', 'name'];
const TIMES = ['As soon as possible', 'Tomorrow morning', 'Tomorrow evening', 'Another day'];
const DANGER = /\bfire\b|smoke|\bspark|electric shock|got a shock|smell(s|ing)? (of )?(gas|burning)|gas (leak|smell)|burning smell/i;
const DANGER_ADVICE = 'This sounds dangerous. If anyone is at risk, leave the place and call 997 for fire (Civil Defence), 998 for an ambulance or 999 for the police. I marked this job as urgent.';
const clip = (s, n = 120) => s.replace(/\s+/g, ' ').trim().slice(0, n);
const has = (text, word) => new RegExp('\\b' + word.replace(/[^\w ]/g, '') + '\\b', 'i').test(text);

function readTime(t) {
  if (/as soon as|asap|right now|\bnow\b|urgent|immediately/i.test(t)) return 'As soon as possible';
  const day = (t.match(/\b(today|tonight|tomorrow|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i) || [])[1], part = (t.match(/\b(morning|afternoon|evening|night)\b/i) || [])[1], at = (t.match(/\b(1[0-2]|[1-9])(:[0-5]\d)? ?(am|pm)\b/i) || [])[0];
  if (!day && !at) return null;
  const s = [day, part, at && 'at ' + at.toLowerCase()].filter(Boolean).join(' ').toLowerCase();
  return s[0].toUpperCase() + s.slice(1).replace(/\b(mon|tues|wednes|thurs|fri|satur|sun)day\b/g, (d) => d[0].toUpperCase() + d.slice(1));
}
function readArea(t, c) { const a = c.areas.find((x) => has(t, x)), city = c.cities.find((x) => has(t, x)); return a && city ? `${a}, ${city}` : a || city || null; }

function createAssistant(config = CONFIG) {
  let job, step, ended;
  const ask = () => {
    step = ORDER.find((k) => !job[k]) || null;
    if (step === 'trade') return { say: ['What do you need help with?'], options: TRADES.map((t) => t.name) };
    if (step === 'problem') return { say: [`What is the problem? You can also describe it.`], options: TRADES.find((t) => t.name === job.trade)?.problems || [] };
    if (step === 'area') return { say: ['Which area are you in?'], options: config.cities };
    if (step === 'time') return { say: ['When should someone come?'], options: TIMES };
    if (step === 'name') return { say: ['What name should we put on the job?'], options: [] };
    ended = true;
    return { say: [`Thank you, ${job.name}. Your job card is ready.`, 'Send it on WhatsApp and the team will confirm the time and the price.'], options: ['Start again'] };
  };
  const wrap = (first, next) => ({ say: [...first, ...next.say], options: next.options, job: { ...job, questions: [...job.questions] }, done: ended });
  const start = () => { job = { trade: null, problem: null, area: null, time: null, name: null, urgent: false, questions: [] }; ended = false; return wrap([`Hello, this is ${config.company}. The team is not free right now, but I can take your job.`], ask()); };

  function send(raw) {
    const t = clip(raw, 300); if (!t) return wrap([], ask());
    if (/^start again$/i.test(t)) return start();
    if (ended) { const bad = DANGER.test(t); if (bad) job.urgent = true; job.questions.push(clip(t)); return wrap([bad ? DANGER_ADVICE : 'I added that to your job card.'], { say: [], options: ['Start again'] }); }
    const said = []; let used = false;
    const danger = DANGER.test(t);
    if (danger) { job.urgent = true; used = true; job.questions.push(clip(t)); said.push(DANGER_ADVICE); }
    // questions first, so "how much?" is never saved as an answer
    if (/how much|price|cost|\bcharge|\brates?\b/i.test(t)) { used = true; const tr = TRADES.find((x) => x.test.test(t))?.name || job.trade, p = config.prices[tr]; said.push(!tr ? 'The price depends on the job. The team confirms it before any work starts.' : p ? `${tr} work starts from AED ${p}. The team confirms the full price before any work starts.` : `${tr} is priced after a visit. The team confirms it before any work starts.`); }
    if (/opening|\bhours\b|are you open|what time do you|when do you (open|close)/i.test(t)) { used = true; said.push(config.hours); }
    if (/(which|what) areas|do you (cover|come to|work in|serve)/i.test(t)) { used = true; const a = readArea(t, config); said.push(a ? `Yes, we cover ${a}.` : `We cover ${config.cities.slice(0, -1).join(', ')} and ${config.cities.slice(-1)}. The team confirms the exact area.`); }
    if (/(talk|speak) to|real person|\bhuman\b|call me/i.test(t)) { used = true; job.questions.push('Wants to speak to a person'); said.push('I will ask someone to contact you. A few details will help them.'); }
    const asked = used; // a question or a danger is never saved as an answer
    // then pick up every detail in the message
    const before = JSON.stringify(job), wanted = step;
    if (!job.trade) { const tr = TRADES.find((x) => x.test.test(t)); if (tr) job.trade = tr.name; }
    if (job.trade && !job.problem) { const p = PROBLEM_WORDS.find(([r, , on]) => on.includes(job.trade) && r.test(t)); if (p) job.problem = p[1]; }
    if (!job.area) job.area = readArea(t, config);
    if (!job.time) job.time = readTime(t);
    const found = JSON.stringify(job) !== before;
    if (!asked && !job[wanted]) { // the answer did not match a known word: keep the customer's own words
      if (wanted === 'trade' && !found && !used) { job.questions.push(clip(t)); said.push('I am not sure about that one, so I noted it for the team.'); }
      if (wanted === 'problem' && !found) job.problem = clip(t);
      if (wanted === 'area' && !found) { job.area = clip(t, 60); said.push(`I noted ${job.area}. The team will confirm they cover it.`); }
      if (wanted === 'time' && !found) job.time = clip(t, 60);
      if (wanted === 'name' && !used) job.name = clip(t.replace(/^(my name is|i am|i'm|it's|this is)\s+/i, ''), 40);
    }
    return wrap(said, ask());
  }
  return { start, send };
}

function jobMessage(job) {
  return ['New job request', job.urgent && 'URGENT: customer described a danger', job.trade && `Job: ${job.trade}${job.problem ? ', ' + job.problem.toLowerCase() : ''}`, job.area && `Area: ${job.area}`, job.time && `When: ${job.time}`, job.name && `Name: ${job.name}`, job.questions.length && `Also: ${job.questions.join('; ')}`].filter(Boolean).join('\n');
}

if (typeof module !== 'undefined') module.exports = { CONFIG, createAssistant, jobMessage, readTime };
