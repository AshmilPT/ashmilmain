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
  async function loadContent() {
    if (!db) return;
    const [settings, projects, skills, achievements] = await Promise.all([
      db.from('site_settings').select('key,value').eq('is_public', true).in('key',['hero','about','contact']),
      db.from('projects').select('id,slug,title,category,short_description,technologies,project_url,sort_order').eq('status','published').order('sort_order'),
      db.from('skills').select('id,name,category,description,sort_order').eq('is_visible',true).order('sort_order'),
      db.from('achievements').select('id,title,issuer,description,awarded_on,sort_order').eq('status','published').order('sort_order')
    ]);
    if (settings.error) console.warn('Settings load:', settings.error.message);
    const map=settingMap(settings.data);
    const hero=map.hero||{}, about=map.about||{}, contact=map.contact||{};
    if(hero.eyebrow) $('#hero-eyebrow').textContent=hero.eyebrow;
    if(hero.headline) $('#hero-headline').textContent=hero.headline;
    if(hero.intro) $('#hero-intro').textContent=hero.intro;
    if(about.title) $('#about-title').textContent=about.title;
    if(about.body) $('#about-body').textContent=about.body;
    if(contact.headline) $('#contact-headline').textContent=contact.headline;
    if(contact.intro) $('#contact-intro').textContent=contact.intro;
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
  document.addEventListener('DOMContentLoaded', async () => {
    $('#year').textContent=new Date().getFullYear();
    const menu=$('#menu-toggle'), nav=$('.desktop-nav');
    menu?.addEventListener('click',()=>{const open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});
    nav?.querySelectorAll('a').forEach(a=>a.addEventListener('click',()=>nav.classList.remove('open')));
    $('#contact-form')?.addEventListener('submit',submitContact);
    revealOnScroll();
    try {
      if(cfg.supabaseUrl && cfg.supabasePublishableKey && window.supabase?.createClient){
        db=window.supabase.createClient(cfg.supabaseUrl,cfg.supabasePublishableKey,{auth:{persistSession:false,autoRefreshToken:false}});
        await loadContent();
      } else { renderProjects([]);renderSkills([]);renderAchievements([]); }
    } catch(err){ console.error(err); renderProjects([]);renderSkills([]);renderAchievements([]); }
  });
})();