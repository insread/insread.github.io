/* ============================================================
   곽숙희 팀장 · 보험 읽어주는 여자 — 내 보험 점검(5문항) 동작
   · 문항을 고르면 잘 모르는 항목 수를 오른쪽 결과 카드에 표시합니다.
   · 고른 내용은 어디에도 저장하지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  var answers = [null, null, null, null, null];
  var topics = [
    '내 실손보험이 몇 세대인지',
    '가입한 보험을 한 장으로 정리했는지',
    '암·뇌·심장 진단비가 얼마인지',
    '오래 아플 때 생활비와 간병 보장이 있는지',
    '불이 나거나 남에게 피해를 줬을 때 보장이 있는지'
  ];
  var countText = document.getElementById('countText');
  var resultTitle = document.getElementById('resultTitle');
  var resultBody = document.getElementById('resultBody');
  if (!countText || !resultTitle || !resultBody) return;

  function render() {
    var chosen = answers.filter(function (a) { return a !== null; }).length;
    var need = answers.filter(function (a) { return a === 1; }).length;
    countText.textContent = chosen + ' / 5 선택';

    if (chosen === 0) {
      resultTitle.textContent = '다섯 문항을 골라 주세요';
      resultBody.textContent = '문항을 다 고르면, 잘 모르는 항목이 몇 개인지 여기서 알려드립니다.';
      return;
    }
    if (chosen < 5) {
      resultTitle.innerHTML = '지금까지 잘 모르는 항목 <strong>' + need + '개</strong>';
      resultBody.textContent = '아직 고르지 않은 문항이 ' + (5 - chosen) + '개 남았습니다. 끝까지 고르면 결과를 알려드립니다.';
      return;
    }
    if (need === 0) {
      resultTitle.innerHTML = '잘 모르는 항목 <strong>0개</strong>';
      resultBody.textContent = '다섯 가지 모두 알고 계십니다. 보험료가 오르거나 보장이 바뀌면 다시 확인하세요.';
      return;
    }
    var list = topics.filter(function (_, i) { return answers[i] === 1; }).join(', ');
    resultTitle.innerHTML = '잘 모르는 항목 <strong>' + need + '개</strong>';
    resultBody.textContent = '잘 모르겠다고 고른 항목은 ' + list + '입니다. 이 항목부터 하나씩 확인하면 됩니다.';
  }

  document.querySelectorAll('.q').forEach(function (q) {
    var idx = Number(q.getAttribute('data-q'));
    q.querySelectorAll('.opt').forEach(function (btn) {
      btn.addEventListener('click', function () {
        answers[idx] = Number(btn.getAttribute('data-need'));
        q.querySelectorAll('.opt').forEach(function (b) {
          b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
        });
        render();
      });
    });
  });

  var resetBtn = document.getElementById('resetBtn');
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      answers = [null, null, null, null, null];
      document.querySelectorAll('.opt').forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      render();
    });
  }

  render();
})();
