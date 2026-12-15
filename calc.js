/* ============================================================
   곽숙희 팀장 · 보험 읽어주는 여자 — 예상 수령 보험금 계산기 (1차 시안)

   · 구글 시트 '보험금_계산기_기준표'를 읽어 계산합니다.
   · 시트가 비공개이거나 네트워크가 막히면 내장 기준표(FALLBACK_RULES)로
     같은 계산을 그대로 수행합니다.
   · 상담·문의 유도 요소는 넣지 않습니다. 예상 수령 금액과 약관·청구
     체크포인트만 담백하게 표시합니다.
   · 입력값은 어디에도 저장하지 않습니다.
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- 설정 ---------------- */
  var SHEET_ID = '1hoMj6w3DpFsCED0pKAoKiSy9RcFdFgN2W9h-ZbZljTk';
  var SHEET_NAME = '기준표';
  var SHEET_URL = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID +
    '/gviz/tq?tqx=out:json&headers=1&sheet=' + encodeURIComponent(SHEET_NAME);
  var FETCH_TIMEOUT = 6000;

  var HEADERS = ['규칙ID', '분류', '보험사', '가입상품_키워드', '가입특약',
    '가입시기_시작', '가입시기_종료', '치료유형', '치료세부내용',
    '지급방식', '지급률_또는_계산식', '면책_감액_주의사항',
    '체크포인트1', '체크포인트2', '사용여부', '검토상태'];

  /* 시트를 읽지 못했을 때 쓰는 내장 기준표 — 시트의 '기준표' 탭과 같은 규칙 */
  var FALLBACK_RULES = [
    {"규칙ID": "N101", "분류": "암", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "암진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "일반암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "암(유사암 제외) 진단확정 시 가입금액 지급. 암보장개시일(가입일 + 90일이 지난 다음 날) 이전 진단은 지급되지 않고, 가입 후 1년 미만이면 가입금액의 50%만 지급됩니다.", "체크포인트1": "진단확정일이 암보장개시일(90일) 이후인지", "체크포인트2": "가입 1년 미만이면 50% 감액 — 진단서의 진단확정일 확인", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N102", "분류": "암", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "암진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "유사암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*0.2", "면책_감액_주의사항": "유사암(갑상선암·기타피부암·경계성종양·제자리암)은 일반암과 별도 특약으로, 일반암 가입금액의 20% 수준으로 설계합니다(일반암 1,000만원 → 유사암 200만원). 암보장개시일(가입일 + 90일이 지난 다음 날) 이전 진단은 지급되지 않고, 가입 후 1년 미만이면 가입금액의 50%만 지급됩니다.", "체크포인트1": "갑상선암·기타피부암·경계성종양·제자리암에 해당하는지", "체크포인트2": "조직검사 결과지로 암 확정일 확인", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N110", "분류": "뇌·심장", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "뇌혈관질환 진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "뇌혈관질환", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "뇌혈관질환(뇌출혈·뇌경색 등 약관 분류표) 진단확정 시 지급. 가입 후 90일 미만 진단은 가입금액의 10%, 90일 이상 1년 미만은 50%만 지급됩니다. 진단 확정 최초 1회 한입니다.", "체크포인트1": "90일 미만 10% · 1년 미만 50% 감액 여부", "체크포인트2": "뇌졸중·뇌출혈 진단비와 중복 지급되는지", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N111", "분류": "뇌·심장", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "뇌졸중·뇌출혈 진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "뇌졸중", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "뇌졸중(뇌출혈·뇌경색 포함) 진단확정 시 지급. 가입 후 90일 미만 진단은 가입금액의 10%, 90일 이상 1년 미만은 50%만 지급됩니다. 진단 확정 최초 1회 한입니다.", "체크포인트1": "90일 미만 10% · 1년 미만 50% 감액 여부", "체크포인트2": "뇌혈관질환 진단비와 중복 지급되는지", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N112", "분류": "뇌·심장", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "뇌졸중·뇌출혈 진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "뇌출혈", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "뇌출혈 진단확정 시 지급. 사고로 인한 외상성 뇌출혈은 상해 담보로 처리됩니다. 가입 후 90일 미만 진단은 가입금액의 10%, 90일 이상 1년 미만은 50%만 지급됩니다. 진단 확정 최초 1회 한입니다.", "체크포인트1": "질병인지 상해인지 구분", "체크포인트2": "90일 미만 10% · 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N113", "분류": "뇌·심장", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "허혈성심장질환 진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "허혈성심장질환", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "협심증·심근경색증 등 허혈성심장질환 진단확정 시 지급. 가입 후 90일 미만 진단은 가입금액의 10%, 90일 이상 1년 미만은 50%만 지급됩니다. 진단 확정 최초 1회 한입니다.", "체크포인트1": "약관상 허혈성심장질환 범위(스텐트 시술 포함 여부)", "체크포인트2": "90일 미만 10% · 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N114", "분류": "뇌·심장", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "급성심근경색증 진단비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "진단", "치료세부내용": "급성심근경색증", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "심전도·심근효소·흉통 등 약관의 진단 기준을 모두 충족해야 지급됩니다. 가입 후 90일 미만 진단은 가입금액의 10%, 90일 이상 1년 미만은 50%만 지급됩니다. 진단 확정 최초 1회 한입니다.", "체크포인트1": "진단 3요소(흉통·심전도·심근효소) 충족 여부", "체크포인트2": "허혈성심장질환 진단비와 중복 지급 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N120", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "질병수술 1종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "질병 치료를 직접 목적으로 수술한 경우 수술 1회당 지급. 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다. 같은 질병으로 여러 번 수술해도 1회만 지급됩니다.", "체크포인트1": "수술분류표에서 내 수술의 1~5종 구분", "체크포인트2": "가입 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N121", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "질병수술 2종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.5", "면책_감액_주의사항": "2종 수술 1회당 지급(1종의 1.5배로 설계한 예시). 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "수술분류표에서 내 수술의 1~5종 구분", "체크포인트2": "가입 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N122", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "질병수술 3종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*2.0", "면책_감액_주의사항": "3종 수술 1회당 지급(1종의 2배로 설계한 예시). 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "수술분류표에서 내 수술의 1~5종 구분", "체크포인트2": "가입 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N123", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "질병수술 4종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*3.0", "면책_감액_주의사항": "4종 수술 1회당 지급(1종의 3배로 설계한 예시). 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "수술분류표에서 내 수술의 1~5종 구분", "체크포인트2": "가입 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N124", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "질병수술 5종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*5.0", "면책_감액_주의사항": "5종 수술 1회당 지급(1종의 5배로 설계한 예시). 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "수술분류표에서 내 수술의 1~5종 구분", "체크포인트2": "가입 1년 미만 50% 감액 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N125", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "암수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "암수술", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "암(유사암 제외) 수술 1회당 지급. 질병수술비와 별도 담보로 함께 지급될 수 있습니다. 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "암수술 정의(절제·적출 등)에 해당하는지", "체크포인트2": "질병수술비와 중복 지급 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N126", "분류": "수술비", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "암수술비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "수술", "치료세부내용": "유사암수술", "지급방식": "정액", "지급률_또는_계산식": "가입금액*0.2", "면책_감액_주의사항": "유사암 수술은 일반암 수술비와 별도 특약이거나 지급 대상에서 빠지는 경우가 있습니다. 가입 후 1년 미만 수술은 가입금액의 50%만 지급됩니다.", "체크포인트1": "유사암 수술비 담보 가입 여부", "체크포인트2": "갑상선암 수술 포함 여부", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N130", "분류": "입원·통원", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병입원일당", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "입원", "치료세부내용": "질병입원", "지급방식": "정액", "지급률_또는_계산식": "가입금액*입원일수", "면책_감액_주의사항": "질병으로 1일 이상 입원한 경우 1일당 지급하며, 1회 입원 180일 한도입니다. 퇴원일은 입원일수에 넣지 않는 것이 일반적입니다.", "체크포인트1": "입원일수 산정(퇴원일 포함 여부)", "체크포인트2": "1회 입원 180일 한도 확인", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N131", "분류": "입원·통원", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험", "가입특약": "질병통원비", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "통원", "치료세부내용": "질병통원", "지급방식": "한도", "지급률_또는_계산식": "MIN(가입금액,200000)", "면책_감액_주의사항": "외래 1회당 한도로 지급하며(예시 20만원), 연간 횟수 제한이 있습니다. 실제 지급액은 본인부담금과 약관 한도에 따릅니다.", "체크포인트1": "통원 1회의 정의(외래·처방전 포함 여부)", "체크포인트2": "연간 통원 횟수 제한", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "N140", "분류": "후유장해", "보험사": "NH농협손해보험", "가입상품_키워드": "NH헤아림|NH가성비굿|NH5.10.5|종합건강보험|건강보험|종신·정기보험", "가입특약": "후유장해", "가입시기_시작": "2026-01-01", "가입시기_종료": "2026-12-31", "치료유형": "후유장해", "치료세부내용": "후유장해 3% 이상", "지급방식": "비율", "지급률_또는_계산식": "가입금액*장해율", "면책_감액_주의사항": "장해분류표 3% 이상부터 장해율에 비례해 지급됩니다. 치료가 끝나고 장해 상태가 고정된 뒤 장해진단서를 발급받아야 합니다.", "체크포인트1": "장해진단서(치료 종결 후 발급)", "체크포인트2": "1년 후 재판정 조건", "사용여부": "Y", "검토상태": "2026 공시·약관 확인"},
    {"규칙ID": "C001", "분류": "암", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "암진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "일반암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "가입 후 90일 이내 진단은 지급되지 않는 상품이 많고, 1년 또는 2년 이내 진단은 50%만 지급됩니다. 내 약관의 면책·감액 기간을 먼저 확인하세요.", "체크포인트1": "진단확정일이 면책기간(90일) 이후인지", "체크포인트2": "감액기간(1~2년)과 감액률(50% 등) 확인", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C002", "분류": "암", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "암진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "유사암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*0.2", "면책_감액_주의사항": "유사암(갑상선암·기타피부암·경계성종양·제자리암)은 일반암의 20% 수준으로 설계된 상품이 많습니다. 상품별 비율(10~20%)과 지급 대상 범위를 확인하세요.", "체크포인트1": "갑상선암·기타피부암·경계성종양·제자리암 해당 여부", "체크포인트2": "내 상품의 유사암 지급 비율 확인", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C005", "분류": "암", "보험사": "메트라이프생명", "가입상품_키워드": "종신·정기보험", "가입특약": "암진단비", "가입시기_시작": "2005-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "일반암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "주계약에 부가된 특약이면 주계약을 해지할 때 함께 소멸합니다. 감액기간(1~2년 50% 등)을 확인하세요.", "체크포인트1": "주계약 해지 시 특약 동반 소멸 여부", "체크포인트2": "감액기간과 감액률 확인", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C006", "분류": "암", "보험사": "공통", "가입상품_키워드": "어린이보험", "가입특약": "암진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "일반암", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "어린이보험은 성인이 되며 보장이 줄거나 끝나는 경우가 있습니다.", "체크포인트1": "성인 전환(재가입) 특약 가입 여부", "체크포인트2": "보험료 납입 완료 시점과 보장 유지 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C010", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "뇌혈관질환 진단비", "가입시기_시작": "2011-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "뇌혈관질환", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "뇌혈관질환 범위는 약관의 질병분류표를 따릅니다. 뇌졸중·뇌출혈 담보와 중복 지급되는지 확인하세요.", "체크포인트1": "약관상 뇌혈관질환 범위(질병분류표)", "체크포인트2": "뇌졸중·뇌출혈 담보와 중복 지급 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C011", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "뇌혈관질환 진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2010-12-31", "치료유형": "진단", "치료세부내용": "뇌혈관질환", "지급방식": "정액", "지급률_또는_계산식": "가입금액*0.5", "면책_감액_주의사항": "2010년 이전 가입 상품은 뇌혈관질환 진단비가 뇌졸중 진단비의 50% 수준으로 설계된 경우가 있습니다.", "체크포인트1": "증권에 적힌 뇌혈관 담보 금액", "체크포인트2": "뇌졸중 담보와 별도 계약인지", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C012", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "뇌졸중·뇌출혈 진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "뇌졸중", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "진단확정 기준으로 지급되며 후유장해 보장과는 별개입니다. 가입 초기 감액 여부를 확인하세요.", "체크포인트1": "뇌졸중 진단서(발병일 기재)", "체크포인트2": "가입 초기 감액(90일·1년) 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C013", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "뇌졸중·뇌출혈 진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "뇌출혈", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "사고로 인한 외상성 뇌출혈은 상해 담보로 처리됩니다.", "체크포인트1": "질병인지 상해인지 구분", "체크포인트2": "수술비 담보와 중복 지급 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C014", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "허혈성심장질환 진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "허혈성심장질환", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "협심증·심근경색증이 포함되며, 관상동맥 스텐트 삽입술을 인정하는지는 상품마다 다릅니다.", "체크포인트1": "약관상 허혈성심장질환 범위", "체크포인트2": "스텐트·관상동맥조영술 인정 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C015", "분류": "뇌·심장", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "급성심근경색증 진단비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "진단", "치료세부내용": "급성심근경색증", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "심전도·심근효소·흉통 등 약관의 진단 기준을 모두 충족해야 합니다.", "체크포인트1": "진단 3요소 충족 여부", "체크포인트2": "허혈성심장질환 담보와 중복 지급 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C020", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 1종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "1~5종 분류는 약관의 수술분류표를 따릅니다. 한 번의 수술은 1개 종으로만 인정됩니다.", "체크포인트1": "수술분류표에서 내 수술의 종 구분", "체크포인트2": "1회 수술당 1개 종만 지급되는지", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C021", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 2종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.5", "면책_감액_주의사항": "2종 지급액은 1종의 1.5배로 잡은 예시입니다. 실제 종별 금액은 증권에서 확인하세요.", "체크포인트1": "내 증권의 1~5종 종별 지급액", "체크포인트2": "수술분류표에서 내 수술의 종 구분", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C022", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 3종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*2.0", "면책_감액_주의사항": "3종 지급액은 1종의 2배로 잡은 예시입니다. 실제 종별 금액은 증권에서 확인하세요.", "체크포인트1": "내 증권의 1~5종 종별 지급액", "체크포인트2": "수술분류표에서 내 수술의 종 구분", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C023", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 4종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*3.0", "면책_감액_주의사항": "4종 지급액은 1종의 3배로 잡은 예시입니다. 실제 종별 금액은 증권에서 확인하세요.", "체크포인트1": "내 증권의 1~5종 종별 지급액", "체크포인트2": "수술분류표에서 내 수술의 종 구분", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C024", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 5종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*5.0", "면책_감액_주의사항": "5종 지급액은 1종의 5배로 잡은 예시입니다. 실제 종별 금액은 증권에서 확인하세요.", "체크포인트1": "내 증권의 1~5종 종별 지급액", "체크포인트2": "수술분류표에서 내 수술의 종 구분", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C025", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "암수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "암수술", "지급방식": "정액", "지급률_또는_계산식": "가입금액*1.0", "면책_감액_주의사항": "질병수술비와 암수술비는 별도 담보입니다. 중복 지급 여부와 1회 한정 여부를 확인하세요.", "체크포인트1": "암수술 정의(절제·적출 등)", "체크포인트2": "1회 한정인지 반복 지급인지", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C026", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "암수술비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "유사암수술", "지급방식": "정액", "지급률_또는_계산식": "가입금액*0.2", "면책_감액_주의사항": "유사암 수술은 별도 담보이거나 지급 대상에서 빠지는 경우가 있습니다.", "체크포인트1": "유사암 수술비 담보 가입 여부", "체크포인트2": "갑상선암 수술 포함 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C027", "분류": "수술비", "보험사": "공통", "가입상품_키워드": "어린이보험", "가입특약": "질병수술비", "가입시기_시작": "2005-01-01", "가입시기_종료": "2025-12-31", "치료유형": "수술", "치료세부내용": "질병수술 3종", "지급방식": "정액", "지급률_또는_계산식": "가입금액*2.0", "면책_감액_주의사항": "어린이보험은 종별 지급 한도가 정해진 경우가 많습니다.", "체크포인트1": "종별 한도 금액", "체크포인트2": "성인 전환 후 수술비 유지 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C030", "분류": "입원·통원", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병입원일당", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "입원", "치료세부내용": "질병입원", "지급방식": "정액", "지급률_또는_계산식": "가입금액*입원일수", "면책_감액_주의사항": "1일 이상 입원부터 지급되며 180일 한도인 상품이 많습니다. 퇴원일 포함 여부를 확인하세요.", "체크포인트1": "입원일수 산정(퇴원일 포함 여부)", "체크포인트2": "1회·연간 입원 한도(180일 등)", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C031", "분류": "입원·통원", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험", "가입특약": "질병통원비", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "통원", "치료세부내용": "질병통원", "지급방식": "한도", "지급률_또는_계산식": "MIN(가입금액,200000)", "면책_감액_주의사항": "1회당 한도와 연간 횟수 제한이 있습니다. 실제 지급액은 본인부담금과 약관 한도에 따릅니다.", "체크포인트1": "통원 1회의 정의(외래·처방전)", "체크포인트2": "연간 통원 횟수 제한", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C033", "분류": "입원·통원", "보험사": "공통", "가입상품_키워드": "어린이보험", "가입특약": "질병입원일당", "가입시기_시작": "2005-01-01", "가입시기_종료": "2025-12-31", "치료유형": "입원", "치료세부내용": "질병입원", "지급방식": "정액", "지급률_또는_계산식": "가입금액*입원일수", "면책_감액_주의사항": "어린이보험은 입원일당 한도가 낮은 편입니다.", "체크포인트1": "보호자 동반 입원 특약 여부", "체크포인트2": "성인 전환 후 보장 유지 여부", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"},
    {"규칙ID": "C040", "분류": "후유장해", "보험사": "공통", "가입상품_키워드": "종합건강보험|건강보험|종신·정기보험", "가입특약": "후유장해", "가입시기_시작": "2000-01-01", "가입시기_종료": "2025-12-31", "치료유형": "후유장해", "치료세부내용": "후유장해 3% 이상", "지급방식": "비율", "지급률_또는_계산식": "가입금액*장해율", "면책_감액_주의사항": "장해분류표 3% 이상부터 지급되며 장해율에 비례해 지급됩니다. 치료가 끝나고 장해 상태가 고정되어야 합니다.", "체크포인트1": "장해진단서(치료 종결 후 발급)", "체크포인트2": "1년 후 재판정 조건", "사용여부": "Y", "검토상태": "예시(약관 확인 전)"}
  ];

  /* 보험사 목록에 없는 회사를 고를 때 쓰는 값 (실제 보험사명과 겹치지 않게) */
  var CUSTOM_INSURER = '__custom__';

  /* 자사 상품 목록을 쓰는 보험사 — 이 보험사만 NH 전용 상품명을 고를 수 있습니다 */
  var NH_INSURER = 'NH농협손해보험';

  /*
    보험사 목록 — 생명보험협회·손해보험협회 현행 공식 사명 기준(2026-12 확인).
    · value 는 기준표(구글 시트) '보험사' 열과 같은 철자를 씁니다(규칙 매칭용).
    · [value, 화면표기] 형태이며 화면표기를 생략하면 value 그대로 보입니다.
  */
  var CATALOG = {
    /* 기본 선택값(NH농협손해보험)이 그대로 유지되도록 그룹 맨 앞에 단독 배치 */
    insurerFirst: ['NH농협손해보험'],
    insurerGroups: [
      { label: '손해보험사', items: [
        ['삼성화재'], ['현대해상'], ['DB손해보험'], ['KB손해보험'], ['메리츠화재'],
        ['한화손해보험'], ['롯데손해보험'], ['흥국화재'], ['하나손해보험'],
        ['AXA손해보험'], ['AIG손해보험'], ['카카오페이손해보험'], ['신한EZ손해보험'],
        ['라이나손해보험', '라이나손해보험 (에이스아메리칸화재해상)']
      ] },
      { label: '생명보험사', items: [
        ['NH농협생명'], ['삼성생명'], ['한화생명'], ['교보생명'], ['신한라이프'],
        ['KB라이프생명'], ['iM라이프'], ['동양생명'], ['ABL생명'], ['메트라이프생명'],
        ['흥국생명'], ['미래에셋생명'], ['DB생명'], ['KDB생명'], ['라이나생명'],
        ['처브라이프생명'], ['AIA생명'], ['푸본현대생명'], ['BNP파리바카디프생명'],
        ['하나생명'], ['교보라이프플래닛'], ['IBK연금보험']
      ] },
      { label: '보증·특수', items: [
        ['서울보증보험', '서울보증보험 (SGI·보증보험)'],
        ['코리안리재보험', '코리안리재보험 (개인 계약 없음)'],
        ['마이브라운반려동물전문보험', '마이브라운 (반려동물 전용)']
      ] },
      { label: '합병·계약이전 (기존 계약)', items: [
        ['예별손해보험', '예별손해보험 (구 MG손해보험 계약 승계)'],
        ['MG손해보험', 'MG손해보험 (계약 이전 완료 → 예별손해보험)'],
        ['캐롯손해보험', '캐롯손해보험 (2025.10 한화손해보험에 합병)']
      ] },
      { label: '공제·우체국보험', items: [
        ['우체국보험'], ['새마을금고공제'], ['신협공제'], ['수협공제'], ['산림조합공제'],
        ['한국교직원공제회'], ['군인공제회'], ['대한지방행정공제회'], ['경찰공제회'],
        ['소방공제회'], ['한국과학기술인공제회']
      ] }
    ],
    /* 그룹 밖 하단 옵션 — 공통 기준 / 직접 입력 */
    insurerLast: [
      ['공통', '공통 기준 (보험사를 모를 때)'],
      [CUSTOM_INSURER, '직접 입력 (목록에 없을 때)']
    ],
    products: ['NH헤아림 3.10.10', 'NH가성비굿', 'NH5.10.5 굿플러스', '종합건강보험',
      '어린이보험', '종신·정기보험'],
    /* NH농협손해보험이 아닌 보험사를 골랐을 때 보여 주는 상품 목록 */
    productsOther: ['종합건강보험', '어린이보험', '종신·정기보험'],
    riders: ['암진단비', '뇌혈관질환 진단비', '뇌졸중·뇌출혈 진단비', '허혈성심장질환 진단비',
      '급성심근경색증 진단비', '질병수술비', '암수술비', '질병입원일당', '질병통원비', '후유장해'],
    types: ['진단', '수술', '입원', '통원', '후유장해'],
    quick: {
      '입원': [10000, 30000, 50000, 100000],
      '통원': [100000, 200000, 300000],
      'default': [10000000, 30000000, 50000000, 100000000]
    }
  };

  var SAMPLE = {
    year: '2026', month: '4', insurer: 'NH농협손해보험', product: 'NH헤아림 3.10.10',
    riders: ['암진단비'], amount: 30000000, type: '진단', detail: '일반암'
  };

  /* 청구 준비 서류 — 치료 유형별 */
  var DOCS = {
    '진단': '진단서(진단확정일 기재) · 조직검사 결과지 · 진료비 영수증',
    '수술': '수술확인서 · 진단서 · 입·퇴원확인서',
    '입원': '입·퇴원확인서 · 진단서 · 진료비 영수증',
    '통원': '진료비 영수증 · 처방전 · 진단서(필요 시)',
    '후유장해': '장해진단서(치료 종결 후) · 진단서 · 신분확인 서류'
  };

  /* ---------------- 상태 ---------------- */
  var RULES = [];
  var SOURCE = { kind: 'fallback', count: 0, note: '' };
  var sampleMode = true;

  /* ---------------- DOM ---------------- */
  var dlg, pill, card, cardClose, widget, form, yearEl, monthEl, insurerEl, productEl, ridersEl, amountEl,
    quickEl, typesEl, detailEl, extraWrap, extraLabel, extraEl, extraUnit,
    customWrap, customEl,
    errorEl, resultEl, totalEl, totalSubEl, sampleEl, staleEl, detailWrapEl, sourceEl;
  var lastTrigger = null;
  var FIXES = [];
  var hasCalc = false;
  var calcTimer = null;

  /* ---------------- 유틸 ---------------- */
  function norm(v) {
    return String(v == null ? '' : v).replace(/[\s_()·・]/g, '').toLowerCase();
  }

  function splitList(v) {
    return String(v == null ? '' : v).split(/[|,;\/]/).map(function (s) { return s.trim(); })
      .filter(function (s) { return s; });
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function comma(n) {
    return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  }

  function wonText(n) {
    return comma(n) + '원';
  }

  function manText(n) {
    if (!n) return null;
    if (n >= 100000000 && n % 10000 === 0) {
      var eok = Math.floor(n / 100000000);
      var rest = Math.round((n % 100000000) / 10000);
      return comma(eok) + '억' + (rest ? ' ' + comma(rest) + '만원' : '원');
    }
    if (n >= 10000 && n % 10000 === 0) return comma(n / 10000) + '만원';
    return null;
  }

  function pad2(v) {
    return ('0' + String(v)).slice(-2);
  }

  function ym(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var m = s.match(/^(\d{4})[.\-\/년\s]*(\d{1,2})?/);
    if (!m) return '';
    return m[1] + '-' + pad2(m[2] || '1');
  }

  function isActive(rule) {
    var v = norm(rule['사용여부']);
    return !(v === 'n' || v === 'no' || v === 'false' || v === '0' || v === '미사용');
  }

  function listHas(listValue, value) {
    var items = splitList(listValue).map(norm);
    if (!items.length) return true;
    var nv = norm(value);
    for (var i = 0; i < items.length; i++) {
      if (items[i] === nv || items[i] === '기타' || items[i] === '전체') return true;
    }
    return false;
  }

  function inPeriod(date, rule) {
    var start = ym(rule['가입시기_시작']);
    var end = ym(rule['가입시기_종료']);
    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
  }

  function matchProduct(keywords, product) {
    var list = splitList(keywords);
    if (!list.length) return true;
    var np = norm(product);
    for (var i = 0; i < list.length; i++) {
      var nk = norm(list[i]);
      if (!nk) continue;
      if (np.indexOf(nk) !== -1 || nk.indexOf(np) !== -1) return true;
    }
    return false;
  }

  function matchInsurer(ruleInsurer, insurer) {
    var list = splitList(ruleInsurer);
    if (!list.length) return true;
    var ni = norm(insurer);
    for (var i = 0; i < list.length; i++) {
      var n = norm(list[i]);
      if (n === '공통' || n === '전체') return true;
      if (n === ni) return true;
    }
    return false;
  }

  function isCommonInsurer(ruleInsurer) {
    var list = splitList(ruleInsurer);
    if (!list.length) return true;
    for (var i = 0; i < list.length; i++) {
      var n = norm(list[i]);
      if (n === '공통' || n === '전체') return true;
    }
    return false;
  }

  /* ---------------- 계산식 ---------------- */
  function evalExpr(expr, vars) {
    var s = String(expr == null ? '' : expr).replace(/^=/, '').trim();
    while (/(\d),(\d)/.test(s)) s = s.replace(/(\d),(\d)/g, '$1$2');
    if (!s) return null;
    if (!/^[0-9+\-*/().,\sA-Za-z가-힣_]*$/.test(s)) return null;
    var names = Object.keys(vars);
    try {
      var fn = new Function(names.join(','), 'MIN', 'MAX', 'ROUND',
        'return (' + s + ');');
      var args = names.map(function (k) { return vars[k]; }).concat([
        Math.min, Math.max, function (x) { return Math.round(x); }
      ]);
      var out = fn.apply(null, args);
      if (typeof out !== 'number' || !isFinite(out)) return null;
      return out;
    } catch (e) {
      return null;
    }
  }

  function exprText(rule, ctx, value) {
    var expr = String(rule['지급률_또는_계산식'] == null ? '' : rule['지급률_또는_계산식'])
      .replace(/^=/, '').replace(/\s+/g, '');
    var m;
    if (norm(rule['지급방식']) === '한도') {
      return '1회 한도 기준' + (value ? ' · 최대 ' + comma(value) + '원' : '');
    }
    if ((m = expr.match(/^가입금액\*([0-9.]+)$/))) {
      return '가입금액 ' + comma(ctx['가입금액']) + '원 × ' + m[1];
    }
    if (expr === '가입금액*입원일수') {
      return '1일 ' + comma(ctx['가입금액']) + '원 × ' + ctx['입원일수'] + '일';
    }
    if (expr === '가입금액*장해율') {
      return '가입금액 ' + comma(ctx['가입금액']) + '원 × 장해율 ' + Math.round(ctx['장해율'] * 100) + '%';
    }
    return expr ? '계산식 ' + expr : '계산식 없음';
  }

  /* ---------------- 기준표 로드 ---------------- */
  function normalizeRows(rows) {
    if (!rows || !rows.length) return [];
    var first = rows[0];
    var keys = Object.keys(first);

    // 1) 헤더가 열 이름으로 이미 들어온 경우
    var hasHeaderKey = keys.some(function (k) { return norm(k) === '규칙id'; });
    if (hasHeaderKey) {
      return rows.map(function (r) {
        var o = {};
        HEADERS.forEach(function (h) { o[h] = r[k(h)] == null ? '' : String(r[k(h)]); });
        return o;
      }).filter(function (o) { return String(o['규칙ID']).trim(); });
    }

    function k(header) {
      for (var i = 0; i < keys.length; i++) {
        if (norm(keys[i]) === norm(header)) return keys[i];
      }
      return null;
    }

    // 2) 첫 행이 헤더 행인 경우
    var firstIsHeader = keys.some(function (key) {
      var v = norm(first[key]);
      return v === '규칙id' || v === 'ruleid';
    });

    var out = [];
    rows.forEach(function (r, idx) {
      if (firstIsHeader && idx === 0) return;
      var o = {};
      HEADERS.forEach(function (h, col) {
        var val = '';
        if (firstIsHeader) {
          for (var c = 0; c < keys.length; c++) {
            if (norm(first[keys[c]]) === norm(h)) { val = r[keys[c]]; break; }
          }
        } else {
          val = r['col' + col];
        }
        o[h] = val == null ? '' : String(val);
      });
      out.push(o);
    });
    return out.filter(function (o) { return String(o['규칙ID']).trim(); });
  }

  function parseGviz(text) {
    if (!text) return [];
    var start = text.indexOf('{');
    var end = text.lastIndexOf('}');
    if (start < 0 || end <= start) return [];
    var payload;
    try {
      payload = JSON.parse(text.slice(start, end + 1));
    } catch (e) {
      return [];
    }
    if (payload.status && payload.status !== 'ok') return [];
    var table = payload.table;
    if (!table || !table.rows || !table.rows.length) return [];

    var labels = (table.cols || []).map(function (c) {
      return c ? String(c.label || c.id || '') : '';
    });
    var rows = table.rows.map(function (row) {
      var o = {};
      (row.c || []).forEach(function (cell, i) {
        var v = '';
        if (cell) {
          if (cell.f != null && cell.f !== '') v = cell.f;
          else if (cell.v != null) v = cell.v;
        }
        o[labels[i] ? labels[i] : ('col' + i)] = v;
      });
      return o;
    }).filter(function (o) {
      return Object.keys(o).some(function (key) { return String(o[key]).trim(); });
    });
    return normalizeRows(rows);
  }

  function loadRules() {
    if (!SHEET_ID) { applyRules(FALLBACK_RULES, 'fallback'); return; }
    var ctrl = null;
    var timer = null;
    try {
      if (typeof AbortController === 'function') ctrl = new AbortController();
    } catch (e) { ctrl = null; }

    var opts = { credentials: 'omit', cache: 'no-store' };
    if (ctrl) {
      opts.signal = ctrl.signal;
      timer = window.setTimeout(function () { ctrl.abort(); }, FETCH_TIMEOUT);
    }

    fetch(SHEET_URL, opts).then(function (res) {
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return res.text();
    }).then(function (text) {
      window.clearTimeout(timer);
      var rows = parseGviz(text);
      if (!rows.length) throw new Error('empty');
      applyRules(rows, 'sheet');
    }).catch(function () {
      window.clearTimeout(timer);
      applyRules(FALLBACK_RULES, 'fallback');
    });
  }

  function applyRules(rows, kind) {
    RULES = (rows || []).filter(isActive);
    SOURCE = { kind: kind, count: RULES.length };
    updateSource();
    buildQuick();
    refreshTypes();
    refreshDetails();
  }

  function updateSource() {
    if (!sourceEl) return;
    /* 화면에는 고객 안내 문구만 남기고, 내부 연동 상태(시트/내장)는 표시하지 않습니다. */
    sourceEl.title = '가입 시기·보험사·상품별 일반 약관을 기준으로 계산합니다.';
  }

  /* ---------------- 폼 구성 ---------------- */
  function opt(value, label) {
    return '<option value="' + esc(value) + '">' + esc(label || value) + '</option>';
  }

  /* ---------------- 보험사 '직접 입력' ---------------- */
  function isCustomInsurer() {
    return !!insurerEl && insurerEl.value === CUSTOM_INSURER;
  }

  function customInsurerText() {
    return customEl ? String(customEl.value || '').replace(/\s+/g, ' ').trim() : '';
  }

  function syncInsurerCustom(focus) {
    if (!customWrap) return;
    var on = isCustomInsurer();
    customWrap.hidden = !on;
    if (!on && customEl) {
      customEl.classList.remove('is-empty');
      customEl.setAttribute('aria-invalid', 'false');
    }
    if (on && focus) customEl.focus({ preventScroll: true });
  }

  function fillInsurers() {
    function one(it) { return opt(it[0], it[1] || it[0]); }
    var html = CATALOG.insurerFirst.map(function (v) { return opt(v); }).join('');
    html += CATALOG.insurerGroups.map(function (g) {
      return '<optgroup label="' + esc(g.label) + '">' + g.items.map(one).join('') + '</optgroup>';
    }).join('');
    html += CATALOG.insurerLast.map(one).join('');
    insurerEl.innerHTML = html;
  }

  /* 보험사에 맞는 상품 목록만 보여 줍니다(NH농협손해보험 = 자사 상품, 그 밖 = 일반 상품 종류) */
  function productList() {
    return (insurerEl && norm(insurerEl.value) === norm(NH_INSURER))
      ? CATALOG.products : CATALOG.productsOther;
  }

  function fillProducts(keep) {
    if (!productEl) return;
    var list = productList();
    var prev = keep == null ? productEl.value : keep;
    productEl.innerHTML = list.map(function (v) { return opt(v); }).join('');
    if (prev && list.indexOf(prev) !== -1) productEl.value = prev;
    else productEl.selectedIndex = 0;
  }

  function fillSelects() {
    var now = new Date();
    var thisYear = now.getFullYear();
    var years = [], months = [];
    for (var y = thisYear; y >= 1980; y--) years.push(opt(String(y), String(y) + '년'));
    for (var m = 1; m <= 12; m++) months.push(opt(String(m), String(m) + '월'));
    yearEl.innerHTML = years.join('');
    monthEl.innerHTML = months.join('');
    fillInsurers();
    fillProducts();

    ridersEl.innerHTML = CATALOG.riders.map(function (v) {
      return '<label class="cf-chip"><input type="checkbox" name="cfRider" value="' + esc(v) + '"><span>' +
        esc(v) + '</span></label>';
    }).join('');

    typesEl.innerHTML = CATALOG.types.map(function (v) {
      return '<label><input type="radio" name="cfType" value="' + esc(v) + '"><span>' + esc(v) + '</span></label>';
    }).join('');
  }

  function buildQuick() {
    if (!quickEl) return;
    var type = currentType();
    var list = CATALOG.quick[type] || CATALOG.quick['default'];
    quickEl.innerHTML = list.map(function (v) {
      return '<button type="button" data-amount="' + v + '">' + quickLabel(v) + '</button>';
    }).join('');
  }

  function quickLabel(v) {
    var man = Number(v) / 10000;
    if (man >= 10000) {
      var eok = man / 10000;
      return (eok % 1 === 0 ? eok : eok.toFixed(1)) + '억원';
    }
    if (man >= 1000) {
      var cheon = man / 1000;
      return (cheon % 1 === 0 ? cheon : cheon.toFixed(1)) + '천만원';
    }
    return comma(man) + '만원';
  }

  function currentType() {
    var el = typesEl ? typesEl.querySelector('input[name="cfType"]:checked') : null;
    return el ? el.value : '';
  }

  function selectedRiders() {
    if (!ridersEl) return [];
    return Array.prototype.slice.call(ridersEl.querySelectorAll('input:checked'))
      .map(function (el) { return el.value; });
  }

  function detailPool(input) {
    var seen = [];
    RULES.forEach(function (r) {
      if (norm(r['치료유형']) !== norm(input.type)) return;
      if (input.riders.length) {
        var hit = input.riders.some(function (v) { return norm(v) === norm(r['가입특약']); });
        if (!hit) return;
      } else {
        return;
      }
      var d = String(r['치료세부내용'] || '').trim();
      if (!d) return;
      if (seen.some(function (v) { return norm(v) === norm(d); })) return;
      seen.push(d);
    });
    return seen;
  }

  function refreshDetails() {
    if (!detailEl) return;
    var input = { type: currentType(), riders: selectedRiders() };
    var pool = detailPool(input);
    var keep = detailEl.value;

    if (!input.riders.length) {
      detailEl.innerHTML = '<option value="">먼저 가입 특약을 골라 주세요</option>';
      detailEl.disabled = true;
      return;
    }
    if (!input.type) {
      detailEl.innerHTML = '<option value="">치료 유형을 골라 주세요</option>';
      detailEl.disabled = true;
      return;
    }
    detailEl.disabled = false;
    if (!pool.length) {
      detailEl.innerHTML = '<option value="">이 조합의 기준 규칙이 아직 없습니다</option>';
      return;
    }
    detailEl.innerHTML = pool.map(function (v) { return opt(v); }).join('');
    if (pool.some(function (v) { return norm(v) === norm(keep); })) detailEl.value = keep;
  }

  function refreshTypes() {
    if (!typesEl) return;
    Array.prototype.slice.call(typesEl.querySelectorAll('input[name="cfType"]'))
      .forEach(function (el) { el.disabled = false; });
  }

  function refreshExtra() {
    var type = currentType();
    if (type === '입원') {
      extraWrap.hidden = false;
      extraLabel.textContent = '입원일수';
      extraUnit.textContent = '일';
      extraEl.setAttribute('min', '1');
      extraEl.setAttribute('step', '1');
      if (!extraEl.value || Number(extraEl.value) > 365) extraEl.value = '7';
    } else if (type === '후유장해') {
      extraWrap.hidden = false;
      extraLabel.textContent = '장해율';
      extraUnit.textContent = '%';
      extraEl.setAttribute('min', '3');
      extraEl.setAttribute('step', '1');
      if (!extraEl.value || Number(extraEl.value) > 100) extraEl.value = '30';
    } else {
      extraWrap.hidden = true;
    }
  }

  /* ---------------- 입력 읽기 ---------------- */
  function parseAmount(v) {
    var digits = String(v == null ? '' : v).replace(/[^0-9]/g, '');
    return digits ? parseInt(digits, 10) : 0;
  }

  function readInput() {
    var type = currentType();
    var days = 1, rate = 0;
    if (type === '입원') days = Math.max(1, parseInt(extraEl.value, 10) || 1);
    if (type === '후유장해') rate = Math.min(100, Math.max(0, parseFloat(extraEl.value) || 0)) / 100;
    return {
      date: ym(yearEl.value + '-' + monthEl.value),
      year: yearEl.value,
      month: monthEl.value,
      insurer: isCustomInsurer() ? customInsurerText() : insurerEl.value,
      customInsurer: isCustomInsurer(),
      product: productEl.value,
      riders: selectedRiders(),
      amount: parseAmount(amountEl.value),
      type: type,
      detail: detailEl.value,
      days: days,
      rate: rate
    };
  }

  function validate(input) {
    if (input.customInsurer && !input.insurer) {
      return '보험사명을 직접 입력해 주세요. 이름을 비워 두면 계산할 수 없습니다.';
    }
    if (!input.riders.length) return '가입 특약을 하나 이상 골라 주세요.';
    if (!input.amount) return '가입 금액을 숫자로 입력해 주세요.';
    if (!input.type) return '치료 유형을 골라 주세요.';
    if (!input.detail) return '치료 세부 내용을 골라 주세요.';
    return '';
  }

  /* ---------------- 계산 ---------------- */
  function rulesFor(rider, input) {
    var hit = RULES.filter(function (r) {
      if (norm(r['가입특약']) !== norm(rider)) return false;
      if (!matchInsurer(r['보험사'], input.insurer)) return false;
      if (!matchProduct(r['가입상품_키워드'], input.product)) return false;
      if (!inPeriod(input.date, r)) return false;
      if (!listHas(r['치료유형'], input.type)) return false;
      if (!listHas(r['치료세부내용'], input.detail)) return false;
      return true;
    });
    if (!hit.length) return hit;
    var specific = hit.filter(function (r) { return !isCommonInsurer(r['보험사']); });
    return specific.length ? specific : hit;
  }

  function refRulesFor(rider, input) {
    return RULES.filter(function (r) {
      if (norm(r['가입특약']) !== norm(rider)) return false;
      if (!matchInsurer(r['보험사'], input.insurer)) return false;
      if (!matchProduct(r['가입상품_키워드'], input.product)) return false;
      if (!inPeriod(input.date, r)) return false;
      if (!listHas(r['치료유형'], input.type)) return false;
      if (norm(r['치료세부내용']) === norm(input.detail)) return false;
      return true;
    }).filter(function (r) {
      return isCommonInsurer(r['보험사']) ||
        input.insurer === splitList(r['보험사'])[0];
    });
  }

  /* ---------------- 금액이 안 나올 때: 이유 찾기 + 바로 바꿔 계산 ---------------- */
  /* 한 항목만 빼고 맞춰 봤을 때 걸리는 규칙 수 — 어느 항목 때문에 막혔는지 찾는 데 씁니다 */
  function relaxMatchCount(input, relax) {
    var n = 0;
    input.riders.forEach(function (rider) {
      RULES.forEach(function (r) {
        if (relax !== 'rider' && norm(r['가입특약']) !== norm(rider)) return;
        if (relax !== 'insurer' && !matchInsurer(r['보험사'], input.insurer)) return;
        if (relax !== 'product' && !matchProduct(r['가입상품_키워드'], input.product)) return;
        if (relax !== 'period' && !inPeriod(input.date, r)) return;
        if (relax !== 'type' && !listHas(r['치료유형'], input.type)) return;
        if (relax !== 'detail' && !listHas(r['치료세부내용'], input.detail)) return;
        n++;
      });
    });
    return n;
  }

  function emptyReason(input) {
    if (!RULES.length) return '지급 기준표를 불러오지 못했습니다. 잠시 뒤 다시 열어 주세요.';
    var riderExists = input.riders.some(function (rider) {
      return RULES.some(function (r) { return norm(r['가입특약']) === norm(rider); });
    });
    if (!riderExists) {
      return '고르신 특약의 지급 기준이 기준표에 아직 없습니다.';
    }
    if (relaxMatchCount(input, 'period') > 0) {
      return '가입 시기 ' + esc(input.year + '년 ' + Number(input.month) + '월') +
        '에 맞는 기준이 없습니다. 지금 기준표에는 공통 기준 2000~2025년 가입분과 NH농협손해보험 2026년 가입분이 들어 있습니다.';
    }
    if (relaxMatchCount(input, 'product') > 0) {
      return '고르신 상품(' + esc(input.product) + ')에 맞는 기준이 없습니다. 상품명이 아니라 종류(종합건강보험·어린이보험·종신·정기보험)로 찾습니다.';
    }
    if (relaxMatchCount(input, 'insurer') > 0) {
      return '지금은 NH농협손해보험과 공통 기준만 등록되어 있어 ' + esc(input.insurer) + ' 기준이 없습니다.';
    }
    if (relaxMatchCount(input, 'type') > 0) {
      return '치료 유형 ' + esc(input.type) + '에 맞는 지급 기준이 없습니다.';
    }
    if (relaxMatchCount(input, 'detail') > 0) {
      return '치료 세부 내용 ' + esc(input.detail) + '에 맞는 지급 기준이 없습니다.';
    }
    return '선택하신 조건과 맞는 지급 기준이 기준표에 아직 없습니다.';
  }

  function cloneInput(input, changes) {
    var c = {};
    for (var k in input) {
      if (Object.prototype.hasOwnProperty.call(input, k)) c[k] = input[k];
    }
    if (changes.insurer != null) { c.insurer = changes.insurer; c.customInsurer = false; }
    if (changes.product != null) c.product = changes.product;
    if (changes.year != null) {
      c.year = changes.year; c.month = changes.month;
      c.date = ym(changes.year + '-' + changes.month);
    }
    if (changes.type != null) c.type = changes.type;
    if (changes.detail != null) c.detail = changes.detail;
    return c;
  }

  function inputHasRules(input) {
    for (var i = 0; i < input.riders.length; i++) {
      if (rulesFor(input.riders[i], input).length) return true;
    }
    return false;
  }

  var FIX_DATES = [['2025', '12'], ['2019', '6'], ['2026', '6']];

  function fixLabel(changes) {
    var has = function (k) { return changes[k] != null; };
    var dateText = has('year') ? changes.year + '년 ' + Number(changes.month) + '월' : '';
    if (has('year') && !has('product') && !has('insurer') && !has('type')) {
      return '가입 시기를 ' + dateText + '로 바꿔 계산';
    }
    if (!has('year') && has('product') && !has('insurer') && !has('type')) {
      return '상품을 ' + changes.product + '으로 바꿔 계산';
    }
    if (!has('year') && !has('product') && has('insurer') && !has('type')) {
      return '보험사를 ' + changes.insurer + '으로 바꿔 계산';
    }
    if (!has('year') && !has('product') && !has('insurer') && has('type')) {
      return '치료 유형을 ' + changes.type + '로 바꿔 계산';
    }
    var parts = [];
    if (has('insurer')) parts.push('보험사 ' + changes.insurer);
    if (has('product')) parts.push('상품 ' + changes.product);
    if (has('year')) parts.push('가입 시기 ' + dateText);
    if (has('type')) parts.push('치료 유형 ' + changes.type);
    return parts.join(' · ') + ' — 이 조건으로 계산';
  }

  /* 몇 항목만 바꾸면 바로 금액이 나오는지 찾아 둡니다(바꾸는 항목이 적은 순서) */
  function fixCandidates(input) {
    var out = [], seen = {};
    var insurerOpts = [input.insurer];
    if (norm(input.insurer) !== norm(NH_INSURER)) insurerOpts.push(NH_INSURER);
    var productOpts = [input.product];
    CATALOG.products.concat(CATALOG.productsOther).forEach(function (p) {
      if (productOpts.indexOf(p) === -1) productOpts.push(p);
    });
    var dateOpts = [{ year: input.year, month: input.month }];
    FIX_DATES.forEach(function (d) {
      if (!(d[0] === input.year && String(Number(d[1])) === String(Number(input.month)))) {
        dateOpts.push({ year: d[0], month: d[1] });
      }
    });
    var typeOpts = [input.type];
    CATALOG.types.forEach(function (t) { if (t !== input.type) typeOpts.push(t); });

    var scored = [];
    dateOpts.forEach(function (dt) {
      productOpts.forEach(function (prod) {
        insurerOpts.forEach(function (ins) {
          typeOpts.forEach(function (tp) {
            var changes = {}, score = 0;
            if (norm(ins) !== norm(input.insurer)) { changes.insurer = ins; score++; }
            if (prod !== input.product) { changes.product = prod; score++; }
            if (dt.year !== input.year || String(Number(dt.month)) !== String(Number(input.month))) {
              changes.year = dt.year; changes.month = dt.month; score++;
            }
            if (tp !== input.type) {
              var pool = detailPool({ type: tp, riders: input.riders });
              if (!pool.length) return;
              changes.type = tp; score++;
              var md = pool.indexOf(input.detail) !== -1 ? input.detail : pool[0];
              if (md !== input.detail) changes.detail = md;
            }
            if (!score) return;
            if (!inputHasRules(cloneInput(input, changes))) return;
            scored.push({ score: score, changes: changes, label: fixLabel(changes) });
          });
        });
      });
    });
    scored.sort(function (a, b) {
      var ka = a.score + (a.changes.insurer != null ? 10 : 0);
      var kb = b.score + (b.changes.insurer != null ? 10 : 0);
      return ka - kb;
    });
    var bestKey = scored.length
      ? scored[0].score + (scored[0].changes.insurer != null ? 10 : 0) : 0;
    scored.forEach(function (c) {
      /* 가장 적게 바꾸는 방법만 안내하고, 같은 종류의 변경은 한 번만 보여 줍니다 */
      if (out.length >= 2) return;
      if (c.score + (c.changes.insurer != null ? 10 : 0) > bestKey) return;
      var kind = Object.keys(c.changes).sort().join('+');
      if (seen[kind]) return;
      seen[kind] = true;
      out.push(c);
    });
    return out;
  }

  /* 고른 제안을 폼에 그대로 넣고 다시 계산 */
  function applyFix(fix) {
    var c = fix && fix.changes;
    if (!c) return;
    sampleMode = false;
    sampleEl.hidden = true;
    if (c.insurer != null) {
      insurerEl.value = c.insurer;
      syncInsurerCustom();
      fillProducts();
    }
    if (c.product != null) productEl.value = c.product;
    if (c.year != null) { yearEl.value = c.year; monthEl.value = c.month; }
    if (c.type != null) {
      Array.prototype.slice.call(typesEl.querySelectorAll('input[name="cfType"]')).forEach(function (el) {
        el.checked = norm(el.value) === norm(c.type);
      });
      refreshDetails();
      refreshExtra();
      buildQuick();
    }
    if (c.detail != null) detailEl.value = c.detail;
    runCalc();
  }

  /* 한 번 계산한 뒤에는 항목을 바꾸면 바로 다시 계산합니다(입력 중에는 잠시 기다렸다가) */
  function scheduleCalc(delay) {
    if (!hasCalc) return;
    window.clearTimeout(calcTimer);
    calcTimer = window.setTimeout(function () { runCalc(true); }, delay == null ? 140 : delay);
  }

  function runCalc(auto) {
    sampleEl.hidden = true;
    if (staleEl && !auto) staleEl.hidden = true;
    var input = readInput();
    var err = validate(input);
    var missingName = !!(input.customInsurer && !input.insurer);
    if (customEl) {
      customEl.classList.toggle('is-empty', missingName);
      customEl.setAttribute('aria-invalid', missingName ? 'true' : 'false');
    }
    if (err) {
      /* 조건을 바꾸는 중(자동 재계산)에는 오류창 대신 '다시 계산' 안내만 보입니다 */
      if (auto) {
        if (staleEl) staleEl.hidden = false;
        return;
      }
      errorEl.textContent = err;
      errorEl.hidden = false;
      return;
    }
    errorEl.hidden = true;
    if (staleEl) staleEl.hidden = true;
    hasCalc = true;

    var ctx = { '가입금액': input.amount, '입원일수': input.days, '장해율': input.rate };
    var rows = [];
    var missed = [];
    var seen = {};

    input.riders.forEach(function (rider) {
      var rs = rulesFor(rider, input);
      if (!rs.length) { missed.push(rider); return; }
      rs.forEach(function (r) {
        if (seen[r['규칙ID']]) return;
        seen[r['규칙ID']] = true;
        var value = evalExpr(r['지급률_또는_계산식'], ctx);
        rows.push({
          rider: rider,
          rule: r,
          value: value,
          calc: exprText(r, ctx, value)
        });
      });
    });

    var total = rows.reduce(function (sum, row) {
      return row.value && row.value > 0 ? sum + Math.round(row.value) : sum;
    }, 0);

    var refs = [];
    input.riders.forEach(function (rider) {
      refRulesFor(rider, input).slice(0, 2).forEach(function (r) {
        var v = evalExpr(r['지급률_또는_계산식'], ctx);
        if (v && v > 0) {
          refs.push({ rider: rider, detail: r['치료세부내용'], value: Math.round(v) });
        }
      });
    });

    renderResult({ input: input, rows: rows, total: total, refs: refs, missed: missed,
      fixes: rows.length ? [] : fixCandidates(input) });
    scrollToResult();
  }

  /* ---------------- 결과 렌더 ---------------- */
  function scrollToResult() {
    var body = dlg ? dlg.querySelector('.calc-body') : null;
    if (!body || window.innerWidth > 880) return;
    var apply = function () {
      var top = resultEl.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
      var max = body.scrollHeight - body.clientHeight;
      body.scrollTop = Math.max(0, Math.min(top - 2, max));
    };
    apply();
    window.requestAnimationFrame(apply);
    window.setTimeout(apply, 140);
  }

  function renderResult(state) {
    var total = state.total;
    var man = manText(total);

    totalEl.classList.toggle('is-empty', !total);
    if (total > 0) {
      totalEl.textContent = man || wonText(total);
      totalSubEl.innerHTML = (man ? comma(total) + '원' : '') +
        '<br>' + esc(state.input.insurer) + ' · ' + esc(state.input.product) + ' · ' +
        esc(state.input.type) + ' ' + esc(state.input.detail);
    } else {
      totalEl.textContent = '기준표에 없음';
      totalSubEl.innerHTML = emptyReason(state.input);
    }

    var html = '';

    /* 금액이 나오지 않을 때: 이유는 위에 한 줄로, 바로 고칠 수 있는 버튼을 먼저 보여 줍니다 */
    FIXES = state.fixes || [];
    if (!state.rows.length) {
      html += '<div class="cr-fix">';
      html += '<p class="cr-fix-lead">이렇게 바꾸면 바로 계산됩니다</p>';
      if (FIXES.length) {
        html += '<div class="cr-fix-btns">';
        FIXES.forEach(function (f, i) {
          html += '<button type="button" class="cr-fix-btn" data-calc-fix="' + i + '">' +
            esc(f.label) + '</button>';
        });
        html += '</div>';
        html += '<p class="cr-fix-note">누르면 그 조건으로 바꿔 바로 다시 계산합니다.</p>';
      } else {
        html += '<p class="cr-empty">가입 시기·보험사·상품을 조금 바꿔 다시 계산해 보세요.</p>';
      }
      if (state.input.customInsurer) {
        html += '<p class="cr-warn">직접 입력한 보험사는 공통 일반 약관으로 계산합니다. 공통 기준표에 없는 가입 시기·상품이면 금액이 나오지 않습니다.</p>';
      }
      html += '</div>';
    }

    if (state.rows.length) {
      html += '<p class="cr-label">담보별 예상 수령 금액</p><ul class="cr-rows">';
      state.rows.forEach(function (row) {
        var amt = row.value && row.value > 0 ? wonText(row.value) : '약관 확인 필요';
        html += '<li class="cr-row"><span class="cr-row-main"><strong>' +
          esc(row.rider) + ' · ' + esc(row.rule['치료세부내용'] || state.input.type) +
          '</strong><small>' + esc(row.calc) + ' · ' + esc(row.rule['지급방식'] || '정액') +
          '</small></span><span class="cr-row-amt">' + esc(amt) + '</span></li>';
      });
      html += '</ul>';
    }

    var checks = [];
    state.rows.forEach(function (row) {
      [row.rule['체크포인트1'], row.rule['체크포인트2']].forEach(function (c) {
        var t = String(c || '').trim();
        if (!t) return;
        if (checks.some(function (v) { return norm(v) === norm(t); })) return;
        checks.push(t);
      });
    });
    if (checks.length) {
      html += '<p class="cr-label">약관 · 청구 체크포인트</p><ol class="cr-checks">';
      checks.slice(0, 4).forEach(function (c, i) {
        html += '<li><span class="n" aria-hidden="true">' + (i + 1) + '</span><span>' + esc(c) + '</span></li>';
      });
      html += '</ol>';
      html += '<p class="cr-ask">가입일자와 보험사·상품명을 정확히 알려 주시면, 해당 약관을 확인해 꼼꼼히 체크해 드립니다.</p>';
    }

    var docs = state.input && DOCS[state.input.type];
    if (docs) {
      html += '<p class="cr-label">청구 준비 서류</p><ul class="cr-notes cr-docs"><li>' +
        esc(docs) + '</li></ul>';
    }

    var notes = [];
    state.rows.forEach(function (row) {
      var t = String(row.rule['면책_감액_주의사항'] || '').trim();
      if (!t) return;
      if (notes.some(function (v) { return norm(v) === norm(t); })) return;
      notes.push(t);
    });
    if (notes.length) {
      html += '<p class="cr-label">주의 · 감액</p><ul class="cr-notes">';
      notes.slice(0, 3).forEach(function (n) {
        html += '<li>' + esc(n) + '</li>';
      });
      html += '</ul>';
    }

    if (state.refs.length) {
      html += '<p class="cr-label">같은 특약 · 다른 치료 기준</p><ul class="cr-ref">';
      state.refs.slice(0, 3).forEach(function (r) {
        html += '<li><span>' + esc(r.rider) + ' · ' + esc(r.detail) + '</span><strong>' +
          esc(wonText(r.value)) + '</strong></li>';
      });
      html += '</ul>';
    }

    if (state.missed.length && state.rows.length) {
      html += '<p class="cr-label">확인 필요</p><ul class="cr-notes">';
      html += '<li>' + esc(state.missed.join(', ')) + ' — 선택한 치료 유형(' + esc(state.input.type) +
        ')에 해당하는 지급 기준이 없습니다. 이 특약의 지급 사유를 약관에서 확인해 주세요.</li></ul>';
    }

    html += '<p class="cr-empty cr-foot">예상 금액이며, 실제 지급은 약관·인수 조건·청구 내용에 따릅니다.</p>';

    detailWrapEl.innerHTML = html;
  }

  /* ---------------- 이벤트 ---------------- */
  /* ---------------- 알약 버튼 ↔ 웜골드 카드 ---------------- */
  function openCard() {
    if (!card || !pill || !widget) return;
    card.hidden = false;
    widget.classList.add('is-open');
    pill.setAttribute('aria-expanded', 'true');
    if (cardClose) cardClose.focus({ preventScroll: true });
  }

  function closeCard(focusPill) {
    if (!card || !pill || !widget) return;
    if (card.hidden) return;
    card.hidden = true;
    widget.classList.remove('is-open');
    pill.setAttribute('aria-expanded', 'false');
    if (focusPill) pill.focus({ preventScroll: true });
  }

  function openDialog(trigger) {
    if (!dlg) return;
    closeCard(false);
    if (trigger && typeof trigger.focus === 'function') lastTrigger = trigger;
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    document.documentElement.classList.add('calc-open');
    var btn = dlg.querySelector('[data-calc-close]');
    if (btn) btn.focus({ preventScroll: true });
    if (sampleMode) {
      sampleEl.hidden = false;
      runCalc();
      sampleEl.hidden = false;
    }
  }

  /* 모달을 연 버튼으로 포커스 복귀 (카드가 접혔으면 알약 버튼으로) */
  function restoreFocus() {
    var t = lastTrigger;
    if (!t || !document.contains(t) || t.hidden || t.offsetParent === null) {
      t = pill || null;
    }
    if (t) t.focus({ preventScroll: true });
  }

  function closeDialog() {
    if (!dlg) return;
    if (typeof dlg.close === 'function') dlg.close();
    else dlg.removeAttribute('open');
    document.documentElement.classList.remove('calc-open');
    restoreFocus();
  }

  function fillSample() {
    yearEl.value = SAMPLE.year;
    monthEl.value = SAMPLE.month;
    insurerEl.value = SAMPLE.insurer;
    syncInsurerCustom();
    productEl.value = SAMPLE.product;
    Array.prototype.slice.call(ridersEl.querySelectorAll('input')).forEach(function (el) {
      el.checked = SAMPLE.riders.indexOf(el.value) !== -1;
    });
    amountEl.value = comma(SAMPLE.amount);
    var typeEl = typesEl.querySelector('input[value="' + SAMPLE.type + '"]');
    if (typeEl) typeEl.checked = true;
    refreshTypes();
    refreshDetails();
    refreshExtra();
    detailEl.value = SAMPLE.detail;
  }

  function bind() {
    dlg = document.getElementById('calcDialog');
    pill = document.getElementById('calcPill');
    card = document.getElementById('calcCard');
    cardClose = document.getElementById('calcCardClose');
    widget = document.getElementById('calcWidget');
    form = document.getElementById('calcForm');
    yearEl = document.getElementById('cfYear');
    monthEl = document.getElementById('cfMonth');
    insurerEl = document.getElementById('cfInsurer');
    customWrap = document.getElementById('cfCustomWrap');
    customEl = document.getElementById('cfInsurerCustom');
    productEl = document.getElementById('cfProduct');
    ridersEl = document.getElementById('cfRiders');
    amountEl = document.getElementById('cfAmount');
    quickEl = document.getElementById('cfQuick');
    typesEl = document.getElementById('cfTypes');
    detailEl = document.getElementById('cfDetail');
    extraWrap = document.getElementById('cfExtra');
    extraLabel = document.getElementById('cfExtraLabel');
    extraEl = document.getElementById('cfDaysOrRate');
    extraUnit = document.getElementById('cfExtraUnit');
    errorEl = document.getElementById('calcError');
    resultEl = document.getElementById('calcResult');
    totalEl = document.getElementById('crTotal');
    totalSubEl = document.getElementById('crTotalSub');
    sampleEl = document.getElementById('crSample');
    staleEl = document.getElementById('crStale');
    detailWrapEl = document.getElementById('crDetailWrap');
    sourceEl = document.getElementById('crSource');
    if (!dlg || !form) return;

    fillSelects();
    buildQuick();
    fillSample();

    if (pill) pill.addEventListener('click', openCard);
    if (cardClose) cardClose.addEventListener('click', function () { closeCard(true); });

    document.querySelectorAll('[data-calc-open]').forEach(function (el) {
      el.addEventListener('click', function () { openDialog(el); });
    });

    dlg.addEventListener('click', function (e) {
      if (e.target === dlg) closeDialog();
    });
    dlg.querySelectorAll('[data-calc-close]').forEach(function (btn) {
      btn.addEventListener('click', closeDialog);
    });
    dlg.addEventListener('close', function () {
      document.documentElement.classList.remove('calc-open');
    });

    insurerEl.addEventListener('change', function () {
      syncInsurerCustom(true);
      /* 보험사를 바꾸면 그 보험사에 있는 상품 목록으로 다시 채웁니다
         (예: 삼성화재를 고르면 NH 전용 상품명이 사라지고 종합건강보험 등이 남습니다) */
      fillProducts();
      refreshDetails();
      refreshExtra();
      buildQuick();
      if (errorEl) errorEl.hidden = true;
      scheduleCalc();
    });

    if (customEl) {
      customEl.addEventListener('input', function () {
        sampleMode = false;
        sampleEl.hidden = true;
        if (customInsurerText()) {
          customEl.classList.remove('is-empty');
          customEl.setAttribute('aria-invalid', 'false');
        }
        if (errorEl && !errorEl.hidden) errorEl.hidden = true;
        scheduleCalc(450);
      });
    }

    ridersEl.addEventListener('change', function () {
      sampleMode = false;
      sampleEl.hidden = true;
      refreshTypes();
      refreshDetails();
      refreshExtra();
      scheduleCalc();
    });

    typesEl.addEventListener('change', function () {
      sampleMode = false;
      sampleEl.hidden = true;
      refreshDetails();
      refreshExtra();
      buildQuick();
      scheduleCalc();
    });

    quickEl.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-amount]');
      if (!btn) return;
      amountEl.value = comma(parseInt(btn.getAttribute('data-amount'), 10));
      sampleMode = false;
      sampleEl.hidden = true;
      scheduleCalc();
    });

    amountEl.addEventListener('input', function () {
      var digits = amountEl.value.replace(/[^0-9]/g, '');
      amountEl.value = digits ? comma(parseInt(digits, 10)) : '';
      sampleMode = false;
      sampleEl.hidden = true;
      scheduleCalc(500);
    });

    [yearEl, monthEl, insurerEl, productEl, detailEl].forEach(function (el) {
      el.addEventListener('change', function () {
        sampleMode = false;
        sampleEl.hidden = true;
        scheduleCalc();
      });
    });

    extraEl.addEventListener('input', function () {
      sampleMode = false;
      sampleEl.hidden = true;
      scheduleCalc(400);
    });

    detailWrapEl.addEventListener('click', function (e) {
      var btn = e.target.closest ? e.target.closest('button[data-calc-fix]') : null;
      if (!btn) return;
      applyFix(FIXES[parseInt(btn.getAttribute('data-calc-fix'), 10)]);
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      sampleMode = false;
      runCalc();
    });

    form.addEventListener('reset', function () {
      window.setTimeout(function () {
        sampleMode = false;
        hasCalc = false;
        if (staleEl) staleEl.hidden = true;
        sampleEl.hidden = true;
        errorEl.hidden = true;
        totalEl.classList.add('is-empty');
        totalEl.textContent = '—';
        totalSubEl.innerHTML = '왼쪽 항목을 고르고 <strong>수령예상 보험금 계산</strong>을 누르면 여기에 표시됩니다.';
        detailWrapEl.innerHTML = '';
        refreshTypes();
        refreshDetails();
        refreshExtra();
        buildQuick();
        if (customEl) customEl.value = '';
        if (insurerEl) insurerEl.value = CATALOG.insurerFirst[0];
        syncInsurerCustom();
      }, 0);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (dlg.open) { closeDialog(); return; }
      if (card && !card.hidden) closeCard(true);
    });

    loadRules();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bind);
  } else {
    bind();
  }
})();
