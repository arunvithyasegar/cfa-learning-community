const subjects = [
  ['Ethics & Professional Standards','Build the judgement and professional mindset expected of every CFA charterholder.','10 lessons','E'],
  ['Quantitative Methods','Make better investment decisions with the numbers behind the market.','12 lessons','Q'],
  ['Economics','Understand the forces that shape economies, markets, and investment outcomes.','9 lessons','Ec'],
  ['Financial Statement Analysis','Read the story behind the statements and evaluate business quality.','14 lessons','F'],
  ['Corporate Issuers','Connect capital decisions, governance, and value creation.','8 lessons','C'],
  ['Equity Investments','Learn the tools used to value and compare companies.','11 lessons','Eq'],
  ['Fixed Income','Understand bonds, yields, credit, and the mechanics of debt markets.','10 lessons','FI'],
  ['Derivatives','Build a working intuition for forwards, futures, options, and swaps.','7 lessons','D'],
  ['Alternative Investments','Explore private capital, real assets, and hedge-fund strategies.','8 lessons','AI'],
  ['Portfolio Construction','Bring it together: risk, return, allocation, and investor objectives.','13 lessons','PC']
];

const grid = document.querySelector('#curriculumGrid');
grid.innerHTML = subjects.map(([title, description, lessons, icon]) => {
  const wrapper = title.startsWith('Ethics') ? 'a' : 'article';
  const href = wrapper === 'a' ? ' href="ethics.html"' : '';
  return `<${wrapper} class="curriculum-card"${href}><div class="subject-icon">${icon}</div><h3>${title}</h3><p>${description}</p><div class="card-meta"><span>${lessons}</span><span>${wrapper === 'a' ? 'Open course →' : 'Start →'}</span></div></${wrapper}>`;
}).join('');

const toast = document.querySelector('#toast');
function notify(message) { toast.textContent = message; toast.classList.add('show'); window.clearTimeout(notify.timer); notify.timer = window.setTimeout(() => toast.classList.remove('show'), 2800); }
document.querySelectorAll('#startButton,#heroStart').forEach(button => button.addEventListener('click', () => { document.querySelector('#curriculum').scrollIntoView({ behavior: 'smooth' }); notify('Your Level I study path is ready.'); }));
document.querySelector('#communityButton').addEventListener('click', () => notify('Community registration is coming next — the study circles are being prepared.'));
document.querySelectorAll('.curriculum-card').forEach(card => card.addEventListener('click', () => notify(`${card.querySelector('h3').textContent} will be part of your study path.`)));
