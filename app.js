/* ============================================================
   곽숙희 팀장 · 보험 읽어주는 여자 — 2차 시안 동작 스크립트
   · 모바일 내비게이션 (flowbite 패턴)
   · 30초 자가점검 (5문항 → 맞춤 요약 + 관련 글)
   · 주제 필터 칩 (astro-paper 패턴)
   · FAQ 아코디언 (flowbite 패턴)
   · 상담 안내 모달 (<dialog>)
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 1. 모바일 내비 ---------------- */
  var navToggle = document.getElementById('navToggle');
  var nav = document.getElementById('primaryNav');

  function closeNav() {
    if (!nav || !navToggle) return;
    nav.classList.remove('is-open');
    navToggle.setAttribute('aria-expanded', 'false');
  }

  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var open = navToggle.getAttribute('aria-expanded') === 'true';
      nav.classList.toggle('is-open', !open);
      navToggle.setAttribute('aria-expanded', String(!open));
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeNav();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeNav();
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 1200) closeNav();
    });
  }

  /* ---------------- 2. 30초 자가점검 ---------------- */
  var form = document.getElementById('checkForm');
  var progress = document.getElementById('checkProgress');
  var resultTitle = document.getElementById('resultTitle');
  var resultBody = document.getElementById('resultBody');
  var resultMeter = document.getElementById('resultMeter');
  var resultLinks = document.getElementById('resultLinks');
  var resultBox = document.getElementById('checkResult');

  var QUESTIONS = [
    {
      key: 'q0',
      short: '실손보험 세대',
      link: {
        label: '5세대 실손보험, 갈아타야 할까?',
        href: 'https://blog.naver.com/nonghyup-fire',
        type: '블로그'
      }
    },
    {
      key: 'q1',
      short: '보장분석 이력',
      link: {
        label: '보장분석 리포트, 무엇을 확인하나',
        href: '#insurance',
        type: '이 페이지'
      }
    },
    {
      key: 'q2',
      short: '암·뇌·심장 진단비',
      link: {
        label: '암·뇌·심장 진단비는 얼마가 적당할까',
        href: 'https://www.threads.net/@ins_read',
        type: '쓰레드'
      }
    },
    {
      key: 'q3',
      short: '후유장해·간병·치매',
      link: {
        label: '간병·치매보험, 지급 기준을 먼저 보세요',
        href: 'https://blog.naver.com/nonghyup-fire',
        type: '블로그'
      }
    },
    {
      key: 'q4',
      short: '화재·배상책임',
      link: {
        label: '사업장 화재보험과 아파트 단체보험의 차이',
        href: 'https://www.threads.net/@ins_read',
        type: '쓰레드'
      }
    }
  ];

  function answers() {
    if (!form) return [];
    return QUESTIONS.map(function (q) {
      var el = form.querySelector('input[name="' + q.key + '"]:checked');
      return el ? el.value : null;
    });
  }

  function updateProgress() {
    if (!progress) return;
    var picked = answers().filter(Boolean).length;
    progress.textContent = picked + ' / 5 선택';
  }

  function renderLinks(list) {
    if (!resultLinks) return;
    resultLinks.innerHTML = '';
    list.forEach(function (item) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = item.link.href;
      if (item.link.href.indexOf('http') === 0) {
        a.target = '_blank';
        a.rel = 'noopener';
      }
      a.innerHTML = '<span>' + item.link.label + '</span><span aria-hidden="true">' +
        (item.link.type === '이 페이지' ? '↓' : '↗') + '</span>';
      li.appendChild(a);
      resultLinks.appendChild(li);
    });
  }

  function renderResult(opts) {
    if (!resultTitle || !resultBody) return;
    var flaggedCount = opts.flagged.length;

    if (opts.unanswered > 0) {
      resultTitle.textContent = '아직 ' + opts.unanswered + '문항이 남았습니다';
      resultBody.textContent = '다섯 문항을 모두 고르면 확인이 필요한 항목과 읽어야 할 글을 정리해 드립니다.';
      if (resultMeter) resultMeter.style.width = '0%';
      if (resultLinks) resultLinks.innerHTML = '';
      return;
    }

    if (flaggedCount >= 4) {
      resultTitle.textContent = '다섯 중 ' + flaggedCount + '가지가 비어 있습니다';
      resultBody.textContent = '지금 필요한 건 한 번에 다 바꾸는 일이 아니라, 하나씩 확인하는 일입니다. 아래 글에서 가장 급한 항목부터 읽어 보세요.';
    } else if (flaggedCount >= 2) {
      resultTitle.textContent = '확인할 곳이 ' + flaggedCount + '군데 있습니다';
      resultBody.textContent = '절반은 정리되어 있고, 절반은 확인이 필요합니다. 비어 있는 항목부터 채우면 보장의 빈틈이 줄어듭니다.';
    } else if (flaggedCount === 1) {
      resultTitle.textContent = '한 곳만 더 확인하면 됩니다';
      resultBody.textContent = '대체로 정리되어 있습니다. 남은 한 항목은 시간이 지나면 조건이 바뀔 수 있으니 지금 확인해 두세요.';
    } else {
      resultTitle.textContent = '다섯 항목 모두 정리되어 있습니다';
      resultBody.textContent = '좋습니다. 다만 보장은 1년에 한 번은 다시 확인하는 편이 안전합니다. 아래 글에서 점검 기준을 확인해 보세요.';
    }

    if (resultMeter) resultMeter.style.width = (flaggedCount / 5 * 100) + '%';

    var targets = opts.flagged.length ? opts.flagged : QUESTIONS.slice(0, 2);
    renderLinks(targets.slice(0, 3));
  }

  if (form) {
    form.addEventListener('change', updateProgress);

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var vals = answers();
      var unanswered = vals.filter(function (v) { return !v; }).length;
      var flagged = QUESTIONS.filter(function (q, i) { return vals[i] === 'no'; });

      renderResult({ unanswered: unanswered, flagged: flagged });
      updateProgress();

      if (unanswered > 0) {
        var firstEmpty = form.querySelector('.check-q[data-q="' + vals.indexOf(null) + '"] input');
        if (firstEmpty) firstEmpty.focus({ preventScroll: true });
      }

      if (resultBox && window.innerWidth <= 1024) {
        resultBox.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });

    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        updateProgress();
        if (resultTitle) resultTitle.textContent = '다섯 문항을 골라 주세요';
        if (resultBody) resultBody.textContent = '확인이 필요한 항목을 고르면, 지금 읽어야 할 글을 이 자리에 정리해 드립니다.';
        if (resultMeter) resultMeter.style.width = '0%';
        if (resultLinks) resultLinks.innerHTML = '';
      }, 0);
    });
  }

  /* ---------------- 3. 주제 필터 ---------------- */
  var filterBar = document.querySelector('.filter-bar');
  var grid = document.getElementById('cardGrid');
  var emptyNote = document.getElementById('emptyNote');

  if (filterBar && grid) {
    filterBar.addEventListener('click', function (e) {
      var btn = e.target.closest('.chip');
      if (!btn) return;
      var filter = btn.dataset.filter;

      filterBar.querySelectorAll('.chip').forEach(function (c) {
        var active = c === btn;
        c.classList.toggle('is-active', active);
        c.setAttribute('aria-pressed', String(active));
      });

      var shown = 0;
      grid.querySelectorAll('.post-card').forEach(function (card) {
        var tags = (card.dataset.tags || '').split(/\s+/);
        var visible = filter === 'all' || tags.indexOf(filter) !== -1;
        card.hidden = !visible;
        if (visible) shown++;
      });

      if (emptyNote) emptyNote.hidden = shown !== 0;
    });
  }

  /* ---------------- 4. FAQ 아코디언 ---------------- */
  var triggers = Array.prototype.slice.call(document.querySelectorAll('.acc-trigger'));

  function closePanel(btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    panel.style.height = panel.scrollHeight + 'px';
    window.requestAnimationFrame(function () {
      panel.style.height = '0px';
    });
    panel.classList.remove('is-open');
    btn.setAttribute('aria-expanded', 'false');
  }

  function openPanel(btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (!panel) return;
    panel.classList.add('is-open');
    panel.style.height = panel.scrollHeight + 'px';
    btn.setAttribute('aria-expanded', 'true');
    window.setTimeout(function () {
      if (btn.getAttribute('aria-expanded') === 'true') panel.style.height = 'auto';
    }, 280);
  }

  triggers.forEach(function (btn) {
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    if (panel) panel.style.height = '0px';

    btn.addEventListener('click', function () {
      var isOpen = btn.getAttribute('aria-expanded') === 'true';
      triggers.forEach(function (other) {
        if (other !== btn && other.getAttribute('aria-expanded') === 'true') closePanel(other);
      });
      if (isOpen) closePanel(btn);
      else openPanel(btn);
    });
  });

  /* ---------------- 5. 상담 안내 모달 ---------------- */
  var dialog = document.getElementById('inquiryDialog');
  var lastFocus = null;

  function openDialog() {
    if (!dialog) return;
    lastFocus = document.activeElement;
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
    var closeBtn = dialog.querySelector('[data-close-inquiry]');
    if (closeBtn) closeBtn.focus();
  }

  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function') dialog.close();
    else dialog.removeAttribute('open');
    if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  document.querySelectorAll('[data-open-inquiry]').forEach(function (btn) {
    btn.addEventListener('click', openDialog);
  });

  if (dialog) {
    dialog.addEventListener('click', function (e) {
      if (e.target === dialog) closeDialog();
    });
    dialog.querySelectorAll('[data-close-inquiry]').forEach(function (btn) {
      btn.addEventListener('click', closeDialog);
    });
    dialog.addEventListener('close', function () {
      if (lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
    });
  }

  /* ---------------- 6. 기타 ---------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  updateProgress();
})();
