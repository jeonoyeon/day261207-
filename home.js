const name = 'oyeon1010';
const greetings = [
  '안녕하세요. ' + name + '입니다.',
  name + '입니다. 찾는 물건이 있으면 글을 남겨 주세요.',
  '안녕하세요. 주운 물건도 등록할 수 있어요.'
];
const greeting = document.querySelector('#greeting');
const theme = document.documentElement;
const themeButton = document.querySelector('#toggle-theme');
const themeLabel = document.querySelector('#theme-label');
const clickCount = document.querySelector('#click-count');
let greetingIndex = 0;
let clicks = 0;

function countClick() {
  clicks += 1;
  clickCount.textContent = '클릭 ' + clicks + '회';
}

function updateThemeButton() {
  const dark = theme.dataset.theme === 'dark';
  themeButton.setAttribute('aria-pressed', String(dark));
  themeLabel.textContent = dark ? '라이트 모드' : '다크 모드';
}

document.querySelector('#change-greeting').addEventListener('click', function () {
  greetingIndex = (greetingIndex + 1) % greetings.length;
  greeting.textContent = greetings[greetingIndex];
  countClick();
});

themeButton.addEventListener('click', function () {
  const dark = theme.dataset.theme !== 'dark';
  theme.dataset.theme = dark ? 'dark' : 'light';
  try {
    localStorage.setItem('achacha-theme', theme.dataset.theme);
  } catch {
    // 저장 공간이 제한된 환경에서도 현재 화면은 전환합니다.
  }
  updateThemeButton();
  countClick();
});

updateThemeButton();
