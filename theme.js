try {
  if (localStorage.getItem('achacha-theme') === 'dark') {
    document.documentElement.dataset.theme = 'dark';
  }
} catch {
  // 저장소를 사용할 수 없으면 기본 테마로 시작합니다.
}
