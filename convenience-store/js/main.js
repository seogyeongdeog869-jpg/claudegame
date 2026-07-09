/* ============================================================
   클로드마트 24 — 메인 루프 / 입력
   ============================================================ */
'use strict';

(function boot(){
  loadGame();
  ensureShelves();
  UI.init();

  // 오프라인 진행 정산
  const off = applyOffline();
  if (off) setTimeout(() => UI.welcomeBack(off), 400);

  // 첫 방문 안내
  if (S.stats.ordersPlaced === 0 && S.stats.itemsSold === 0){
    setTimeout(() => {
      UI.showModal(`
        <h3>🏪 클로드마트 24에 오신 것을 환영해요!</h3>
        <div class="msub">
          당신은 오늘부터 편의점 점주!<br><br>
          <b>1.</b> 🚚 <b>[발주]</b> 탭에서 상품을 주문하고<br>
          <b>2.</b> 📦 배송이 오면 <b>진열대를 클릭</b>해 채우고<br>
          <b>3.</b> 🧾 손님이 오면 <b>계산대 탭</b> · <b>🧾 계산 버튼</b> · <b>스페이스바</b>로 계산!<br><br>
          빠르게 연속 계산하면 <b style="color:var(--gold)">⚡콤보 팁</b>이 터져요.<br>
          돈을 모아 직원을 고용하면 <b style="color:var(--blue)">완전 자동화</b>도 가능!
        </div>
        <div class="mbtns"><button class="btn wide gold" data-mact="close">개업하기! 🎉</button></div>
      `);
    }, 300);
  }

  /* ---------- 캔버스 입력 ---------- */
  let toastCooldown = 0;
  CV.addEventListener('pointerdown', e => {
    SND.ensure();
    const { x, y } = canvasPos(e);

    // 1) 계산대
    const r = pickRegister(x, y);
    if (r >= 0){
      if (!manualScan(r)){
        // 스캔할 손님이 없음 → 가벼운 피드백
        FX.text(x, y - 10, '손님 없음', '#8f9ab5', 13);
      }
      return;
    }

    // 3) 진열대
    const si = pickShelf(x, y);
    if (si >= 0){
      const sh = S.shelves[si];
      if (!sh) return;
      if (!sh.pid){
        UI.chooseProduct(si);
      } else if ((S.wh[sh.pid] || 0) > 0 && sh.stock < shelfCap()){
        restockShelf(si);
      } else if (sh.stock >= shelfCap()){
        FX.text(x, y - 10, '가득 참!', '#3ddc97', 13);
      } else {
        // 창고에 재고 없음
        const now = performance.now();
        if (now - toastCooldown > 1600){
          toastCooldown = now;
          UI.toast(`🏬 ${prodById(sh.pid).name} 창고 재고가 없어요 — 발주하세요!`, 'red');
        }
        SND.error();
      }
      return;
    }
  });

  // 우클릭으로 진열대 상품 변경
  CV.addEventListener('contextmenu', e => {
    e.preventDefault();
    const { x, y } = canvasPos(e);
    const si = pickShelf(x, y);
    if (si >= 0) UI.chooseProduct(si);
  });

  /* ---------- 키보드 ---------- */
  window.addEventListener('keydown', e => {
    if (e.code === 'Space'){
      e.preventDefault();
      manualScan();
    }
  });

  /* ---------- 모바일 계산 버튼 ---------- */
  const scanBtn = document.getElementById('scanBtn');
  if (scanBtn){
    // pointerdown으로 지연 없는 즉각 반응 + 유령 클릭 방지
    scanBtn.addEventListener('pointerdown', e => {
      e.preventDefault();
      SND.ensure();
      if (!manualScan()) FX.text(1000, 120, '대기 손님 없음', '#8f9ab5', 14);
    });
    scanBtn.addEventListener('contextmenu', e => e.preventDefault());
  }

  /* ---------- 메인 루프 ---------- */
  let last = performance.now();
  function frame(now){
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    simTick(dt);
    draw(dt);
    UI.lightTick();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- 자동 저장 ---------- */
  setInterval(saveGame, 8000);
  window.addEventListener('beforeunload', saveGame);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveGame();
  });
})();
