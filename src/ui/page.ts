export const PAGE = /* html */ `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark">
<title>ホシノワ工房 社内ポータル | 社内文書 AI チャットボット(RAG)</title>
<link rel="preload" as="image" href="img/hero.webp" type="image/webp">
<style>
  :root { --bg:#f5f5f7; --card:#fff; --ink:#1d1d1f; --sub:#6e6e73; --accent:#0a5cff; --accent-ink:#fff; --line:#e5e5ea; --ok:#117a4d; --okbg:#e6f6ee; --warn:#b54708; --warnbg:#fff4e5; --glass:rgba(255,255,255,.72); --shadow:0 8px 30px rgba(0,0,0,.08); }
  :root[data-theme=dark] { --bg:#0b0b0d; --card:#17171a; --ink:#f5f5f7; --sub:#98989f; --accent:#4c8dff; --accent-ink:#fff; --line:#2a2a2e; --ok:#5fd39b; --okbg:#10291e; --warn:#f5a45a; --warnbg:#2c1e0e; --glass:rgba(20,20,22,.72); --shadow:0 8px 30px rgba(0,0,0,.5); }
  * { box-sizing:border-box; }
  html { scroll-behavior:smooth; }
  body { margin:0; font-family:-apple-system,"Hiragino Sans","Noto Sans JP",sans-serif; background:var(--bg); color:var(--ink); transition:background .3s,color .3s; -webkit-font-smoothing:antialiased; }
  nav { position:fixed; top:0; left:0; right:0; z-index:20; display:flex; align-items:center; gap:12px; padding:10px 20px; background:var(--glass); backdrop-filter:saturate(180%) blur(18px); -webkit-backdrop-filter:saturate(180%) blur(18px); border-bottom:1px solid var(--line); }
  nav b { font-size:15px; letter-spacing:.02em; }
  nav .meta { color:var(--sub); font-size:12px; flex:1; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  nav button { background:transparent; border:1px solid var(--line); color:var(--ink); width:36px; height:36px; border-radius:50%; cursor:pointer; font-size:16px; transition:transform .2s; }
  nav button:hover { transform:rotate(20deg) scale(1.08); }
  .hero { position:relative; min-height:78vh; display:flex; align-items:flex-end; color:#fff; overflow:hidden; background:#1a1208; }
  .hero img { position:absolute; inset:-8% 0; width:100%; height:116%; object-fit:cover; will-change:transform; }
  .hero::after { content:""; position:absolute; inset:0; background:linear-gradient(180deg,rgba(10,8,5,.35) 0%,rgba(10,8,5,.15) 35%,rgba(10,8,5,.82) 100%); }
  .hero .in { position:relative; z-index:1; max-width:1040px; width:100%; margin:0 auto; padding:120px 20px 44px; }
  .hero small { letter-spacing:.2em; font-size:12px; opacity:.85; text-transform:uppercase; }
  .hero h1 { font-size:clamp(34px,7vw,72px); line-height:1.08; margin:10px 0 14px; font-weight:800; letter-spacing:-.02em; }
  .hero p { font-size:clamp(15px,2vw,19px); max-width:640px; opacity:.92; margin:0 0 24px; line-height:1.7; }
  .cta { display:inline-block; background:#fff; color:#111; text-decoration:none; padding:13px 26px; border-radius:999px; font-weight:700; transition:transform .2s,box-shadow .2s; }
  .cta:hover { transform:translateY(-2px); box-shadow:0 10px 30px rgba(0,0,0,.35); }
  main { max-width:1040px; margin:0 auto; padding:0 16px 40px; }
  section { padding-top:56px; }
  h2.t { font-size:clamp(24px,4vw,38px); letter-spacing:-.01em; margin:0 0 6px; }
  .lead { color:var(--sub); margin:0 0 22px; }
  .faq { display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); gap:14px; }
  .tile { position:relative; border-radius:20px; overflow:hidden; min-height:230px; color:#fff; box-shadow:var(--shadow); display:flex; flex-direction:column; justify-content:flex-end; transition:transform .35s cubic-bezier(.2,.8,.2,1); }
  .tile:hover { transform:translateY(-4px) scale(1.01); }
  .tile img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; transition:transform .8s; }
  .tile:hover img { transform:scale(1.06); }
  .tile::after { content:""; position:absolute; inset:0; background:linear-gradient(180deg,rgba(0,0,0,.05) 20%,rgba(0,0,0,.8)); }
  .tile .body { position:relative; z-index:1; padding:16px; }
  .tile h3 { margin:0 0 10px; font-size:18px; }
  .chip { display:block; width:100%; text-align:left; background:rgba(255,255,255,.16); border:1px solid rgba(255,255,255,.3); color:#fff; backdrop-filter:blur(8px); -webkit-backdrop-filter:blur(8px); border-radius:12px; padding:8px 12px; font-size:13px; margin-top:6px; cursor:pointer; transition:background .2s,transform .2s; font-family:inherit; }
  .chip:hover { background:rgba(255,255,255,.34); transform:translateX(3px); }
  #chat { scroll-margin-top:70px; }
  .panel { background:var(--card); border:1px solid var(--line); border-radius:24px; box-shadow:var(--shadow); padding:18px; }
  #log { display:flex; flex-direction:column; gap:16px; min-height:220px; max-height:68vh; overflow-y:auto; padding:4px; }
  .empty { color:var(--sub); text-align:center; margin:auto; padding:40px 10px; font-size:14px; }
  .msg { animation:rise .45s cubic-bezier(.2,.8,.2,1) both; }
  @keyframes rise { from { opacity:0; transform:translateY(14px) scale(.98); } to { opacity:1; transform:none; } }
  .q { align-self:flex-end; background:var(--accent); color:var(--accent-ink); padding:10px 16px; border-radius:20px 20px 4px 20px; max-width:82%; white-space:pre-wrap; line-height:1.6; }
  .a { align-self:flex-start; max-width:100%; width:100%; background:var(--bg); border:1px solid var(--line); border-radius:20px 20px 20px 4px; padding:14px 16px; }
  .a .text { white-space:pre-wrap; line-height:1.85; }
  .a .text.cursor::after { content:""; display:inline-block; width:2px; height:1.1em; background:var(--accent); vertical-align:text-bottom; margin-left:2px; animation:blink 1s steps(2) infinite; }
  @keyframes blink { 50% { opacity:0; } }
  .think { display:flex; align-items:center; gap:10px; color:var(--sub); font-size:14px; }
  .dots i { display:inline-block; width:7px; height:7px; border-radius:50%; background:var(--accent); margin-right:4px; animation:bounce 1.2s infinite ease-in-out; }
  .dots i:nth-child(2) { animation-delay:.15s; } .dots i:nth-child(3) { animation-delay:.3s; }
  @keyframes bounce { 0%,80%,100% { transform:scale(.5); opacity:.4; } 40% { transform:scale(1); opacity:1; } }
  .badge { display:inline-block; font-size:11px; padding:3px 10px; border-radius:999px; margin-bottom:8px; animation:rise .4s both; }
  .badge.ok { background:var(--okbg); color:var(--ok); } .badge.none { background:var(--warnbg); color:var(--warn); }
  .sources { margin-top:14px; border-top:1px dashed var(--line); padding-top:10px; }
  .sources h3 { font-size:12px; color:var(--sub); margin:0 0 8px; font-weight:600; }
  .cards { display:grid; grid-template-columns:repeat(auto-fill,minmax(250px,1fr)); gap:10px; align-items:start; }
  details.src { border:1px solid var(--line); border-radius:14px; background:var(--card); overflow:hidden; animation:rise .45s both; transition:box-shadow .2s,border-color .2s; }
  details.src:hover { box-shadow:var(--shadow); border-color:var(--accent); }
  details.src summary { cursor:pointer; padding:10px 12px; font-size:13px; list-style:none; display:grid; grid-template-columns:auto 1fr; gap:2px 10px; align-items:center; }
  details.src summary::-webkit-details-marker { display:none; }
  .no { grid-row:span 2; width:26px; height:26px; border-radius:8px; background:var(--accent); color:var(--accent-ink); display:grid; place-items:center; font-size:12px; font-weight:700; }
  .ttl { font-weight:600; } .sec { color:var(--sub); font-size:12px; }
  .bar { grid-column:1 / -1; height:4px; background:var(--line); border-radius:4px; margin-top:6px; overflow:hidden; }
  .bar span { display:block; height:100%; background:var(--accent); border-radius:4px; }
  .warnnote { grid-column:1 / -1; font-size:11px; color:var(--warn); }
  details.src .ex { margin:0; padding:10px 14px 12px; font-size:13px; white-space:pre-wrap; line-height:1.7; border-top:1px solid var(--line); background:var(--bg); animation:rise .3s both; }
  form { display:flex; gap:8px; margin-top:14px; }
  input[type=text] { flex:1; padding:14px 18px; border:1px solid var(--line); border-radius:999px; font-size:16px; background:var(--bg); color:var(--ink); outline:none; transition:border-color .2s,box-shadow .2s; font-family:inherit; }
  input[type=text]:focus { border-color:var(--accent); box-shadow:0 0 0 4px color-mix(in srgb,var(--accent) 22%,transparent); }
  #send { background:var(--accent); color:var(--accent-ink); border:0; border-radius:999px; padding:0 26px; font-size:15px; font-weight:700; cursor:pointer; transition:transform .2s,opacity .2s; font-family:inherit; }
  #send:hover:not(:disabled) { transform:scale(1.05); } #send:disabled { opacity:.5; cursor:default; }
  .docs { display:flex; flex-wrap:wrap; gap:8px; padding:0; margin:0; list-style:none; }
  .docs li { background:var(--card); border:1px solid var(--line); border-radius:999px; padding:6px 14px; font-size:13px; }
  footer { max-width:1040px; margin:0 auto; padding:10px 20px 60px; color:var(--sub); font-size:12px; line-height:1.8; }
  .reveal { opacity:0; transform:translateY(28px); transition:opacity .8s cubic-bezier(.2,.8,.2,1),transform .8s cubic-bezier(.2,.8,.2,1); }
  .reveal.on { opacity:1; transform:none; }
  @media (prefers-reduced-motion: reduce) {
    *,*::before,*::after { animation:none !important; transition:none !important; scroll-behavior:auto !important; }
    .reveal { opacity:1; transform:none; }
  }
</style>
</head>
<body>
<nav><b>ホシノワ工房 社内ポータル</b><span class="meta" id="meta">読み込み中…</span><button id="theme" type="button" aria-label="ダーク/ライトの切り替え">◐</button></nav>
<header class="hero">
  <img src="img/hero.webp" alt="窓から光が入る木工房の作業台と工具" width="1600" height="1067" fetchpriority="high" id="heroimg">
  <div class="in">
    <small>Hoshinowa Kobo · Internal Portal</small>
    <h1>知りたいことを、<br>社内文書から答えます。</h1>
    <p>就業規則・経費精算・製品マニュアルなど、登録された文書だけを根拠に回答。どの文書のどこを読んだのか、出典つきでお見せします。</p>
    <a class="cta" href="#chat">質問してみる</a>
  </div>
</header>
<main>
  <section class="reveal" id="faq">
    <h2 class="t">よくある質問</h2>
    <p class="lead">押すと、そのまま質問します。</p>
    <div class="faq" id="faqgrid"></div>
  </section>
  <section class="reveal" id="chat">
    <h2 class="t">チャットで質問する</h2>
    <p class="lead">文書に書かれていないことは「根拠なし」として答えを控えます。</p>
    <div class="panel">
      <div id="log" aria-live="polite"><div class="empty" id="empty">上の「よくある質問」か、下の入力欄から質問してください。</div></div>
      <form id="form">
        <input type="text" id="input" placeholder="質問を入力(例: 在宅勤務は週に何日まで?)" maxlength="500" autocomplete="off" required>
        <button id="send" type="submit">送信</button>
      </form>
    </div>
  </section>
  <section class="reveal">
    <h2 class="t">登録されている文書</h2>
    <p class="lead">架空の会社「ホシノワ工房株式会社」のサンプル文書です。</p>
    <ul class="docs" id="docs"></ul>
  </section>
</main>
<footer>写真: Unsplash(Job Vermeulen / Daniel Khilchenko / Minh Đức / Deliberate Directions、Unsplash License)。詳細はリポジトリの CREDITS.md。会社・文書・人物はすべて架空です。</footer>
<script>
const GROUPS = [
  { title: '働き方・休暇', img: 'img/office.webp', alt: '明るい事務所の机', qs: ['在宅勤務は週に何日までできますか?', '有給休暇は入社後いつから使えますか?'] },
  { title: '経費・精算', img: 'img/tools.webp', alt: '壁に整然と並んだ木工の工具', qs: ['出張の宿泊費の上限は?', '経費精算はいつまでに申請しますか?'] },
  { title: '製品サポート', img: 'img/bench.webp', alt: '木工の作業台に並ぶ道具', qs: ['加湿器のE4エラーの意味は?', '会社の社長の名前は?'] },
];
const $ = (id) => document.getElementById(id);
const log = $('log'), input = $('input'), send = $('send');
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

// ダーク/ライト
const root = document.documentElement;
const saved = localStorage.getItem('theme');
root.dataset.theme = saved || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
$('theme').onclick = () => { root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark'; localStorage.setItem('theme', root.dataset.theme); };

fetch('api/health').then(r => r.json()).then(h => { $('meta').textContent = 'LLM: ' + h.llm + ' / 埋め込み: ' + h.embedder; });
fetch('api/docs').then(r => r.json()).then(d => { for (const x of d.docs) $('docs').append(el('li', '', x.title)); });

for (const g of GROUPS) {
  const t = el('div', 'tile'); const im = document.createElement('img');
  im.src = g.img; im.alt = g.alt; im.loading = 'lazy'; im.width = 1200; im.height = 800; t.append(im);
  const b = el('div', 'body'); b.append(el('h3', '', g.title));
  for (const s of g.qs) { const c = el('button', 'chip', s); c.type = 'button'; c.onclick = () => { ask(s); $('chat').scrollIntoView({ behavior: 'smooth' }); }; b.append(c); }
  t.append(b); $('faqgrid').append(t);
}

// スクロールに合わせたフェードイン・ヒーローの視差
const io = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } }, { threshold: .12 });
document.querySelectorAll('.reveal').forEach(n => io.observe(n));
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reduce) addEventListener('scroll', () => { const y = Math.min(scrollY, 900); $('heroimg').style.transform = 'translateY(' + (y * 0.25) + 'px)'; }, { passive: true });

$('form').onsubmit = (e) => { e.preventDefault(); const q = input.value.trim(); if (q) ask(q); };

// 回答の文字を少しずつ流す(届いた分を溜めて、1フレームごとに数文字ずつ出す)
function typer(node) {
  let queue = '', timer = 0, idle;
  const tick = () => {
    if (queue) { const n = reduce ? queue.length : Math.max(1, Math.ceil(queue.length / 25)); node.textContent += queue.slice(0, n); queue = queue.slice(n); log.scrollTop = log.scrollHeight; timer = requestAnimationFrame(tick); }
    else { timer = 0; if (idle) { idle(); idle = null; } }
  };
  return {
    push(s) { queue += s; if (!timer) timer = requestAnimationFrame(tick); },
    drain() { return new Promise((res) => { if (!queue && !timer) res(); else idle = res; }); },
  };
}

async function ask(question) {
  if (send.disabled) return;
  input.value = ''; send.disabled = true;
  const empty = $('empty'); if (empty) empty.remove();
  log.append(el('div', 'q msg', question));
  const box = el('div', 'a msg'); const badge = el('div', 'badge'); badge.hidden = true;
  const think = el('div', 'think'); const dots = el('span', 'dots'); dots.append(el('i'), el('i'), el('i'));
  think.append(dots, el('span', '', '文書を検索して、回答を考えています…'));
  const text = el('div', 'text cursor'); const srcBox = el('div', 'sources'); srcBox.hidden = true;
  box.append(badge, think, text, srcBox); log.append(box);
  log.scrollTop = log.scrollHeight;
  const ty = typer(text);
  const ui = { badge, text, srcBox, think, ty };
  try {
    const res = await fetch('api/chat', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ question }) });
    if (!res.ok || !res.body) { const j = await res.json().catch(() => null); throw new Error((j && j.error) || ('サーバーエラー ' + res.status)); }
    const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = '';
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      buf += dec.decode(value, { stream: true });
      let i;
      while ((i = buf.indexOf('\\n\\n')) >= 0) {
        const block = buf.slice(0, i); buf = buf.slice(i + 2);
        const line = block.split('\\n').find(l => l.startsWith('data:')); if (!line) continue;
        handle(JSON.parse(line.slice(5).trim()), ui);
      }
    }
  } catch (err) { ty.push('\\n(エラー: ' + err.message + ')'); }
  think.remove();
  await ty.drain();
  text.classList.remove('cursor'); send.disabled = false; input.focus({ preventScroll: true });
}

function handle(ev, ui) {
  if (ev.type === 'sources') {
    if (ev.sources.length) {
      ui.srcBox.hidden = false; ui.srcBox.append(el('h3', '', '出典(' + ev.sources.length + ' 件)・開くと該当箇所'));
      const cards = el('div', 'cards'); ui.srcBox.append(cards);
      ev.sources.forEach((s, k) => {
        const d = el('details', 'src'); d.style.animationDelay = (k * 90) + 'ms';
        const sm = el('summary'); sm.append(el('span', 'no', String(s.n)));
        sm.append(el('span', 'ttl', s.title), el('span', 'sec', s.section + ' ・類似度 ' + s.score.toFixed(2)));
        const bar = el('span', 'bar'); const f = el('span'); f.style.width = Math.max(4, Math.min(100, Math.round(s.score * 100))) + '%'; bar.append(f); sm.append(bar);
        if (s.suspicious) sm.append(el('span', 'warnnote', '⚠ 命令らしき文を除去しました'));
        d.append(sm, el('pre', 'ex', s.excerpt)); cards.append(d);
      });
    }
  } else if (ev.type === 'token') { ui.think.remove(); ui.ty.push(ev.text); }
  else if (ev.type === 'done') {
    ui.badge.hidden = false;
    ui.badge.className = 'badge ' + (ev.grounded ? 'ok' : 'none');
    ui.badge.textContent = ev.grounded ? '文書に基づく回答' : '根拠なし(回答を控えました)';
  } else if (ev.type === 'error') { ui.ty.push('\\n(エラー: ' + ev.message + ')'); }
}
</script>
</body>
</html>`
