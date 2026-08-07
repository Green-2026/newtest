/* ============================================================
   园区切换 / 二级页面切换 悬浮按钮 — 全站通用（融合）
   作用：在园区 IOC 二级统计页面注入右下角悬浮按钮，
        点击弹出面板，含「园区」「页面」两个 Tab：
          - 园区：切换统计口径，通过 localStorage 跨页共享，
                  并派发 window 的 'parkchange' 事件。
          - 页面：跳转到其它 IOC 二级页面（保留当前园区）。
   依赖：common.css 中的 .park-fab / .park-sheet / .park-tabs 等样式
   ============================================================ */
(function () {
  'use strict';

  // 园区列表（演示数据；'__all__' 表示汇总全部）
  var PARKS = [
    { id: '__all__', name: '全部园区' },
    { id: 'A', name: '智慧微园 · A区' },
    { id: 'B', name: '智慧微园 · B区' },
    { id: 'C', name: '智慧微园 · C区' },
    { id: 'D', name: '智慧微园 · D区' },
    { id: 'E', name: '智慧微园 · 总部基地' }
  ];

  // 二级页面列表（用于跨页跳转，保留当前园区）
  // 按首页「数据分析」菜单层级分组，命名与首页保持一致
  var PAGE_GROUPS = [
    {
      title: '园区IOC',
      pages: [
        { file: 'ioc-situation.html', name: '综合态势' },
        { file: 'ioc-access.html', name: '便捷通行' },
        { file: 'ioc-public.html', name: '公共服务' },
        { file: 'ioc-security.html', name: '综合安防' },
        { file: 'ioc-device.html', name: '设备设施' },
        { file: 'ioc-energy.html', name: '能耗管理' },
        { file: 'ioc-investment.html', name: '招商租赁' }
      ]
    },
    {
      title: '能耗分析',
      pages: [
        { file: 'energy-macro.html', name: '宏观分析' },
        { file: 'energy-space.html', name: '空间能耗明细' },
        { file: 'energy-enterprise.html', name: '企业能耗明细' },
        { file: 'energy-alert.html', name: '能耗异常预警' }
      ]
    },
    {
      title: '园区管理',
      pages: [
        { file: 'operator-list.html', name: '运营商管理' },
        { file: 'type-list.html', name: '园区类型管理' },
        { file: 'park-list.html', name: '园区信息管理' },
        { file: 'pass-stat.html', name: '人员通行分析' }
      ]
    }
  ];

  var STORE_KEY = 'ioc_current_park';
  var FAB_INJECTED = 'data-park-fab';

  function getCurrent() {
    var id = localStorage.getItem(STORE_KEY);
    return PARKS.filter(function (p) { return p.id === id; })[0] || PARKS[0];
  }

  function currentFile() {
    var f = location.pathname.split('/').pop();
    return f;
  }

  function setCurrent(park) {
    localStorage.setItem(STORE_KEY, park.id);
    applyFab(park);
    window.dispatchEvent(new CustomEvent('parkchange', { detail: park }));
    if (typeof showToast === 'function') {
      showToast('已切换至「' + park.name + '」，统计口径已更新');
    } else {
      var tip = document.getElementById('toast');
      if (tip) { tip.textContent = '已切换至「' + park.name + '」'; tip.classList.add('show'); setTimeout(function () { tip.classList.remove('show'); }, 1800); }
    }
  }

  function applyFab(park) {
    var fab = document.querySelector('.park-fab');
    if (!fab) return;
    var label = fab.querySelector('.fab-label');
    if (label) label.textContent = park.name;
  }

  function buildFab() {
    if (document.querySelector('.park-fab')) return;

    // 悬浮按钮
    var fab = document.createElement('button');
    fab.className = 'park-fab';
    fab.setAttribute('type', 'button');
    fab.setAttribute(FAB_INJECTED, '1');
    fab.innerHTML =
      '<svg class="fab-ico" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M3 10.5 12 4l9 6.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M5 9.5V20h14V9.5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M9.5 20v-5.5h5V20" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>' +
      '</svg>' +
      '<span class="fab-label"></span>';
    fab.addEventListener('click', openSheet);
    document.body.appendChild(fab);

    // 弹层遮罩（融合：园区 + 页面 双 Tab）
    var mask = document.createElement('div');
    mask.className = 'park-sheet-mask';
    mask.innerHTML =
      '<div class="park-sheet" role="dialog" aria-modal="true">' +
      '  <div class="park-sheet-head">' +
      '    <div class="park-sheet-title">快速切换</div>' +
      '    <button class="park-sheet-close" type="button" aria-label="关闭">×</button>' +
      '  </div>' +
      '  <div class="park-tabs">' +
      '    <button class="park-tab active" type="button" data-tab="park">切换园区</button>' +
      '    <button class="park-tab" type="button" data-tab="page">切换页面</button>' +
      '  </div>' +
      '  <ul class="park-sheet-list" data-list="park"></ul>' +
      '  <ul class="park-sheet-list" data-list="page" style="display:none"></ul>' +
      '</div>';
    document.body.appendChild(mask);

    mask.querySelector('.park-sheet-close').addEventListener('click', closeSheet);
    mask.addEventListener('click', function (e) { if (e.target === mask) closeSheet(); });

    // Tab 切换
    Array.prototype.forEach.call(mask.querySelectorAll('.park-tab'), function (tab) {
      tab.addEventListener('click', function () {
        var which = tab.getAttribute('data-tab');
        mask.querySelectorAll('.park-tab').forEach(function (t) { t.classList.toggle('active', t === tab); });
        mask.querySelectorAll('.park-sheet-list').forEach(function (l) {
          l.style.display = (l.getAttribute('data-list') === which) ? '' : 'none';
        });
      });
    });

    renderParkList();
    renderPageList();
    applyFab(getCurrent());
  }

  function renderParkList() {
    var list = document.querySelector('.park-sheet-list[data-list="park"]');
    if (!list) return;
    var cur = getCurrent();
    list.innerHTML = '';
    PARKS.forEach(function (p) {
      var li = document.createElement('li');
      li.className = 'park-opt' + (p.id === cur.id ? ' active' : '');
      li.setAttribute('data-id', p.id);
      li.innerHTML =
        '<span class="opt-dot"></span>' +
        '<span class="opt-name">' + p.name + '</span>' +
        (p.id === '__all__' ? '<span class="park-sheet-tag">汇总</span>' : '') +
        '<svg class="opt-check" viewBox="0 0 24 24" fill="none"><path d="M5 12.5 10 17.5 19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
      li.addEventListener('click', function () {
        setCurrent(p);
        closeSheet();
      });
      list.appendChild(li);
    });
  }

  function renderPageList() {
    var list = document.querySelector('.park-sheet-list[data-list="page"]');
    if (!list) return;
    var cur = currentFile();
    list.innerHTML = '';
    PAGE_GROUPS.forEach(function (group) {
      // 分组标题
      var gh = document.createElement('li');
      gh.className = 'park-group-title';
      gh.textContent = group.title;
      list.appendChild(gh);
      // 分组内页面
      group.pages.forEach(function (p) {
        var li = document.createElement('li');
        li.className = 'park-opt' + (p.file === cur ? ' active' : '');
        li.setAttribute('data-file', p.file);
        li.innerHTML =
          '<span class="opt-dot"></span>' +
          '<span class="opt-name">' + p.name + '</span>' +
          (p.file === cur ? '<span class="park-sheet-tag">当前</span>' : '') +
          '<svg class="opt-check" viewBox="0 0 24 24" fill="none"><path d="M5 12.5 10 17.5 19 7" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
        li.addEventListener('click', function () {
          if (p.file === cur) { closeSheet(); return; }
          location.href = p.file;
        });
        list.appendChild(li);
      });
    });
  }

  function openSheet() {
    var mask = document.querySelector('.park-sheet-mask');
    if (!mask) return;
    renderParkList();
    renderPageList();
    mask.classList.add('show');
  }
  function closeSheet() {
    var mask = document.querySelector('.park-sheet-mask');
    if (mask) mask.classList.remove('show');
  }

  function init() {
    buildFab();
    window.addEventListener('parkchange', function (e) {
      if (typeof renderCharts === 'function') { try { renderCharts(e.detail); } catch (err) { /* noop */ } }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
