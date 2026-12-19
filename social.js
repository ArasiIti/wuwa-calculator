/* 右下角：作者账号（X、小红书）和意见反馈
   反馈通过 FormSubmit（formsubmit.co）发到作者邮箱；发送失败时改用邮件程序发送 */
(function () {
  const MAIL = 'wangao0828@gmail.com', X = 'C19990828', XHS = '672970526';
  const API = 'https://formsubmit.co/ajax/' + MAIL;
  const $ = id => document.getElementById(id);
  const wrap = document.createElement('div'); wrap.className = 'soc';
  wrap.innerHTML = `<div class="socp" id="socp" hidden><p class="soct">关注作者</p>
<a class="socl" href="https://x.com/${X}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17.8 3h3.1l-6.8 7.8L22 21h-6.2l-4.9-6.4L5.3 21H2.2l7.3-8.3L2 3h6.4l4.4 5.8L17.8 3Zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5Z"/></svg><span><b>X</b><small translate="no">@${X}</small></span></a>
<div class="socl"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5"/><text x="12" y="16.3" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" translate="no">书</text></svg><span><b>小红书</b><small><span>小红书号</span> <span translate="no">${XHS}</span></small></span><button id="socxc" class="socb">复制</button><a class="socb" href="https://www.xiaohongshu.com/search_result?keyword=${XHS}&type=user" target="_blank" rel="noopener">去搜索</a></div>
<button class="socl socf" id="socfb"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h16v12H7l-3 3V4Zm3 4v2h10V8H7Zm0 4v2h7v-2H7Z"/></svg><span><b>提建议</b><small>直接发给作者</small></span></button></div>
<button class="socm" id="socm" aria-expanded="false" aria-controls="socp" aria-label="关注作者与意见反馈"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.4 10.6 20C5.4 15.4 2 12.3 2 8.5 2 5.4 4.4 3 7.5 3c1.7 0 3.4.8 4.5 2.1C13.1 3.8 14.8 3 16.5 3 19.6 3 22 5.4 22 8.5c0 3.8-3.4 6.9-8.6 11.5L12 21.4Z"/></svg></button>`;
  document.body.appendChild(wrap);
  const fb = document.createElement('dialog'); fb.id = 'socd'; fb.className = 'socd'; fb.setAttribute('aria-labelledby', 'socdh');
  fb.innerHTML = `<form id="socform" method="dialog"><h2 id="socdh">意见与建议</h2><p class="hint">发现算错的地方、想要的功能、角色数据不对……都可以写在这里，会直接发到作者邮箱。</p>
<label for="socmsg">你的建议（必填）</label><textarea id="socmsg" required maxlength="3000" rows="6" placeholder="例如：某支队伍的伤害和实测差很多，截图在……"></textarea>
<label for="socwho">联系方式（选填，方便作者回复你）</label><input id="socwho" maxlength="120" placeholder="邮箱、X 或小红书">
<input id="sochp" class="sochp" tabindex="-1" autocomplete="off" aria-hidden="true">
<p class="hint">点“发送”后，内容会通过 FormSubmit（formsubmit.co）转发到作者邮箱，同时附上当前页面地址和语言。</p>
<p id="socst" class="socst" aria-live="polite"></p>
<div class="row"><button type="submit" class="main" id="socsend">发送</button><button type="button" id="socx">关闭</button></div></form>`;
  document.body.appendChild(fb);
  const panel = $('socp'), btn = $('socm');
  const open = v => { panel.hidden = !v; btn.setAttribute('aria-expanded', v); wrap.classList.toggle('on', v); };
  btn.onclick = e => { e.stopPropagation(); open(panel.hidden); };
  document.addEventListener('click', e => { if (!panel.hidden && !wrap.contains(e.target)) open(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) { open(false); btn.focus(); } });
  $('socxc').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(XHS); b.textContent = '已复制'; } catch { b.textContent = XHS; } setTimeout(() => { b.textContent = '复制'; }, 1600); };
  $('socfb').onclick = () => { open(false); $('socst').textContent = ''; $('socsend').disabled = false; fb.showModal(); $('socmsg').focus(); };
  $('socx').onclick = () => fb.close();
  fb.addEventListener('close', () => btn.focus());
  fb.onclick = e => { if (e.target === fb) fb.close(); };
  $('socform').onsubmit = async e => {
    e.preventDefault(); const msg = $('socmsg').value.trim(), who = $('socwho').value.trim(), st = $('socst');
    if ($('sochp').value) return; /* 机器人才会填的隐藏框 */
    if (msg.length < 2) { st.textContent = '请先写下你的建议'; $('socmsg').focus(); return; }
    $('socsend').disabled = true; st.textContent = '正在发送…';
    const body = { _subject: '鸣潮配队计算器 · 意见反馈', _template: 'table', _captcha: 'false', 建议: msg, 联系方式: who || '（未填）', 页面: location.href, 语言: window.LANG || 'zh-Hans' };
    try {
      const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(body) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || j.success === 'false' || j.success === false) throw new Error(j.message || r.status);
      st.textContent = '已发送，谢谢你的建议！'; $('socmsg').value = ''; $('socwho').value = ''; setTimeout(() => fb.open && fb.close(), 1800);
    } catch {
      const href = `mailto:${MAIL}?subject=${encodeURIComponent('鸣潮配队计算器 · 意见反馈')}&body=${encodeURIComponent(msg + (who ? '\n\n联系方式：' + who : ''))}`;
      st.innerHTML = '<span>没能直接发送（可能是网络或浏览器拦截）。</span><a href="' + href + '">改用邮件程序发送</a>';
      $('socsend').disabled = false;
    }
  };
})();
