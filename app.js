const KEY = "rekishi-v1";
let S = {};
try { S = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { S = {}; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const $ = s => document.querySelector(s);
const main = $("#main");
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
const uname = id => UNITS.find(u => u.id === id).name;
const mastered = u => Q.filter(x => (!u || x.u === u) && S[x.q] && S[x.q].last === true).length;

let quiz = null, cur = "home";

function nav(v) {
  cur = v;
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  quiz = null;
  ({ home: home, mix: () => startQuiz(shuf(Q).slice(0, 20), "総合テスト"), review: review, sort: sortStart, tl: () => timeline("all"), stats: stats }[v])();
  window.scrollTo(0, 0);
}
document.querySelectorAll("nav button").forEach(b => b.onclick = () => nav(b.dataset.v));

function home() {
  main.innerHTML = `<h2>単元を選んで学習</h2>
  <p style="color:var(--sub)">全${Q.length}問（4択）。習得済み：${mastered()}問　／　まちがえた問題は「まちがい復習」でやり直せます。</p>
  <div class="grid">${UNITS.map(u => {
    const n = Q.filter(x => x.u === u.id).length, m = mastered(u.id);
    return `<div class="card"><h3>${u.icon} ${u.name}</h3><p>${u.sub}</p>
    <div class="bar"><i style="width:${m / n * 100}%"></i></div>
    <p style="margin:0 0 10px">習得 ${m} / ${n}問</p>
    <button class="btn" onclick="unitQuiz('${u.id}',10)">10問</button>
    <button class="btn alt" onclick="unitQuiz('${u.id}',0)">全問</button>
    <button class="btn alt" onclick="timeline('${u.id}')">年表</button></div>`;
  }).join("")}</div>`;
}
function unitQuiz(u, n) {
  // 未習得を優先して出題
  let pool = shuf(Q.filter(x => x.u === u));
  pool.sort((a, b) => (S[a.q] && S[a.q].last === true) - (S[b.q] && S[b.q].last === true));
  if (n) pool = shuf(pool.slice(0, n));
  startQuiz(pool, uname(u));
}
function review() {
  const l = Q.filter(x => S[x.q] && S[x.q].last === false);
  if (!l.length) { main.innerHTML = `<h2>まちがい復習</h2><div class="card">まちがえて残っている問題はありません。すばらしい！ 🎉</div>`; return; }
  startQuiz(shuf(l), "まちがい復習");
}

function startQuiz(list, title) {
  quiz = { list, title, i: 0, ok: 0, ng: [] };
  renderQ();
}
function renderQ() {
  const x = quiz.list[quiz.i];
  quiz.opts = shuf([x.a, ...x.w]);
  quiz.done = false;
  main.innerHTML = `<h2>${esc(quiz.title)}　<span style="font-size:14px;color:var(--sub)">${quiz.i + 1} / ${quiz.list.length}　（${uname(x.u)}）</span></h2>
  <div class="bar"><i style="width:${quiz.i / quiz.list.length * 100}%"></i></div>
  <div class="q">${esc(x.q)}</div>
  ${quiz.opts.map((o, i) => `<button class="choice" data-i="${i}"><kbd>${i + 1}</kbd>${esc(o)}</button>`).join("")}
  <div id="fb"></div>`;
  main.querySelectorAll(".choice").forEach(b => b.onclick = () => answer(+b.dataset.i));
}
function answer(i) {
  if (quiz.done) return;
  quiz.done = true;
  const x = quiz.list[quiz.i], ok = quiz.opts[i] === x.a;
  const r = S[x.q] || (S[x.q] = { ok: 0, ng: 0 });
  if (ok) { r.ok++; quiz.ok++; } else { r.ng++; quiz.ng.push(x); }
  r.last = ok; save();
  main.querySelectorAll(".choice").forEach((b, k) => {
    b.disabled = true;
    if (quiz.opts[k] === x.a) b.classList.add("ok");
    else if (k === i) b.classList.add("ng");
  });
  const last = quiz.i + 1 >= quiz.list.length;
  $("#fb").innerHTML = `<div class="mark" style="color:var(${ok ? "--ok" : "--ng"})">${ok ? "⭕ 正解！" : "❌ 不正解　正解：" + esc(x.a)}</div>
  <div class="exp">${expHtml(x)}</div>
  <button class="btn" id="next">${last ? "結果を見る" : "次の問題へ"}（Enter）</button>`;
  $("#next").onclick = next;
}
function expHtml(x) {
  let h = x.x ? "" : `<div class="one">${esc(x.e)}</div>`;
  (x.x || "").split("\n").filter(Boolean).forEach(l => {
    const k = l.indexOf("｜");
    h += k > 0 ? `<div class="ln"><span class="lb">${esc(l.slice(0, k))}</span>${esc(l.slice(k + 1))}</div>` : `<div class="ln">${esc(l)}</div>`;
  });
  return h;
}
function next() {
  quiz.i++;
  quiz.i >= quiz.list.length ? result() : renderQ();
}
function result() {
  const n = quiz.list.length, p = Math.round(quiz.ok / n * 100);
  main.innerHTML = `<h2>${esc(quiz.title)}　結果</h2>
  <div class="card"><div class="big">${quiz.ok} / ${n}　(${p}%)</div>
  <p>${p === 100 ? "満点！完璧です 🎉" : p >= 80 ? "よくできました！" : p >= 60 ? "あと少し。まちがいを確認しよう。" : "解説を読んでもう一度挑戦しよう。"}</p>
  ${quiz.ng.length ? `<h3>まちがえた問題</h3>${quiz.ng.map(x => `<div class="wrong"><b>${esc(x.q)}</b><br>正解：${esc(x.a)}<br><span style="color:var(--sub)">${esc(x.e)}</span></div>`).join("")}` : ""}
  <p style="margin-top:16px">
  ${quiz.ng.length ? `<button class="btn" onclick="startQuiz(shuf(quiz.ng),'まちがい再挑戦')">まちがいだけ再挑戦</button>` : ""}
  <button class="btn alt" onclick="nav('home')">ホームへ</button></p></div>`;
}
document.addEventListener("keydown", e => {
  if (!quiz || !document.querySelector(".choice")) return;
  if (!quiz.done && "1234".includes(e.key) && e.key) answer(+e.key - 1);
  else if (quiz.done && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); next(); }
});

function timeline(u) {
  cur = "tl";
  document.querySelectorAll("nav button").forEach(b => b.classList.toggle("on", b.dataset.v === "tl"));
  const l = TL.filter(t => u === "all" || t[3] === u);
  main.innerHTML = `<h2>年表</h2><div class="chips">
  <span class="chip ${u === "all" ? "on" : ""}" onclick="timeline('all')">すべて</span>
  ${UNITS.map(x => `<span class="chip ${u === x.id ? "on" : ""}" onclick="timeline('${x.id}')">${x.name}</span>`).join("")}</div>
  <table class="tl">${l.map(t => `<tr><td>${t[1]}</td><td>${esc(t[2])}</td></tr>`).join("")}</table>`;
}

let sortSt = null;
function sortStart() {
  // 年が離れた5つの出来事を選ぶ
  let pick = [], pool = shuf(TL);
  for (const t of pool) { if (pick.every(p => Math.abs(p[0] - t[0]) >= 5)) pick.push(t); if (pick.length === 5) break; }
  sortSt = { items: shuf(pick), order: [], checked: false };
  sortRender();
}
function sortRender() {
  const s = sortSt;
  main.innerHTML = `<h2>年代並べ替え</h2><p style="color:var(--sub)">古い順にクリックしてください（もう一度押すと取り消し）。</p>
  ${s.items.map((t, i) => {
    const k = s.order.indexOf(i);
    return `<button class="choice sortitem ${k >= 0 ? "picked" : ""}" data-i="${i}" ${s.checked ? "disabled" : ""}><span class="n">${k >= 0 ? k + 1 : ""}</span><span>${esc(t[2])}${s.checked ? `　<b style="color:var(--main)">（${t[1]}）</b>` : ""}</span></button>`;
  }).join("")}
  <div id="fb">${s.checked ? "" : `<button class="btn" id="chk" ${s.order.length < 5 ? "disabled" : ""}>判定する</button><button class="btn alt" onclick="sortStart()">別の問題</button>`}</div>`;
  main.querySelectorAll(".choice").forEach(b => b.onclick = () => {
    const i = +b.dataset.i, k = s.order.indexOf(i);
    k >= 0 ? s.order.splice(k, 1) : s.order.push(i);
    sortRender();
  });
  const c = $("#chk");
  if (c) c.onclick = () => {
    const ans = s.items.map((t, i) => i).sort((a, b) => s.items[a][0] - s.items[b][0]);
    const ok = ans.every((v, k) => v === s.order[k]);
    s.checked = true; sortRender();
    $("#fb").innerHTML = `<div class="mark" style="color:var(${ok ? "--ok" : "--ng"})">${ok ? "⭕ 正解！" : "❌ 残念。正しい順番は年を確認しよう"}</div>
    <div class="exp">正しい順：${ans.map(i => esc(s.items[i][1] + " " + s.items[i][2])).join(" → ")}</div>
    <button class="btn" onclick="sortStart()">次の問題</button>`;
  };
}

function stats() {
  const tot = Object.values(S).reduce((a, r) => [a[0] + r.ok, a[1] + r.ng], [0, 0]);
  main.innerHTML = `<h2>成績</h2>
  <div class="card"><div class="big">${mastered()} / ${Q.length}問 習得</div>
  <p>これまでの正解 ${tot[0]}回 ／ 不正解 ${tot[1]}回${tot[0] + tot[1] ? "（正答率 " + Math.round(tot[0] / (tot[0] + tot[1]) * 100) + "%）" : ""}</p></div><br>
  <div class="grid">${UNITS.map(u => {
    const qs = Q.filter(x => x.u === u.id), m = mastered(u.id);
    const o = qs.reduce((a, x) => a + (S[x.q] ? S[x.q].ok : 0), 0), n = qs.reduce((a, x) => a + (S[x.q] ? S[x.q].ng : 0), 0);
    return `<div class="card"><h3>${u.icon} ${u.name}</h3><div class="bar"><i style="width:${m / qs.length * 100}%"></i></div>
    <p style="margin:0">習得 ${m}/${qs.length}問　正答率 ${o + n ? Math.round(o / (o + n) * 100) + "%" : "—"}</p></div>`;
  }).join("")}</div><br>
  <button class="btn alt" onclick="if(confirm('学習記録をすべて消します。よろしいですか？')){S={};save();stats();}">記録をリセット</button>`;
}

nav("home");
