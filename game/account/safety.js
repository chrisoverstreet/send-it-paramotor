// Reporting and blocking other players, and the Help and safety window with the contact address and everyone you blocked.
// Safety.more(p) gives the small "..." button for a row about someone else: p has a tag (boards, friends) or a phone (someone in a group flight).
// The rules are in online/database/safety.sql. Blocks from the boards belong to the account. Blocks from a group flight stay on this phone,
// because people there may be guests, and the room only knows their phone.
// After any change it tells News 'blocked', and the lists draw themselves again.
globalThis.Safety = (() => {
  const { esc, face, panel, signIn } = Panels, KEY = 'sendit-blocked-phones', seen = new Map();
  const load = () => { try { const l = JSON.parse(localStorage.getItem(KEY)); return Array.isArray(l) ? l : []; } catch { return []; } }; let phones = load();
  const save = list => { phones = list.slice(-200); try { localStorage.setItem(KEY, JSON.stringify(phones)); } catch {} News.tell('blocked'); };
  const why = e => e?.status === 0 ? 'No connection. Check your signal and try again.' : e?.code === '53400' ? 'That\'s a lot of reports for one day. Try again tomorrow, or write to us.' : e?.code === 'P0002' ? 'That pilot isn\'t in the game any more.' : 'Something went wrong. Try again.';
  const contact = () => globalThis.CONTACT ? `<div class="mail"><a href="mailto:${esc(CONTACT)}">${esc(CONTACT)}</a><button type="button" data-do="copy">Copy</button></div>` : '';
  const copy = async b => { try { await navigator.clipboard.writeText(CONTACT); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren(b.previousElementSibling); } };

  const more = (p, place = '') => {
    const id = p.phone ? 'phone ' + p.phone : p.tag ? 'tag ' + p.tag : 'name ' + p.name; if (seen.size > 600) seen.clear(); seen.set(id, { ...p, place });
    return `<button type="button" class="more" data-more="${esc(id)}" aria-label="Report or block ${esc(p.name)}"><i></i></button>`;
  };

  // ---- One pilot: report, block, or both
  const ui = panel('pilotCard', ''); let who = null, step = '', note = '';
  const REASONS = { name: 'Their name is offensive', cheating: 'They\'re cheating', bothering: 'They\'re bothering me', other: 'Something else' };
  const isBlocked = () => who.phone && groupBlocked(who.phone);
  const draw = () => {
    ui.title.textContent = step === 'report' ? 'Report a pilot' : 'Pilot'; const can = who.phone || who.tag && Online.user, top = `<div class="from">${face(who)}<b>${esc(who.name)}</b></div>`, say = `<p class="note" role="status">${esc(note)}</p>`;
    ui.body.innerHTML = !can ? `${top}<p>Sign in to report or block a pilot.${globalThis.CONTACT ? ' You can also write to us:' : ''}</p>${contact()}<div class="row"><button class="go" data-do="signin">Sign in</button></div>`
      : step === 'done' ? `${top}<p>${note}</p><div class="row"><button class="go" data-do="close">Done</button></div>`
      : step === 'report' ? `<form>${top}<fieldset><legend>What's wrong?</legend>${Object.entries(REASONS).filter(([k]) => k !== 'cheating' || !who.phone).map(([k, t]) => `<label class="pick"><input type="radio" name="reason" value="${k}" required> ${t}</label>`).join('')}</fieldset>
          <label>Anything to add? (optional)<input name="note" maxlength="300" autocomplete="off" enterkeyhint="done"></label>${isBlocked() ? '' : '<label class="pick"><input type="checkbox" name="block" checked> Block them too</label>'}${say}
          <div class="row"><button class="go">Send report</button><button type="button" class="plain" data-do="back">Back</button></div></form>`
      : `${top}<div class="row"><button data-do="report">Report</button>${isBlocked() ? '<button data-do="unblock">Unblock</button>' : '<button data-do="block">Block</button>'}</div>
          <p class="small">${who.phone ? 'Blocking hides their name, wing and radio calls from you in group flights. It\'s kept on this phone.' : 'Blocking takes them off your leaderboards and friends list, and they can\'t find or add you.'} They aren't told.</p>${say}`;
    ui.body.querySelector('form')?.addEventListener('submit', e => { e.preventDefault(); send(e.target); });
  };
  const block = async () => { if (who.phone) save([...phones.filter(p => p.id !== who.phone), { id: who.phone, name: who.name }]); else { await Online.safety.block(who.tag); News.tell('blocked'); } };
  const busy = async (button, work) => { if (button.disabled) return; button.disabled = true; try { await work(); } catch (e) { note = why(e); const n = ui.body.querySelector('.note'); if (n) n.textContent = note; button.disabled = false; } };
  const send = form => busy(form.querySelector('.go'), async () => {
    const reason = form.reason.value, words = form.note.value.trim(), also = form.block?.checked, name = who.name;
    if (who.phone) await Online.safety.reportGroup(who.phone, name, reason, words); else await Online.safety.report(who.tag, reason, words, who.place);
    let blocked = also; if (also) try { await block(); } catch { blocked = false; }
    step = 'done'; note = `Thanks. A person will look at your report. ${blocked ? `<b>${esc(name)}</b> is blocked.` : also ? 'Blocking didn\'t go through, so try that again.' : ''}`; draw();
  });
  ui.body.addEventListener('click', e => {
    const b = e.target.closest('button[data-do]'); if (!b) return; const what = b.dataset.do;
    if (what === 'close') ui.d.close(); if (what === 'copy') copy(b); if (what === 'signin') { for (const d of document.querySelectorAll('dialog[open]')) d.close(); signIn(); }
    if (what === 'report' || what === 'back') { step = what === 'report' ? 'report' : ''; note = ''; draw(); }
    if (what === 'block') busy(b, async () => { await block(); step = 'done'; note = `<b>${esc(who.name)}</b> is blocked. You can undo it in Help and safety, on the More page.`; draw(); });
    if (what === 'unblock') { save(phones.filter(p => p.id !== who.phone)); ui.d.close(); }
  });
  document.addEventListener('click', e => { const b = e.target.closest?.('[data-more]'), p = b && seen.get(b.dataset.more); if (!p) return; e.stopPropagation(); e.preventDefault(); who = p; step = note = ''; if (p.phone && groupBlocked(p.phone)) who = { ...p, name: phones.find(o => o.id === p.phone).name }; draw(); ui.open(); }, true);
  const groupBlocked = id => !!id && phones.some(p => p.id === id);
  addEventListener('storage', e => { if (e.key === KEY) { phones = load(); News.tell('blocked'); } });

  // ---- Help and safety
  const help = panel('safety', 'Help and safety'); let list = null, trouble = '';
  const fill = async () => { if (!Online.user || !Online.ready) { list = []; return show(); } const id = Online.user.id; try { const d = await Online.safety.blocks(); if (Online.user?.id === id) { list = d || []; trouble = ''; } } catch (e) { trouble = why(e); } show(); };
  const row = (p, id, text) => `<li>${p.avatar == null ? '' : face(p)}<span class="who"><b>${esc(p.name)}</b>${text ? `<span>${text}</span>` : ''}</span><button data-un="${esc(id)}">Unblock</button></li>`;
  const show = () => {
    if (!help.d.open) return; const all = [...(list || []).map(p => row(p, 'tag ' + p.tag)), ...[...phones].reverse().map(p => row(p, 'phone ' + p.id, 'From a group flight'))];
    help.body.innerHTML = `${Online.ready ? `<h3>Someone being a pain?</h3><p>Tap <i class="dots3" aria-label="the three dots"><i></i></i> beside a pilot on the leaderboard, in Friends or in a group flight. You can report them, block them, or both.</p>
      <h3>Pilots you blocked</h3>${all.length ? `<ul>${all.join('')}</ul>` : `<p>${list || !Online.user ? 'Nobody.' : trouble ? '' : 'Loading...'}</p>`}<p class="note" role="status">${esc(trouble)}</p>` : ''}
      ${globalThis.CONTACT ? `<h3>Write to us</h3><p>Questions, problems, or a report that needs more words:</p>${contact()}` : ''}<p><a href="account/privacy.html" target="_blank" rel="noopener">Privacy</a> &nbsp; <a href="support.html" target="_blank" rel="noopener">More help</a></p>`;
  };
  help.body.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return; if (b.dataset.do === 'copy') return copy(b); const [kind, id] = (b.dataset.un || '').split(' '); if (!id) return; b.disabled = true;
    if (kind === 'phone') { save(phones.filter(p => p.id !== id)); return show(); }
    try { await Online.safety.unblock(id); list = list.filter(p => p.tag !== id); trouble = ''; News.tell('blocked'); } catch (err) { trouble = why(err); } show();
  });
  const open = () => { list = null; trouble = ''; help.open(); show(); fill(); };
  return { more, open, groupBlocked };
})();
