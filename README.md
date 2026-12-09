# 아차차 · 캠퍼스 분실물 보드

분실물과 습득물을 등록하고 검색하는 캠퍼스 웹 앱입니다. 과제에서 배운 HTML 페이지 구조, 폼 입력, JSON 데이터, 비동기 API 요청을 적용합니다.

## GitHub Pages 공개 배포

1. GitHub 저장소 `jeonoyeon/day261207-`에 이 프로젝트 파일을 올립니다.
2. 저장소의 **Settings → Pages**에서 **Deploy from a branch**를 선택합니다.
3. 배포 브랜치와 `/ (root)` 폴더를 선택해 저장합니다.
4. 배포가 완료되면 `https://jeonoyeon.github.io/day261207-/`에서 홈을 확인합니다.

`config.json`은 공개 저장소에 올리지 않습니다. 따라서 GitHub Pages에서는 홈과 내 정보 페이지를 볼 수 있지만, 수업 API를 사용하는 방명록 기능은 로컬 서버에서 시연해야 합니다. 방명록은 아래의 로컬 실행 방법으로 확인합니다.

## 실행 방법

수업 정적 서버도 사용할 수 있습니다.

```bash
node server.mjs
```

### 실행

터미널에서 이 프로젝트 폴더를 연 뒤 간단한 정적 서버를 실행합니다. 브라우저에서 `file://`로 직접 열지 말고 로컬 서버를 사용해야 `config.json`을 불러올 수 있습니다.

```bash
python3 -m http.server 8000
```

브라우저에서 <http://localhost:8000>을 엽니다.

### 수업 API 설정

프로젝트 폴더의 `config.json`에 수업 API 주소, 공개 키, 수업에서 안내한 `BOOK_ID`가 있어야 합니다. 예시 파일을 사용할 때는 `config.example.json`을 복사해 `config.json`으로 이름을 바꾸고 설정값을 채웁니다. 개인 설정 파일은 `.gitignore`에 등록해 저장소에 올리지 않습니다.

## 기능과 캡처

1. 홈·내 정보·방명록을 이동하고 375px에서 세로 메뉴를 확인합니다.
2. 홈에서 인사 바꾸기와 다크 모드를 누르고 클릭 횟수를 확인합니다. 다크 모드는 세 페이지에서 이어집니다.
3. 별칭과 제보 내용을 입력해 저장하고 글 번호를 확인합니다.
4. 목록 보기와 새로고침 뒤에 같은 글이 나오는지 확인합니다.
5. 같은 글을 수정한 뒤 번호와 바꾼 내용을 확인합니다.
6. 삭제 뒤 같은 번호를 조회해 빈 배열 `[]`를 확인합니다.

캡처는 배포와 실제 수업 API 검증 후 `screenshots/`에 넣습니다.

- `home-dark.png` — Pages 주소와 다크 모드, 클릭 횟수
- `report-created.png` — localhost 글 등록과 글 번호
- `report-updated.png` — 같은 글 번호의 수정 결과

<!--
![다크 모드와 클릭 횟수](screenshots/home-dark.png)
![등록한 글과 글 번호](screenshots/report-created.png)
![같은 글 번호의 수정 결과](screenshots/report-updated.png)
-->

### 기능

- 분실·습득 제보 등록, 수정, 삭제
- 제보 상태를 찾기 완료로 변경
- 키워드 검색과 분실·습득 유형 필터
- 종류와 장소가 같은 반대 유형 제보를 매칭 후보로 표시
- Supabase REST API의 `guestbook` 테이블을 사용해 제보 생성(POST), 조회(GET), 수정(PATCH), 삭제(DELETE)
- 제보 정보는 `message` 필드에 JSON으로 저장하며 `book_id`로 사용자별 목록을 구분

## 코드 설명

새 제보는 POST로 저장하고, 기존 제보는 글 번호가 붙은 주소에 PATCH를 보냅니다. 응답에서 글 번호를 읽습니다.

```js
const rows = await apiRequest(existing ? urlForReport(existing.id) : reportEndpoint, {
  method: existing ? 'PATCH' : 'POST',
  headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
  body: JSON.stringify(makeApiRow(savedReport))
});
const id = returnedId(rows, existing?.id);
```

제보 배열을 카드로 만들어 목록을 갱신합니다.

```js
list.replaceChildren(...visibleReports.map(createReportCard));
resultCount.textContent = `${visibleReports.length}건`;
```

### 동작 방식과 현재 범위

제보는 이름, 종류, 장소, 날짜, 특징, 상태를 가진 객체로 관리합니다. API의 `message` 필드에 JSON 문자열로 저장하고, 화면에 표시할 때 다시 객체로 읽습니다. 검색과 유형 필터는 조회한 목록에 적용되며, 반대 유형의 제보 중 종류와 장소가 같은 항목은 매칭 후보로 표시합니다.

이 API는 수업용 실습 서버이며 사용자 인증을 제공하지 않습니다. 전화번호·학번·집 주소 등 개인정보나 민감한 물건 정보를 입력하지 마세요. 브라우저에는 publishable key만 사용하고 비밀 키나 관리자 키는 넣지 않습니다.


## 해결한 문제

- 수업용 별칭과 제보를 함께 저장하고 응답에서 서버 글 번호를 확인합니다.
- 삭제한 글의 번호로 다시 조회해 `[]`인지 검사합니다.
- 공개 페이지에는 로컬 설정 파일이 포함되지 않아 방명록은 localhost에서 시연합니다.
