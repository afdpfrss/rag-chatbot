export const PAGE = /* html */ `<!doctype html>
<html lang="ja">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>社内文書 AI チャットボット(RAG)</title>
<style>
  :root { --bg:#f5f6f8; --card:#fff; --ink:#1d2330; --sub:#667085; --accent:#2457d6; --line:#e3e6ec; --ok:#117a4d; --warn:#b54708; }
  * { box-sizing: border-box; }
  body { margin:0; font-family: -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif; background:var(--bg); color:var(--ink); }
  header { background:#fff; border-bottom:1px solid var(--line); padding:14px 20px; display:flex; gap:12px; align-items:baseline; flex-wrap:wrap; }
  header h1 { font-size:18px; margin:0; }
  header .meta { color:var(--sub); font-size:12px; }
  .layout { max-width:1040px; margin:0 auto; padding:16px; display:grid; grid-template-columns: 1fr 260px; gap:16px; }
  @media (max-width: 820px) { .layout { grid-template-columns: 1fr; } aside { order:2; } }
  #log { display:flex; flex-direction:column; gap:14px; min-height:360px; }
  .q { align-self:flex-end; background:var(--accent); color:#fff; padding:10px 14px; border-radius:14px 14px 2px 14px; max-width:80%; white-space:pre-wrap; }
  .a { background:var(--card); border:1px solid var(--line); border-radius:14px 14px 14px 2px; padding:14px 16px; }
  .a .text { white-space:pre-wrap; line-height:1.7; }
  .a .text.cursor::after { content:"▍"; color:var(--accent); animation: blink 1s steps(2) infinite; }
  @keyframes blink { 50% { opacity:0; } }
  .badge { display:inline-block; font-size:11px; padding:2px 8px; border-radius:999px; margin-bottom:8px; }
  .badge.ok { background:#e6f6ee; color:var(--ok); }
  .badge.none { background:#fff4e5; color:var(--warn); }
  .sources { margin-top:12px; border-top:1px dashed var(--line); padding-top:10px; }
  .sources h3 { font-size:12px; color:var(--sub); margin:0 0 6px; }
  details.src { border:1px solid var(--line); border-radius:8px; margin-bottom:6px; background:#fafbfc; }
  details.src summary { cursor:pointer; padding:7px 10px; font-size:13px; }
  details.src .score { color:var(--sub); font-size:11px; margin-left:6px; }
  details.src pre { margin:0; padding:8px 12px 10px; font:inherit; font-size:13px; white-space:pre-wrap; color:#344054; border-top:1px solid var(--line); }
  form { display:flex; gap:8px; margin-top:14px; position:sticky; bottom:0; background:var(--bg); padding:8px 0; }
  input[type=text] { flex:1; padding:12px 14px; border:1px solid var(--line); border-radius:10px; font-size:15px; }
  button { background:var(--accent); color:#fff; border:0; border-radius:10px; padding:0 20px; font-size:15px; cursor:pointer; }
  button:disabled { opacity:.5; cursor:default; }
  .chips { display:flex; flex-wrap:wrap; gap:8px; margin-bottom:6px; }
  .chip { background:#fff; border:1px solid var(--line); color:var(--ink); border-radius:999px; padding:6px 12px; font-size:13px; }
  aside { background:var(--card); border:1px solid var(--line); border-radius:12px; padding:14px; align-self:start; font-size:13px; }
  aside h2 { font-size:13px; margin:0 0 8px; }
  aside ul { margin:0; padding-left:18px; color:#344054; line-height:1.8; }
  aside p { color:var(--sub); font-size:12px; margin:10px 0 0; }
</style>
</head>
<body>
<header>
  <h1>社内文書 AI チャットボット(RAG)</h1>
  <span class="meta" id="meta">読み込み中…</span>
</header>
<div class="layout">
  <main>
    <div class="chips" id="chips"></div>
    <div id="log" aria-live="polite"></div>
    <form id="form">
      <input type="text" id="input" placeholder="質問を入力(例: 在宅勤務は週に何日まで?)" maxlength="500" autocomplete="off" required>
      <button id="send" type="submit">送信</button>
    </form>
  </main>
  <aside>
    <h2>登録されている文書</h2>
    <ul id="docs"></ul>
    <p>架空の会社「ホシノワ工房株式会社」のサンプル文書です。回答は、検索で見つかった文書だけを根拠にします。</p>
  </aside>
</div>
<script>
const SAMPLES = ['在宅勤務は週に何日までできますか?', '出張の宿泊費の上限は?', '加湿器のE4エラーの意味は?', '会社の社長の名前は?'];
const $ = (id) => document.getElementById(id);
const log = $('log'), input = $('input'), send = $('send');
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

fetch('api/health').then(r => r.json()).then(h => { $('meta').textContent = 'LLM: ' + h.llm + ' / 埋め込み: ' + h.embedder; });
fetch('api/docs').then(r => r.json()).then(d => { for (const x of d.docs) $('docs').append(el('li', '', x.title)); });
for (const s of SAMPLES) { const b = el('button', 'chip', s); b.type = 'button'; b.onclick = () => ask(s); $('chips').append(b); }

$('form').onsubmit = (e) => { e.preventDefault(); const q = input.value.trim(); if (q) ask(q); };

async function ask(question) {
  input.value = ''; send.disabled = true;
  log.append(el('div', 'q', question));
  const box = el('div', 'a'); const badge = el('div', 'badge'); badge.hidden = true;
  const text = el('div', 'text cursor'); const srcBox = el('div', 'sources'); srcBox.hidden = true;
  box.append(badge, text, srcBox); log.append(box);
  box.scrollIntoView({ block: 'end' });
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
        handle(JSON.parse(line.slice(5).trim()), { badge, text, srcBox });
      }
    }
  } catch (err) { text.textContent += '\\n(エラー: ' + err.message + ')'; }
  text.classList.remove('cursor'); send.disabled = false; input.focus();
}

function handle(ev, ui) {
  if (ev.type === 'sources') {
    if (ev.sources.length) {
      ui.srcBox.hidden = false; ui.srcBox.append(el('h3', '', '出典(' + ev.sources.length + ' 件)'));
      for (const s of ev.sources) {
        const d = el('details', 'src'); const sm = el('summary', '', '[' + s.n + '] ' + s.title + ' › ' + s.section);
        sm.append(el('span', 'score', '類似度 ' + s.score.toFixed(2)));
        if (s.suspicious) sm.append(el('span', 'score', ' ⚠ 命令らしき文を除去'));
        d.append(sm, el('pre', '', s.excerpt)); ui.srcBox.append(d);
      }
    }
  } else if (ev.type === 'token') { ui.text.textContent += ev.text; }
  else if (ev.type === 'done') {
    ui.badge.hidden = false;
    ui.badge.className = 'badge ' + (ev.grounded ? 'ok' : 'none');
    ui.badge.textContent = ev.grounded ? '文書に基づく回答' : '根拠なし(回答を控えました)';
  } else if (ev.type === 'error') { ui.text.textContent += '\\n(エラー: ' + ev.message + ')'; }
}
</script>
</body>
</html>`
