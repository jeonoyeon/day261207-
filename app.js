const form = document.querySelector('#report-form');
const formMessage = document.querySelector('#form-message');
const list = document.querySelector('#report-list');
const searchInput = document.querySelector('#search-input');
const emptyState = document.querySelector('#empty-state');
const noResults = document.querySelector('#no-results');
const matchNotice = document.querySelector('#match-notice');
const resultCount = document.querySelector('#result-count');
const lostCount = document.querySelector('#lost-count');
const foundCount = document.querySelector('#found-count');
const submitButton = document.querySelector('#submit-button');
const cancelEditButton = document.querySelector('#cancel-edit');
const reportIdInput = document.querySelector('#report-id');
const dateInput = document.querySelector('#date');
const connectionStatus = document.querySelector('#connection-status');
const loadListButton = document.querySelector('#load-list');
const verification = document.querySelector('#report-verification');
let pending = false;

const appMarker = 'chajabom-report-v1';
let reports = [];
let activeFilter = 'all';
let apiConfig;
let reportEndpoint;
let bookEndpoint;

function getLocalDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, '0');
  const day = String(today.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

dateInput.value = getLocalDate();

function showMessage(message, isSuccess = false) {
  formMessage.textContent = message;
  formMessage.classList.toggle('success', isSuccess);
}

function setConnectionStatus(message, isError = false) {
  connectionStatus.textContent = message;
  connectionStatus.classList.toggle('is-error', isError);
}

async function apiRequest(url, options = {}) {
  const response = await fetch(url, {
    ...options,
    headers: {
      apikey: apiConfig.apiKey,
      ...(options.headers || {})
    }
  });

  if (!response.ok) {
    let serverMessage = '';
    try {
      const body = await response.clone().json();
      serverMessage = typeof body?.message === 'string' ? body.message : '';
    } catch {
      // 응답 본문이 JSON이 아니면 상태 코드 안내만 사용합니다.
    }

    if (response.status === 401 && serverMessage.includes('permission denied')) {
      throw new Error('Supabase에 글 수정 권한이 없습니다. anon 역할의 UPDATE 권한과 정책을 확인해 주세요.');
    }
    if (response.status === 401 || response.status === 403) {
      throw new Error('Supabase 요청이 거절되었습니다. 공개 키와 테이블 권한을 확인해 주세요.');
    }
    throw new Error(`요청에 실패했습니다 (HTTP ${response.status}).`);
  }

  if (response.status === 204) return null;
  return response.json();
}

function decodeReport(row) {
  let saved;
  try {
    saved = JSON.parse(row.message);
  } catch {
    return null;
  }

  if (saved?.app !== appMarker || !saved.report || typeof saved.report !== 'object') {
    return null;
  }

  const report = saved.report;
  if (
    !['lost', 'found'].includes(report.type) ||
    typeof report.itemName !== 'string' ||
    typeof report.category !== 'string' ||
    typeof report.location !== 'string' ||
    typeof report.date !== 'string' ||
    typeof report.description !== 'string' ||
    !['active', 'resolved'].includes(report.status)
  ) {
    return null;
  }

  return {
    ...report,
    alias: typeof report.alias === 'string' ? report.alias : '',
    location: report.building && !report.location.startsWith(report.building)
      ? [report.building, report.location].filter(Boolean).join(' ')
      : report.location,
    id: String(row.id),
    createdAt: typeof report.createdAt === 'string' ? report.createdAt : ''
  };
}

async function loadReports() {
  const rows = await apiRequest(
    `${bookEndpoint}&select=id,name,message&order=id.desc&limit=100`,
    { cache: 'no-store' }
  );
  if (!Array.isArray(rows)) throw new Error('서버 응답 형식이 올바르지 않습니다.');

  reports = rows.map(decodeReport).filter(Boolean);
  render();
}

function formatDate(value) {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric' }).format(date);
}

function normalize(value) {
  return value.trim().replace(/\s+/g, '').toLocaleLowerCase('ko-KR');
}

function findMatches(report) {
  return reports.filter((candidate) =>
    candidate.id !== report.id &&
    candidate.status === 'active' &&
    report.status === 'active' &&
    candidate.type !== report.type &&
    candidate.category === report.category &&
    normalize(candidate.location) === normalize(report.location)
  );
}

function createReportCard(report) {
  const item = document.createElement('li');
  item.className = 'report-card';

  const top = document.createElement('div');
  top.className = 'card-topline';
  const typeBadge = document.createElement('span');
  typeBadge.className = `badge ${report.type === 'lost' ? 'badge-lost' : 'badge-found'}`;
  typeBadge.textContent = report.type === 'lost' ? '분실' : '습득';
  const date = document.createElement('time');
  date.className = 'card-date';
  date.dateTime = report.date;
  date.textContent = formatDate(report.date);
  top.append(typeBadge, date);

  const titleLine = document.createElement('div');
  titleLine.className = 'card-title-line';
  const title = document.createElement('h3');
  title.textContent = report.itemName;
  const category = document.createElement('span');
  category.className = 'category-tag';
  category.textContent = report.category;
  titleLine.append(title, category);

  const location = document.createElement('p');
  location.className = 'card-location';
  location.innerHTML = '<span aria-hidden="true">⌖</span>';
  const locationText = document.createElement('span');
  locationText.textContent = report.location;
  location.append(locationText);

  const content = document.createElement('div');
  const identification = document.createElement('p');
  identification.className = 'course-report-number';
  identification.textContent = report.alias ? '글 #' + report.id + ' · ' + report.alias : '글 #' + report.id;
  content.append(top, titleLine, location, identification);

  if (report.description) {
    const description = document.createElement('p');
    description.className = 'card-description';
    description.textContent = report.description;
    content.append(description);
  }

  const matches = findMatches(report);
  if (matches.length > 0) {
    const match = document.createElement('p');
    match.className = 'match-tag';
    match.textContent = `어? 비슷한 소식이 ${matches.length}건 있어요!`;
    content.append(match);
  }

  const bottom = document.createElement('div');
  bottom.className = 'card-bottom';
  const status = document.createElement('span');
  status.className = `status-label${report.status === 'resolved' ? ' is-resolved' : ''}`;
  status.textContent = report.status === 'resolved' ? '완료' : '진행 중';

  const actions = document.createElement('div');
  actions.className = 'card-actions';
  if (report.status === 'active') {
    const resolveButton = document.createElement('button');
    resolveButton.className = 'card-action resolve-action';
    resolveButton.type = 'button';
    resolveButton.dataset.action = 'resolve';
    resolveButton.dataset.id = report.id;
    resolveButton.textContent = '완료 처리';
    actions.append(resolveButton);
  }

  const editButton = document.createElement('button');
  editButton.className = 'card-action';
  editButton.type = 'button';
  editButton.dataset.action = 'edit';
  editButton.dataset.id = report.id;
  editButton.textContent = '수정';

  const deleteButton = document.createElement('button');
  deleteButton.className = 'card-action';
  deleteButton.type = 'button';
  deleteButton.dataset.action = 'delete';
  deleteButton.dataset.id = report.id;
  deleteButton.textContent = '삭제';
  actions.append(editButton, deleteButton);
  bottom.append(status, actions);
  content.append(bottom);
  item.append(content);
  return item;
}

function render() {
  const query = normalize(searchInput.value);
  const visibleReports = reports
    .filter((report) => activeFilter === 'all' || report.type === activeFilter)
    .filter((report) => {
      if (!query) return true;
      return normalize(`${report.itemName} ${report.category} ${report.location} ${report.description}`).includes(query);
    })
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  list.replaceChildren(...visibleReports.map(createReportCard));
  resultCount.textContent = `${visibleReports.length}건`;
  lostCount.textContent = reports.filter((report) => report.type === 'lost' && report.status === 'active').length;
  foundCount.textContent = reports.filter((report) => report.type === 'found' && report.status === 'active').length;
  emptyState.hidden = reports.length > 0;
  noResults.hidden = reports.length === 0 || visibleReports.length > 0;
  matchNotice.hidden = !visibleReports.some((report) => findMatches(report).length > 0);
  matchNotice.textContent = '어? 비슷한 분실물 소식이 있어요. 목록에서 확인해 보세요!';
}

function resetForm() {
  form.reset();
  reportIdInput.value = '';
  dateInput.value = getLocalDate();
  submitButton.textContent = '소식 남기기';
  cancelEditButton.hidden = true;
}

function getFormData() {
  const data = new FormData(form);
  return {
    id: reportIdInput.value,
    type: data.get('type'),
    alias: data.get('alias').trim(),
    itemName: data.get('itemName').trim(),
    category: data.get('category'),
    location: data.get('location').trim(),
    date: data.get('date'),
    description: data.get('description').trim(),
    status: 'active'
  };
}

function makeApiRow(report) {
  const savedReport = { ...report };
  delete savedReport.id;
  return {
    book_id: apiConfig.bookId,
    name: report.alias,
    message: JSON.stringify({ app: appMarker, report: savedReport })
  };
}

function showVerification(message = '') {
  verification.hidden = !message;
  verification.textContent = message;
}

function setBusy(busy) {
  pending = busy;
  loadListButton.disabled = busy || !apiConfig;
  submitButton.disabled = busy || !apiConfig;
  list.querySelectorAll('.card-action').forEach((button) => {
    button.disabled = busy || !apiConfig;
  });
}

function urlForReport(id) {
  return bookEndpoint + '&id=eq.' + encodeURIComponent(id);
}

function returnedId(rows, expectedId) {
  const id = rows?.[0]?.id;
  if (id == null || (expectedId != null && String(id) !== expectedId)) {
    throw new Error('응답에서 글 번호를 확인하지 못했어요.');
  }
  return String(id);
}

async function refreshAfterChange(successMessage) {
  showMessage(successMessage, true);
  await loadReports();
}

loadListButton.addEventListener('click', async () => {
  if (!apiConfig || pending) return;
  setBusy(true);
  try {
    await loadReports();
    setConnectionStatus('서버에 연결되었습니다.');
  } catch (error) {
    setConnectionStatus(error.message, true);
  } finally {
    setBusy(false);
  }
});

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!apiConfig || pending) return;
  showVerification();
  const report = getFormData();
  if (!report.alias || !report.itemName || !report.location) {
    showMessage('별칭, 물건명과 장소를 입력해 주세요.');
    return;
  }
  const existing = reports.find((item) => item.id === report.id);
  if (report.id && !existing) {
    showMessage('수정할 글이 목록에 없습니다.');
    return;
  }
  const savedReport = existing
    ? { ...report, status: existing.status, createdAt: existing.createdAt }
    : { ...report, createdAt: new Date().toISOString() };
  setBusy(true);
  showMessage(existing ? '소식을 고치는 중이에요.' : '소식을 전하는 중이에요.');
  try {
    const rows = await apiRequest(existing ? urlForReport(existing.id) : reportEndpoint, {
      method: existing ? 'PATCH' : 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify(makeApiRow(savedReport))
    });
    const id = returnedId(rows, existing?.id);
    resetForm();
    showVerification((existing ? '수정 확인' : '등록 완료') + ' · 글 번호 #' + id);
    await refreshAfterChange(existing ? '소식을 수정했어요!' : '소식 남겼어요! 확인해 보세요.');
  } catch (error) {
    showMessage(error.message);
  } finally {
    setBusy(false);
  }
});

cancelEditButton.addEventListener('click', () => {
  resetForm();
  showMessage('');
  showVerification();
});

list.addEventListener('click', async (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button || !apiConfig || pending) return;

  const report = reports.find((item) => item.id === button.dataset.id);
  if (!report) return;

  if (button.dataset.action === 'edit') {
    showVerification();
    reportIdInput.value = report.id;
    form.elements.type.value = report.type;
    form.elements.alias.value = report.alias;
    form.elements.itemName.value = report.itemName;
    form.elements.category.value = report.category;
    form.elements.location.value = report.location;
    form.elements.date.value = report.date;
    form.elements.description.value = report.description;
    submitButton.textContent = '수정 내용 저장';
    cancelEditButton.hidden = false;
    showMessage('내용을 수정한 뒤 저장해 주세요.');
    document.querySelector('#form-title').scrollIntoView({ behavior: 'smooth', block: 'center' });
    form.elements.itemName.focus({ preventScroll: true });
    return;
  }

  if (button.dataset.action === 'delete' && !window.confirm(`"${report.itemName}" 소식을 지울까요?`)) {
    return;
  }

  setBusy(true);
  showVerification();
  try {
    const rowUrl = urlForReport(report.id);
    if (button.dataset.action === 'delete') {
      await apiRequest(rowUrl, { method: 'DELETE' });
      const remaining = await apiRequest(rowUrl + '&select=id', { cache: 'no-store' });
      if (!Array.isArray(remaining) || remaining.length !== 0) {
        throw new Error('삭제한 글 번호를 다시 조회한 결과를 확인하지 못했어요.');
      }
      if (reportIdInput.value === report.id) resetForm();
      showVerification('삭제 확인 · 글 번호 #' + report.id + ' · 재조회 []');
      await refreshAfterChange('소식을 지웠어요.');
    } else if (button.dataset.action === 'resolve') {
      const updatedReport = { ...report, status: 'resolved', alias: report.alias || 'oyeon1010' };
      const rows = await apiRequest(rowUrl, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
        body: JSON.stringify(makeApiRow(updatedReport))
      });
      returnedId(rows, report.id);
      await refreshAfterChange('제보를 완료 처리했습니다.');
    }
  } catch (error) {
    showMessage(error.message);
  } finally {
    setBusy(false);
  }
});

const filterButtons = document.querySelectorAll('.filters [data-filter]');

function selectFilter(value) {
  activeFilter = value;
  filterButtons.forEach((button) => {
    const selected = button.dataset.filter === value;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  });
}

const requestedFilter = new URLSearchParams(window.location.search).get('filter');
if (requestedFilter === 'lost' || requestedFilter === 'found') {
  selectFilter(requestedFilter);
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    selectFilter(button.dataset.filter);
    render();
  });
});

searchInput.addEventListener('input', render);

async function startApp() {
  try {
    apiConfig = await loadConfig();
    reportEndpoint = apiConfig.reportEndpoint;
    bookEndpoint = reportEndpoint + '?book_id=eq.' + encodeURIComponent(apiConfig.bookId);
  } catch (error) {
    setConnectionStatus(error.message, true);
    showMessage('설정을 확인한 뒤 페이지를 새로고침해 주세요.');
    list.replaceChildren();
    emptyState.hidden = true;
    noResults.hidden = true;
    return;
  }

  setBusy(true);
  try {
    await loadReports();
    setConnectionStatus('서버에 연결되었습니다.');
  } catch (error) {
    setConnectionStatus(error.message, true);
    showMessage('설정을 확인한 뒤 페이지를 새로고침해 주세요.');
  } finally {
    setBusy(false);
  }
}

startApp();
