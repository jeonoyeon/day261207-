async function loadConfig() {
  const response = await fetch('./config.json', { cache: 'no-store' });
  if (!response.ok) {
    if (response.status === 404) {
      throw new Error('config.json 파일을 찾을 수 없습니다.');
    }
    throw new Error(`설정 파일을 읽지 못했습니다 (HTTP ${response.status}).`);
  }

  const config = await response.json();
  if (
    typeof config.API_BASE_URL !== 'string' ||
    typeof config.API_PUBLIC_KEY !== 'string' ||
    typeof config.BOOK_ID !== 'string'
  ) {
    throw new Error('config.json의 API_BASE_URL, API_PUBLIC_KEY, BOOK_ID를 확인해 주세요.');
  }

  const baseUrl = new URL(config.API_BASE_URL);
  const apiKey = config.API_PUBLIC_KEY.trim();
  const bookId = config.BOOK_ID.trim();
  if (!['https:', 'http:'].includes(baseUrl.protocol) || !apiKey || !bookId) {
    throw new Error('config.json의 API 주소, 공개 키, BOOK_ID를 확인해 주세요.');
  }
  if (Array.from(bookId).length > 40) {
    throw new Error('BOOK_ID는 1~40자로 입력해 주세요.');
  }

  const base = baseUrl.href.replace(/\/+$/, '');
  return { apiKey, bookId, reportEndpoint: base + '/rest/v1/guestbook' };
}
