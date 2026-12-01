const lookup = new Map(units.map(unit => [unit[0], unit]));
const node = id => document.getElementById(id);
const key = 'yu-fung-shortlist-v1';
const blocks = ['全部', 'A', 'B', 'C', 'D'];
const labels = ['較細', '中型', '較大'];
const pageSize = 20;
let order = [];
let block = '全部';
let view = 'browse';
let page = 1;

try {
  const previous = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(previous)) order = [...new Set(previous.filter(id => lookup.has(id)))];
} catch {
  node('notice').textContent = '未能讀取上次儲存的心水次序。';
}

function save(message) {
  try {
    localStorage.setItem(key, JSON.stringify(order));
    node('notice').textContent = message;
  } catch {
    node('notice').textContent = '未能儲存次序，重新開啟網頁後可能會遺失。';
  }
  render();
}

for (const item of blocks) {
  const count = item === '全部' ? units.length : units.filter(([id]) => id.startsWith(item)).length;
  const button = document.createElement('button');
  button.dataset.block = item;
  button.innerHTML = `${item === '全部' ? item : item + '座'}<small>${count}</small>`;
  button.addEventListener('click', () => {
    block = item;
    page = 1;
    render();
  });
  node('blocks').append(button);
}

function unitRow([id, floor, door, band]) {
  const [min, max] = areaBands[id[0]][band].map(m => Math.round(m * 10.7639104));
  const rank = order.indexOf(id) + 1;
  const rankField = rank ? `<input class="rank" type="number" min="1" max="${order.length}" step="1" inputmode="numeric" aria-label="${id} 的優先次序" data-rank="${id}" value="${rank}">` : '';
  const action = !rank ? `<button class="action" data-add="${id}" aria-label="加入 ${id} 至心水次序">加入</button>`
    : `<button class="action" data-remove="${id}" aria-label="移除 ${id}">移除</button>`;
  return `<tr><td><span class="unit">${id}</span><small>${floor}樓 · ${door}室</small></td>
    <td><span class="band">${labels[band]}</span><small>約 ${min === max ? min : min + '–' + max} 呎</small></td>
    <td>${rankField}${action}</td></tr>`;
}

function render() {
  const savedView = view === 'shortlist';
  const search = node('search').value.toUpperCase().replace(/[\s-]/g, '');
  const size = node('size').value;
  const minimum = Number(node('floor').value);
  const results = savedView ? order.map(id => lookup.get(id))
    : units.filter(([id, floor, , band]) => (block === '全部' || id.startsWith(block))
      && id.includes(search) && floor >= minimum
      && (size === '' || band === Number(size)));
  const pages = Math.max(1, Math.ceil(results.length / pageSize));
  page = Math.min(page, pages);
  const start = (page - 1) * pageSize;
  node('browse').setAttribute('aria-pressed', String(!savedView));
  node('shortlist').setAttribute('aria-pressed', String(savedView));
  for (const button of node('blocks').children) button.setAttribute('aria-pressed', String(button.dataset.block === block));
  node('savedCount').textContent = order.length;
  node('filters').hidden = savedView;
  node('summary').textContent = savedView ? `${results.length} 個心水單位` : `${results.length} 個符合條件的單位`;
  node('hint').textContent = order.length ? '輸入新名次即可調整，1 為最優先' : '按「加入」建立心水次序';
  node('rows').innerHTML = results.slice(start, start + pageSize).map(unitRow).join('')
    || `<tr><td class="empty" colspan="3">${savedView ? '心水清單暫時未有單位' : '未有符合條件的單位'}</td></tr>`;
  node('pager').hidden = pages === 1;
  node('prev').disabled = page === 1;
  node('next').disabled = page === pages;
  node('page').textContent = `第 ${page} / ${pages} 頁`;
}

for (const id of ['browse', 'shortlist']) node(id).addEventListener('click', () => {
  view = id;
  page = 1;
  render();
});
for (const id of ['search', 'size', 'floor']) node(id).addEventListener('input', () => {
  page = 1;
  render();
});
node('prev').addEventListener('click', () => { page--; render(); });
node('next').addEventListener('click', () => { page++; render(); });
node('rows').addEventListener('click', event => {
  const {add, remove} = event.target.dataset;
  if (add) {
    order.push(add);
    save(`已加入 ${add}。`);
    node('rows').querySelector(`[data-rank="${add}"]`)?.focus();
  }
  if (remove) {
    order = order.filter(id => id !== remove);
    save(`已移除 ${remove}。`);
    (node('rows').querySelector(`[data-add="${remove}"]`) || node('shortlist')).focus();
  }
});
node('rows').addEventListener('change', event => {
  const id = event.target.dataset.rank;
  if (!id) return;
  const rank = event.target.valueAsNumber;
  if (!Number.isInteger(rank) || rank < 1 || rank > order.length) {
    event.target.value = order.indexOf(id) + 1;
    node('notice').textContent = `請輸入 1 至 ${order.length} 的整數名次。`;
    return;
  }
  order.splice(order.indexOf(id), 1);
  order.splice(rank - 1, 0, id);
  if (view === 'shortlist') page = Math.ceil(rank / pageSize);
  save(`已把 ${id} 移至第 ${rank} 位。`);
});
node('rows').addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.target.dataset.rank) {
    event.preventDefault();
    event.target.blur();
  }
});
render();
