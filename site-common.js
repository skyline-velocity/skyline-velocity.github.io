/* ==================================================================
   Skyline Velocity · Shared release UI runtime
   Skyline Engineering — motion-aware version selection, confirm dialog,
   and consistent click feedback across every page.
   ================================================================== */
(function(){
  'use strict';
  var D = window.SKYLINE_RELEASES || {};
  var versions = D.versions || [];
  var base = D.base || '';
  var fmt = function(n){ return Number(n || 0).toLocaleString('en-US'); };
  var byVersion = function(v){ return versions.find(function(x){ return x.version === String(v).replace(/^v/,''); }) || null; };
  var fileUrl = function(v, kind){ var f = (v.files || []).find(function(x){ return x.kind === kind; }); return f ? base + v.tag + '/' + f.name : ''; };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Skyline Feedback: toast + ripple (local scope, no global collision) ---------- */
  var toastZone = null;
  function ensureToastZone(){
    if(toastZone && toastZone.isConnected) return toastZone;
    toastZone = document.getElementById('skToastZone');
    if(!toastZone){
      toastZone = document.createElement('div');
      toastZone.id = 'skToastZone';
      toastZone.className = 'sk-toast-zone';
      document.body.appendChild(toastZone);
    }
    return toastZone;
  }
  function skToast(msg){
    var zone = ensureToastZone();
    var t = document.createElement('div');
    t.className = 'sk-toast';
    t.textContent = msg;
    zone.appendChild(t);
    requestAnimationFrame(function(){ t.classList.add('in'); });
    setTimeout(function(){ t.classList.remove('in'); setTimeout(function(){ t.remove(); }, 320); }, 2400);
  }
  window.SkylineToast = skToast;

  /* Download links give a visible confirmation that the download started. */
  document.addEventListener('click', function(e){
    var a = e.target.closest('a[href*="/releases/download/"]');
    if(!a) return;
    var name = a.getAttribute('href').split('/').pop();
    var pretty = /\.zip$/i.test(name) ? '便携包 zip' : /\.exe$/i.test(name) ? 'exe 安装包' : /\.apk$/i.test(name) ? 'Android APK' : '安装包';
    if(!/^SkylineVelocity/i.test(name)) return;
    skToast('已开始下载' + pretty + ' · ' + name);
  });

  /* Every clickable control gets a physical ripple originating at the pointer. */
  document.addEventListener('pointerdown', function(e){
    var el = e.target.closest('.vh-mini-btn,.ver-tab,.feature-chip,.btn,.hist-close,.icon-btn,.nav-link');
    if(!el || el.getAttribute('aria-disabled') === 'true' || el.classList.contains('vh-disabled')) return;
    var r = el.getBoundingClientRect();
    if(!r.width || !r.height) return;
    var s = document.createElement('span');
    s.className = 'sk-ripple';
    var d = Math.max(r.width, r.height) * 2.2;
    s.style.width = d + 'px';
    s.style.height = d + 'px';
    s.style.left = (e.clientX - r.left - d / 2) + 'px';
    s.style.top = (e.clientY - r.top - d / 2) + 'px';
    el.appendChild(s);
    setTimeout(function(){ if(s.parentNode) s.remove(); }, 640);
  });

  /* ---------- Confirm dialog: FLIP grow-from-trigger / shrink-back-to-trigger ---------- */
  var dlg = document.getElementById('historyDialog');
  if(dlg){
    var title = document.getElementById('histTitle');
    var sub = document.getElementById('histSub');
    var hl = document.getElementById('histHighlights');
    var iss = document.getElementById('histIssues');
    var files = document.getElementById('histFiles');
    var ack = document.getElementById('histAck');
    var setup = document.getElementById('histConfirmSetup');
    var portable = document.getElementById('histConfirmPortable');
    var cancel = document.getElementById('histCancel');
    var badge = dlg.querySelector('.hist-badge');
    var warn = dlg.querySelector('.hist-warning span');
    var current = null, lastTrigger = null, closing = false;

    var setGate = function(){
      [setup, portable].forEach(function(btn){
        if(!btn) return;
        var ok = !!ack.checked;
        btn.classList.toggle('vh-disabled', !ok);
        btn.setAttribute('aria-disabled', ok ? 'false' : 'true');
        if(ok) btn.setAttribute('href', fileUrl(current, btn.dataset.kind));
        else btn.removeAttribute('href');
      });
    };

    /* Text is driven by the version data — the latest build is NEVER labelled historical. */
    var fill = function(v){
      current = v;
      ack.checked = false;
      var isLatest = !!v.latest;
      if(badge) badge.textContent = isLatest ? 'CURRENT RELEASE · 当前最新版' : 'HISTORICAL RELEASE · 历史版本';
      if(badge) badge.classList.toggle('is-current', isLatest);
      if(title) title.textContent = 'Skyline Velocity v' + v.version;
      if(sub) sub.textContent = (isLatest ? '当前最新版' : '历史版本') + ' · 构建日期 ' + v.date + ' · 能力注册表 ' + v.capabilities + ' 项';
      if(warn) warn.textContent = isLatest
        ? ('你正在确认当前最新版 v' + v.version + '。这是官方推荐版本，包含目前全部新增能力与修复；勾选下方确认后即可下载安装包或便携包。')
        : ('你正在下载历史版本 v' + v.version + '。该版本已被后续版本取代，可能缺少后续新增能力、修复与安全改进；请确认你确实需要此版本用于兼容性验证、版本回退或功能对比。');
      if(setup) setup.textContent = isLatest ? '确认下载最新版 exe 安装包' : '确认下载 exe 安装包';
      if(portable) portable.textContent = isLatest ? '确认下载最新版便携包' : '确认下载便携包';
      if(hl) hl.innerHTML = (v.highlights || []).map(function(x){ return '<li>' + x + '</li>'; }).join('');
      if(iss) iss.innerHTML = (v.issues || []).map(function(x){ return '<li>' + x + '</li>'; }).join('');
      if(files) files.innerHTML = (v.files || []).map(function(f){
        return '<div class="hist-file"><div><b>' + f.name + '</b><span>SHA-256 ' + f.sha256 + '</span></div><em>' + fmt(f.size) + ' B</em></div>';
      }).join('');
      setGate();
    };

    var animateIn = function(){
      if(reduceMotion || !dlg.animate) return;
      var tr = lastTrigger && lastTrigger.getBoundingClientRect();
      var dr = dlg.getBoundingClientRect();
      if(tr && dr.width && dr.height){
        var ox = Math.max(0, Math.min(100, ((tr.left + tr.width / 2) - dr.left) / dr.width * 100));
        var oy = Math.max(0, Math.min(100, ((tr.top + tr.height / 2) - dr.top) / dr.height * 100));
        var sx = Math.max(.16, Math.min(1, tr.width / dr.width));
        var sy = Math.max(.16, Math.min(1, tr.height / dr.height));
        var dx = tr.left + tr.width / 2 - (dr.left + dr.width / 2);
        var dy = tr.top + tr.height / 2 - (dr.top + dr.height / 2);
        dlg.animate([
          { transformOrigin: ox + '% ' + oy + '%', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: .35 },
          { transformOrigin: ox + '% ' + oy + '%', transform: 'none', opacity: 1 }
        ], { duration: 460, easing: 'cubic-bezier(.2,.9,.25,1.12)' });
      }else{
        dlg.animate([
          { transform: 'translateY(20px) scale(.98)', opacity: 0 },
          { transform: 'none', opacity: 1 }
        ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
      }
    };

    var open = function(v, trigger){
      var data = byVersion(v);
      if(!data) return;
      lastTrigger = trigger || null;
      closing = false;
      fill(data);
      if(typeof dlg.showModal === 'function') dlg.showModal(); else dlg.setAttribute('open', '');
      document.body.style.overflow = 'hidden';
      animateIn();
    };

    var close = function(){
      if(!dlg.open || closing) return;
      closing = true;
      var done = function(){ dlg.close(); document.body.style.overflow = ''; closing = false; };
      if(reduceMotion || !dlg.animate){ done(); return; }
      var tr = lastTrigger && lastTrigger.getBoundingClientRect();
      var dr = dlg.getBoundingClientRect();
      var frames;
      if(tr && dr.width && dr.height){
        var ox = Math.max(0, Math.min(100, ((tr.left + tr.width / 2) - dr.left) / dr.width * 100));
        var oy = Math.max(0, Math.min(100, ((tr.top + tr.height / 2) - dr.top) / dr.height * 100));
        var sx = Math.max(.16, Math.min(1, tr.width / dr.width));
        var sy = Math.max(.16, Math.min(1, tr.height / dr.height));
        var dx = tr.left + tr.width / 2 - (dr.left + dr.width / 2);
        var dy = tr.top + tr.height / 2 - (dr.top + dr.height / 2);
        frames = [
          { transformOrigin: ox + '% ' + oy + '%', transform: 'none', opacity: 1 },
          { transformOrigin: ox + '% ' + oy + '%', transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')', opacity: .2 }
        ];
      }else{
        frames = [ { transform: 'none', opacity: 1 }, { transform: 'translateY(16px) scale(.97)', opacity: 0 } ];
      }
      var a = dlg.animate(frames, { duration: 300, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
      var finish = function(){ if(a.cancel) a.cancel(); done(); };
      if(a.finished && a.finished.then) a.finished.then(finish, finish); else setTimeout(finish, 310);
    };

    document.addEventListener('click', function(e){
      var btn = e.target.closest('[data-history]');
      if(btn){ e.preventDefault(); open(btn.getAttribute('data-history'), btn); }
    });
    if(ack) ack.addEventListener('change', setGate);
    if(cancel) cancel.addEventListener('click', close);
    var x = document.getElementById('histClose'); if(x) x.addEventListener('click', close);
    [setup, portable].forEach(function(btn){ if(btn) btn.addEventListener('click', function(){ if(ack.checked) close(); }); });
    dlg.addEventListener('click', function(e){
      var r = dlg.getBoundingClientRect();
      if(e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close();
    });
    dlg.addEventListener('cancel', function(e){ e.preventDefault(); close(); });
    dlg.addEventListener('close', function(){ document.body.style.overflow = ''; });
    window.SkylineOpenHistory = open;
  }

  /* ---------- Download page: version tabs + feature filter (animated, latest-safe) ---------- */
  var tabs = document.getElementById('verTabs');
  var panel = document.getElementById('verPanel');
  if(tabs && panel){
    var tabEls = [].slice.call(tabs.querySelectorAll('[data-version]'));
    var vTitle = document.getElementById('verTitle');
    var vMeta = document.getElementById('verMeta');
    var vList = document.getElementById('verList');
    var vSetup = document.getElementById('verSetup');
    var vPortable = document.getElementById('verPortable');
    var vBadge = document.getElementById('verBadge');
    var historyBtn = document.getElementById('verHistoryBtn');

    var render = function(data){
      tabEls.forEach(function(b){ b.classList.toggle('active', b.dataset.version === data.version); });
      if(vTitle) vTitle.textContent = 'Skyline Velocity v' + data.version;
      if(vMeta) vMeta.textContent = data.date + ' · ' + data.capabilities + ' 项能力 · ' + data.title;
      if(vList) vList.innerHTML = (data.highlights || []).slice(0, 5).map(function(x){ return '<li>' + x + '</li>'; }).join('');
      if(vSetup) vSetup.href = fileUrl(data, 'installer');
      if(vPortable) vPortable.href = fileUrl(data, 'portable');
      if(vBadge){
        vBadge.textContent = data.latest ? '当前最新版' : '历史版本';
        vBadge.classList.toggle('is-history', !data.latest);
      }
      if(historyBtn){
        /* The latest build has no "historical download" path. */
        if(data.latest){
          historyBtn.style.display = 'none';
          historyBtn.removeAttribute('data-history');
        }else{
          historyBtn.style.display = '';
          historyBtn.dataset.history = data.version;
          historyBtn.textContent = '查看已知问题后下载';
        }
      }
    };

    var select = function(v, animated){
      var data = byVersion(v);
      if(!data) return;
      var apply = function(){ render(data); };
      if(animated && !reduceMotion && panel.animate){
        var out = panel.animate([
          { opacity: 1, transform: 'translateY(0)' },
          { opacity: 0, transform: 'translateY(-10px)' }
        ], { duration: 150, easing: 'ease-in' });
        var swap = function(){
          apply();
          panel.animate([
            { opacity: 0, transform: 'translateY(12px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 280, easing: 'cubic-bezier(.22,1,.36,1)' });
        };
        if(out.finished && out.finished.then) out.finished.then(swap, swap); else { apply(); }
      }else{
        apply();
      }
    };

    tabEls.forEach(function(b){
      b.addEventListener('click', function(){
        var ver = b.dataset.version.replace(/^v/, '');
        select(ver, true);
        var data = byVersion(ver);
        skToast('已切换到 v' + ver + (data && data.latest ? ' · 当前最新版' : ' · 历史版本'));
      });
    });

    var featureMap = { float: '2.6.0', menu60: '2.6.0', guide19: '2.6.0', intelligence: '2.3.0', onboarding: '2.5.0', auto: '2.5.0', streaming: '2.5.0', icon: '2.4.0', pro: '2.2.0', multi: '2.1.2' };
    document.querySelectorAll('[data-feature]').forEach(function(chip){
      chip.addEventListener('click', function(){
        document.querySelectorAll('[data-feature]').forEach(function(c){ c.classList.remove('active'); });
        chip.classList.add('active');
        var ver = featureMap[chip.dataset.feature] || '2.5.0';
        select(ver, true);
        skToast('已定位到首个包含「' + chip.textContent.trim() + '」的版本 v' + ver);
      });
    });

    select('2.6.0', false);
    window.SkylineSelectVersion = select;
  }

  /* ---------- Single version detail page ---------- */
  var detail = document.getElementById('versionDetail');
  if(detail){
    var params = new URLSearchParams(location.search);
    var want = (params.get('v') || params.get('version') || '2.6.0').replace(/^v/, '');
    var v = byVersion(want) || versions[0];
    if(v){
      var setup = fileUrl(v, 'installer'), portable = fileUrl(v, 'portable');
      var isLatest = !!v.latest;
      var actions =
        '<a class="vh-mini-btn primary" href="' + setup + '">下载最新版 exe</a>' +
        '<a class="vh-mini-btn ghost" href="' + portable + '">下载便携包 zip</a>';
      if(!isLatest) actions += '<button class="vh-mini-btn ghost" data-history="' + v.version + '">查看风险并确认后下载</button>';
      detail.innerHTML =
        '<h2>Skyline Velocity v' + v.version + '</h2>' +
        '<p style="color:var(--vh-muted);line-height:1.8">' + v.title + '</p>' +
        '<div class="vd-meta"><span>' + v.date + '</span><span>' + v.capabilities + ' 项能力</span><span>' + (isLatest ? '当前最新版' : '历史版本') + '</span></div>' +
        '<div class="hist-block"><h4>本版本升级点</h4><ul>' + (v.highlights || []).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul></div>' +
        '<div class="hist-block issues" style="margin-top:26px"><h4>' + (isLatest ? '已知问题与说明' : '已知问题与历史局限') + '</h4><ul>' + (v.issues || []).map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul></div>' +
        '<div class="hist-files" style="margin-top:26px">' + (v.files || []).map(function(f){ return '<div class="hist-file"><div><b>' + f.name + '</b><span>SHA-256 ' + f.sha256 + '</span></div><em>' + fmt(f.size) + ' B</em></div>'; }).join('') + '</div>' +
        '<div class="ver-actions" style="margin-top:24px">' + actions + '</div>';
      document.title = 'Skyline Velocity v' + v.version + ' · 版本详情';
    }
  }

  /* ---------- Release timeline (homepage + history page) ----------
     One vertical rail, newest at top. Each node shows version, tagline,
     keyword chips, and an animated expandable detail (highlights + issues).
     Fully data-driven: adding a release only needs a data entry. */
  var caretSvg = '<svg class="tl-caret" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
  function buildTimeline(container){
    if(!container) return;
    container.innerHTML = versions.map(function(v, i){
      var isLatest = !!v.latest;
      var statusTag = isLatest
        ? '<span class="tl-tag hot">当前最新版</span>'
        : '<span class="tl-tag">历史版本</span>';
      var chips = (v.tags || []).map(function(t){ return '<span class="tl-chip">' + t + '</span>'; }).join('');
      var points = (v.highlights || []).map(function(x){ return '<li>' + x + '</li>'; }).join('');
      var issues = (v.issues || []).map(function(x){ return '<li>' + x + '</li>'; }).join('');
      var actions = isLatest
        ? '<a class="vh-mini-btn primary" href="download.html">下载最新版</a>' +
          '<a class="vh-mini-btn ghost" href="' + fileUrl(v, 'portable') + '">便携包 zip</a>' +
          '<a class="vh-mini-btn ghost" href="version.html?v=' + v.version + '">更新详情</a>'
        : '<a class="vh-mini-btn ghost" href="version.html?v=' + v.version + '">查看升级点与问题</a>' +
          '<button class="vh-mini-btn primary" data-history="' + v.version + '">确认后下载</button>';
      var detail =
        '<ul class="tl-points">' + points + '</ul>' +
        '<div class="tl-issues"><h5>已知问题与历史局限</h5><ul>' + issues + '</ul></div>';
      var nodeLabel = isLatest ? 'NEW' : 'v' + v.version.replace(/^(\d+)\.(\d+).*/, '$1.$2');
      return '<article class="tl-item' + (isLatest ? ' is-latest' : '') + '" data-ver="' + v.version + '">' +
        '<div class="tl-node" aria-hidden="true">' + nodeLabel + '</div>' +
        '<div class="tl-card">' +
          '<div class="tl-top"><div class="tl-ver"><b>v' + v.version + '</b>' + statusTag + '</div>' +
            '<time class="tl-date">' + v.date + ' · ' + fmt(v.capabilities) + ' 项能力</time></div>' +
          '<p class="tl-sub">' + v.title + '</p>' +
          '<div class="tl-chips">' + chips + '</div>' +
          '<div class="tl-more"><button class="tl-toggle" type="button" aria-expanded="' + (isLatest ? 'true' : 'false') + '">' +
            '<span class="tl-toggle-text">' + (isLatest ? '收起升级详情' : '展开升级详情 · ' + (v.highlights || []).length + ' 项') + '</span>' + caretSvg + '</button></div>' +
          '<div class="tl-detail' + (isLatest ? ' open' : '') + '"><div class="tl-detail-inner">' + detail + '</div></div>' +
          '<div class="tl-actions">' + actions + '</div>' +
        '</div></article>';
    }).join('');

    // Expand / collapse with grid-rows transition; label flips in sync.
    [].slice.call(container.querySelectorAll('.tl-toggle')).forEach(function(btn){
      btn.addEventListener('click', function(){
        var card = btn.closest('.tl-item');
        var detail = card.querySelector('.tl-detail');
        var open = detail.classList.toggle('open');
        btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        var txt = btn.querySelector('.tl-toggle-text');
        if(txt){
          var n = detail.querySelectorAll('.tl-points li').length;
          txt.textContent = open ? '收起升级详情' : '展开升级详情 · ' + n + ' 项';
        }
      });
    });

    // Staggered slide-in as each node scrolls into view.
    var items = [].slice.call(container.querySelectorAll('.tl-item'));
    if(reduceMotion || !('IntersectionObserver' in window)){
      items.forEach(function(it){ it.classList.add('tl-in'); });
    }else{
      var io = new IntersectionObserver(function(entries){
        entries.forEach(function(en){
          if(en.isIntersecting){ en.target.classList.add('tl-in'); io.unobserve(en.target); }
        });
      }, { threshold: .12 });
      items.forEach(function(it, i){ it.style.willChange = 'opacity,transform'; io.observe(it); });
    }
  }
  buildTimeline(document.getElementById('releaseTimeline'));
  buildTimeline(document.getElementById('versionsTimeline'));
})();
