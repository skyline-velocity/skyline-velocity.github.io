(function(){
  const D=window.SKYLINE_RELEASES||{};
  const versions=D.versions||[];
  const base=D.base||'';
  const fmt=n=>Number(n||0).toLocaleString('en-US');
  const byVersion=v=>versions.find(x=>x.version===String(v).replace(/^v/,''))||null;
  const fileUrl=(v,kind)=>{const f=(v.files||[]).find(x=>x.kind===kind);return f?base+v.tag+'/'+f.name:''};

  /* ---------- 历史版本超大确认弹窗 ---------- */
  const dlg=document.getElementById('historyDialog');
  if(dlg){
    const title=document.getElementById('histTitle');
    const sub=document.getElementById('histSub');
    const hl=document.getElementById('histHighlights');
    const iss=document.getElementById('histIssues');
    const files=document.getElementById('histFiles');
    const ack=document.getElementById('histAck');
    const setup=document.getElementById('histConfirmSetup');
    const portable=document.getElementById('histConfirmPortable');
    const cancel=document.getElementById('histCancel');
    let current=null;

    const setGate=()=>{
      [setup,portable].forEach(btn=>{
        if(!btn)return;
        const ok=!!ack.checked;
        btn.classList.toggle('vh-disabled',!ok);
        btn.setAttribute('aria-disabled',ok?'false':'true');
        if(ok)btn.setAttribute('href',fileUrl(current,btn.dataset.kind));else btn.removeAttribute('href');
      });
    };
    const open=v=>{
      current=byVersion(v);
      if(!current)return;
      ack.checked=false;
      title.textContent='Skyline Velocity v'+current.version;
      sub.textContent='历史版本 · 构建日期 '+current.date+' · 能力注册表 '+current.capabilities+' 项';
      hl.innerHTML=(current.highlights||[]).map(x=>'<li>'+x+'</li>').join('');
      iss.innerHTML=(current.issues||[]).map(x=>'<li>'+x+'</li>').join('');
      files.innerHTML=(current.files||[]).map(f=>
        '<div class="hist-file"><div><b>'+f.name+'</b><span>SHA-256 '+f.sha256+'</span></div><em>'+fmt(f.size)+' B</em></div>'
      ).join('');
      setGate();
      if(typeof dlg.showModal==='function')dlg.showModal();else dlg.setAttribute('open','');
      document.body.style.overflow='hidden';
    };
    const close=()=>{
      if(typeof dlg.close==='function')dlg.close();else dlg.removeAttribute('open');
      document.body.style.overflow='';
    };
    document.addEventListener('click',e=>{
      const btn=e.target.closest('[data-history]');
      if(btn){e.preventDefault();open(btn.getAttribute('data-history'));}
    });
    if(ack)ack.addEventListener('change',setGate);
    if(cancel)cancel.addEventListener('click',close);
    const x=document.getElementById('histClose');if(x)x.addEventListener('click',close);
    [setup,portable].forEach(btn=>{if(btn)btn.addEventListener('click',()=>{if(ack.checked)close()})});
    dlg.addEventListener('click',e=>{
      const r=dlg.getBoundingClientRect();
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    });
    dlg.addEventListener('close',()=>{document.body.style.overflow=''});
    window.SkylineOpenHistory=open;
  }

  /* ---------- 下载页版本选择 + 功能筛选 ---------- */
  const tabs=document.getElementById('verTabs');
  const panel=document.getElementById('verPanel');
  if(tabs&&panel){
    const tabEls=[...tabs.querySelectorAll('[data-version]')];
    const vTitle=document.getElementById('verTitle');
    const vMeta=document.getElementById('verMeta');
    const vList=document.getElementById('verList');
    const vSetup=document.getElementById('verSetup');
    const vPortable=document.getElementById('verPortable');
    const vBadge=document.getElementById('verBadge');
    const select=v=>{
      const data=byVersion(v);
      if(!data)return;
      tabEls.forEach(b=>b.classList.toggle('active',b.dataset.version===data.version));
      if(vTitle)vTitle.textContent='Skyline Velocity v'+data.version;
      if(vMeta)vMeta.textContent=data.date+' · '+data.capabilities+' 项能力 · '+data.title;
      if(vList)vList.innerHTML=(data.highlights||[]).slice(0,5).map(x=>'<li>'+x+'</li>').join('');
      if(vSetup)vSetup.href=fileUrl(data,'installer');
      if(vPortable)vPortable.href=fileUrl(data,'portable');
      if(vBadge)vBadge.textContent=data.latest?'当前最新版':'历史版本';
      const historyBtn=document.getElementById('verHistoryBtn');
      if(historyBtn)historyBtn.dataset.history=data.version;
    };
    tabEls.forEach(b=>b.addEventListener('click',()=>select(b.dataset.version)));
    const featureMap={intelligence:'2.5.0',onboarding:'2.5.0',auto:'2.5.0',streaming:'2.5.0',icon:'2.4.0',pro:'2.2.0',multi:'2.1.2'};
    document.querySelectorAll('[data-feature]').forEach(chip=>{
      chip.addEventListener('click',()=>{
        document.querySelectorAll('[data-feature]').forEach(c=>c.classList.remove('active'));
        chip.classList.add('active');
        select(featureMap[chip.dataset.feature]||'2.5.0');
      });
    });
    select('2.5.0');
    window.SkylineSelectVersion=select;
  }

  /* ---------- 单版本详情页 ---------- */
  const detail=document.getElementById('versionDetail');
  if(detail){
    const params=new URLSearchParams(location.search);
    const want=(params.get('v')||params.get('version')||'2.5.0').replace(/^v/,'');
    const v=byVersion(want)||versions[0];
    if(v){
      const setup=fileUrl(v,'installer'), portable=fileUrl(v,'portable');
      detail.innerHTML=
        '<h2>Skyline Velocity v'+v.version+'</h2>'+
        '<p style="color:var(--vh-muted);line-height:1.8">'+v.title+'</p>'+
        '<div class="vd-meta"><span>'+v.date+'</span><span>'+v.capabilities+' 项能力</span><span>'+(v.latest?'当前最新版':'历史版本')+'</span></div>'+
        '<div class="hist-block"><h4>本版本升级点</h4><ul>'+(v.highlights||[]).map(x=>'<li>'+x+'</li>').join('')+'</ul></div>'+
        '<div class="hist-block issues" style="margin-top:26px"><h4>已知问题与历史局限</h4><ul>'+(v.issues||[]).map(x=>'<li>'+x+'</li>').join('')+'</ul></div>'+
        '<div class="hist-files" style="margin-top:26px">'+(v.files||[]).map(f=>'<div class="hist-file"><div><b>'+f.name+'</b><span>SHA-256 '+f.sha256+'</span></div><em>'+fmt(f.size)+' B</em></div>').join('')+'</div>'+
        '<div class="ver-actions" style="margin-top:24px">'+
          '<a class="vh-mini-btn primary" href="'+setup+'">下载安装包</a>'+
          '<a class="vh-mini-btn ghost" href="'+portable+'">下载便携包</a>'+
          '<button class="vh-mini-btn ghost" data-history="'+v.version+'">查看风险并确认后下载</button>'+
        '</div>';
      document.title='Skyline Velocity v'+v.version+' · 版本详情';
    }
  }
})();
