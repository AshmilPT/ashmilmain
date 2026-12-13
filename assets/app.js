(() => {
  const cfg = window.APP_CONFIG || {};
  let db = null;
  const $ = (s, root=document) => root.querySelector(s);
  const safe = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const empty = (node, message) => { node.innerHTML = `<div class="empty-state">${safe(message)}</div>`; };
  const settingMap = rows => Object.fromEntries((rows || []).map(r => [r.key, r.value || {}]));
  function revealOnScroll() {
    const nodes = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) { nodes.forEach(n => n.classList.add('is-visible')); return; }
    const observer = new IntersectionObserver(entries => entries.forEach(e => {
      if (e.isIntersecting) { e.target.classList.add('is-visible'); observer.unobserve(e.target); }
    }), { threshold: 0.12 });
    nodes.forEach(n => observer.observe(n));
  }
  function renderProjects(rows) {
    const host = $('#projects-grid');
    if (!rows?.length) return empty(host, 'Selected work is being prepared. Check back soon.');
    host.innerHTML = '';
    rows.forEach((p, i) => {
      const card = document.createElement('article');
      card.className = 'project-card reveal is-visible';
      const tags = Array.isArray(p.technologies) ? p.technologies.slice(0,5) : [];
      card.innerHTML = `<div class="project-top"><span>${String(i+1).padStart(2,'0')} / ${safe(p.category || 'PROJECT')}</span><span class="project-number">${safe(p.slug || '')}</span></div>
        <div><h3>${safe(p.title)}</h3><p>${safe(p.short_description || '')}</p><div class="project-tags">${tags.map(t=>`<span>${safe(t)}</span>`).join('')}</div></div>
        <a class="project-arrow" href="${p.project_url && /^https?:\/\//i.test(p.project_url) ? safe(p.project_url) : '#contact'}" ${p.project_url && /^https?:\/\//i.test(p.project_url) ? 'target="_blank" rel="noopener noreferrer"' : ''} aria-label="Open ${safe(p.title)}">↗</a>`;
      host.appendChild(card);
    });
  }
  function renderSkills(rows) {
    const host = $('#skills-list');
    if (!rows?.length) return empty(host, 'Capabilities will appear here as they are added from the admin workspace.');
    host.innerHTML = '';
    rows.forEach((s,i) => {
      const item = document.createElement('article');
      item.className='skill-item reveal is-visible';
      item.innerHTML=`<span class="skill-num">${String(i+1).padStart(2,'0')} / ${safe(s.category || 'FOCUS')}</span><h3>${safe(s.name)}</h3><p>${safe(s.description || '')}</p>`;
      host.appendChild(item);
    });
  }
  function renderAchievements(rows) {
    const host=$('#achievements-list');
    if(!rows?.length) return empty(host,'New milestones will be added here.');
    host.innerHTML='';
    rows.forEach((a,i)=>{
      const el=document.createElement('article'); el.className='achievement-item';
      const date=a.awarded_on ? new Date(`${a.awarded_on}T00:00:00`).getFullYear() : '';
      el.innerHTML=`<span class="achievement-num">${String(i+1).padStart(2,'0')}</span><div><h3>${safe(a.title)}</h3><p>${safe(a.issuer||'')}${a.description? ` · ${safe(a.description)}`:''}</p></div><time>${safe(date)}</time>`;
      host.appendChild(el);
    });
  }
  function renderSocialLinks(socials) {
    const host = $('#social-links');
    if (!host) return;
    const icons = {
      instagram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5zm0 2.1A2.9 2.9 0 0 0 4.1 7v10A2.9 2.9 0 0 0 7 19.9h10a2.9 2.9 0 0 0 2.9-2.9V7A2.9 2.9 0 0 0 17 4.1H7zm5 2.3a5.6 5.6 0 1 1 0 11.2 5.6 5.6 0 0 1 0-11.2zm0 2.1a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zm5.9-3.1a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z"/></svg>',
      github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.77-.24.77-.54v-2.1c-3.13.68-3.79-1.33-3.79-1.33-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.73 1.16 1.73 1.16 1 .1.63 2.65 3.99 1.9.1-.73.39-1.23.7-1.51-2.5-.28-5.13-1.25-5.13-5.56 0-1.23.44-2.24 1.16-3.03-.12-.28-.5-1.43.11-2.98 0 0 .95-.3 3.08 1.16a10.7 10.7 0 0 1 5.61 0c2.13-1.45 3.07-1.16 3.07-1.16.61 1.55.23 2.7.12 2.98.72.79 1.15 1.8 1.15 3.03 0 4.32-2.63 5.27-5.15 5.55.4.35.75 1.03.75 2.08v3.1c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8z"/></svg>',
      pinterest: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.02.8a11.2 11.2 0 0 0-4.08 21.63c-.06-.9-.01-1.98.22-2.92l1.55-6.58s-.39-.78-.39-1.93c0-1.82 1.05-3.18 2.36-3.18 1.11 0 1.65.83 1.65 1.84 0 1.12-.71 2.8-1.08 4.36-.31 1.3.65 2.36 1.94 2.36 2.32 0 4.11-2.45 4.11-5.98 0-3.12-2.25-5.3-5.45-5.3-3.71 0-5.89 2.78-5.89 5.66 0 1.12.43 2.32.97 2.97.11.13.12.24.09.37l-.36 1.47c-.06.24-.19.29-.43.18-1.6-.74-2.6-3.07-2.6-4.94 0-4.02 2.92-7.72 8.43-7.72 4.42 0 7.86 3.15 7.86 7.37 0 4.4-2.77 7.93-6.62 7.93-1.29 0-2.51-.67-2.93-1.47l-.79 3.03c-.29 1.1-1.07 2.5-1.59 3.35A11.2 11.2 0 1 0 12.02.8z"/></svg>',
      email: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm9 7.1L3.6 7.2v9.9h16.8V7.2L12 12.1zm0-2.4 7.4-2.6H4.6L12 9.7z"/></svg>'
    };
    const labels = [['instagram','Instagram'],['github','GitHub'],['pinterest','Pinterest'],['email','Email']];
    host.innerHTML = labels.map(([key,label]) => {
      let href = String(socials[key] || '').trim();
      if (!href) return '';
      if (key === 'email' && !href.startsWith('mailto:')) href = 'mailto:' + href;
      if (key !== 'email' && !/^https?:\/\//i.test(href)) return '';
      const external = key === 'email' ? '' : ' target="_blank" rel="noopener noreferrer"';
      return '<a class="social-link" data-social="' + key + '" href="' + safe(href) + '" aria-label="' + label + '"' + external + '>' + icons[key] + '<span>' + label.toUpperCase() + '</span></a>';
    }).join('');
  }
  async function loadContent() {
    if (!db) return;
    const [settings, projects, skills, achievements] = await Promise.all([
      db.from('site_settings').select('key,value').eq('is_public', true).in('key',['hero','about','contact','socials']),
      db.from('projects').select('id,slug,title,category,short_description,technologies,project_url,sort_order').eq('status','published').order('sort_order'),
      db.from('skills').select('id,name,category,description,sort_order').eq('is_visible',true).order('sort_order'),
      db.from('achievements').select('id,title,issuer,description,awarded_on,sort_order').eq('status','published').order('sort_order')
    ]);
    if (settings.error) console.warn('Settings load:', settings.error.message);
    const map=settingMap(settings.data);
    const hero=map.hero||{}, about=map.about||{}, contact=map.contact||{}, socials=map.socials||{};
    if(hero.eyebrow) $('#hero-eyebrow').textContent=hero.eyebrow;
    if(hero.headline) $('#hero-headline').textContent=hero.headline;
    if(hero.intro) $('#hero-intro').textContent=hero.intro;
    if(about.title) $('#about-title').textContent=about.title;
    if(about.body) $('#about-body').textContent=about.body;
    if(contact.headline) $('#contact-headline').textContent=contact.headline;
    if(contact.intro) $('#contact-intro').textContent=contact.intro;
    renderSocialLinks(socials);
    renderProjects(projects.data||[]); renderSkills(skills.data||[]); renderAchievements(achievements.data||[]);
  }
  async function submitContact(event) {
    event.preventDefault();
    const form=event.currentTarget, status=$('#contact-status'), button=form.querySelector('button[type="submit"]');
    if(!db){status.textContent='The contact service is temporarily unavailable.';return;}
    const data=Object.fromEntries(new FormData(form).entries());
    data.name=data.name.trim(); data.email=data.email.trim(); data.subject=data.subject.trim(); data.message=data.message.trim();
    button.disabled=true; button.textContent='Sending…';
    const {error}=await db.from('contact_messages').insert({name:data.name,email:data.email,subject:data.subject||null,message:data.message});
    button.disabled=false; button.innerHTML='Send message <span>↗</span>';
    if(error){status.textContent='Message could not be sent. Please try again later.';console.error(error);return;}
    form.reset(); status.textContent='Message sent. Thank you for reaching out.';
  }

  const publicAiHistory = [];
  function initPublicAI() {
    const form = $('#public-ai-form');
    const input = $('#public-ai-input');
    const host = $('#public-ai-messages');
    const status = $('#public-ai-status');
    const send = $('#public-ai-send');
    if (!form || !input || !host || !status || !send) return;

    const addMessage = (role, content) => {
      const bubble = document.createElement('div');
      bubble.className = 'ai-message ' + (role === 'assistant' ? 'ai-message-assistant' : 'ai-message-user');
      const label = document.createElement('span');
      label.className = 'ai-message-label';
      label.textContent = role === 'assistant' ? 'ASHMIL AI' : 'YOU';
      const text = document.createElement('p');
      text.textContent = content;
      bubble.append(label, text);
      host.appendChild(bubble);
      host.scrollTop = host.scrollHeight;
      return bubble;
    };

    async function sendMessage(message) {
      const clean = String(message || '').trim();
      if (!clean || clean.length > 1500 || send.disabled) return;
      input.value = '';
      addMessage('user', clean);
      publicAiHistory.push({ role: 'user', content: clean });
      const pending = addMessage('assistant', 'Thinking…');
      pending.classList.add('ai-message-pending');
      send.disabled = true;
      input.disabled = true;
      status.textContent = 'Connecting to the portfolio AI…';
      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
          body: JSON.stringify({ messages: publicAiHistory.slice(-8) }),
          cache: 'no-store'
        });
        const payload = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(payload.error || 'The assistant is temporarily unavailable.');
        const reply = String(payload.reply || '').trim();
        if (!reply) throw new Error('The assistant returned an empty response. Please try again.');
        publicAiHistory.push({ role: 'assistant', content: reply });
        pending.querySelector('p').textContent = reply;
        pending.classList.remove('ai-message-pending');
        status.textContent = 'Answered by ' + (payload.model || 'the portfolio AI');
      } catch (error) {
        const message = error && error.message ? error.message : 'The AI assistant is temporarily unavailable.';
        pending.querySelector('p').textContent = message;
        pending.classList.add('ai-message-error');
        status.textContent = 'AI connection status: ' + message;
      } finally {
        send.disabled = false;
        input.disabled = false;
        input.focus();
        host.scrollTop = host.scrollHeight;
      }
    }

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      sendMessage(input.value);
    });
    $('#public-ai-suggestions')?.querySelectorAll('[data-ai-prompt]').forEach((button) => {
      button.addEventListener('click', () => sendMessage(button.dataset.aiPrompt));
    });
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        form.requestSubmit();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', async () => {
    $('#year').textContent=new Date().getFullYear();
    const menu=$('#menu-toggle'), nav=$('.desktop-nav');
    menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
    nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
    $('#contact-form')?.addEventListener('submit',submitContact);
    revealOnScroll();
    initPublicAI();
    try {
      if(cfg.supabaseUrl && cfg.supabasePublishableKey && window.supabase?.createClient){
        db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
        await loadContent();
      } else { renderProjects([]);renderSkills([]);renderAchievements([]); }
    } catch(err){ console.error(err); renderProjects([]);renderSkills([]);renderAchievements([]); }
  });
})();