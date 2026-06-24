# 🎯 KBS AI 퀴즈 프로그램

KBS 사내 교육 및 온보딩 과정에서 활용하는 **AI 기반 퀴즈 플랫폼**입니다.  
교육담당자가 주제 또는 교육 자료를 입력하면 GPT-5.5가 자동으로 문제를 생성하며, 임직원은 타이머 기반 퀴즈를 풀고 실시간 리더보드로 경쟁합니다.

---

## 📸 화면 미리보기

### 홈 화면 — 6자리 코드로 바로 참여
![홈 화면](docs/01-home.png)

### 관리자 로그인
![관리자 로그인](docs/02-admin-login.png)

### 관리자 대시보드 — 퀴즈 세트 관리
![관리자 대시보드](docs/03-admin-dashboard.png)

### 퀴즈 생성 — AI 자동 문제 생성
![퀴즈 생성](docs/04-create-quiz.png)

### 닉네임 입력 — 인증 없이 즉시 참여
![닉네임 입력](docs/05-nickname.png)

### 퀴즈 목록
![퀴즈 목록](docs/06-quiz-list.png)

---

## ✨ 주요 기능

### 교육담당자 (관리자)
- **AI 문제 자동 생성**: 주제 텍스트 입력만으로 GPT-5.5가 객관식/단답형 문제 생성
- **문제 검토 및 편집**: 생성된 문제 내용·보기·정답·해설 직접 수정
- **퀴즈 세트 관리**: 공개/비공개 전환, 6자리 접속 코드 자동 발급
- **문제 수**: 5 / 10 / 20문제 선택
- **난이도**: 쉬움 / 보통 / 어려움
- **타이머 설정**: 문제당 15 / 30 / 60 / 90초
- **재도전 제한**: 무제한 / 1회 / 3회

### 임직원 (참여자)
- **닉네임만으로 참여**: 별도 회원가입 불필요
- **카운트다운 타이머**: 시간에 따라 초록 → 노랑 → 빨강으로 색상 변화
- **자동 오답 처리**: 시간 초과 시 자동으로 오답 처리 후 다음 문제 이동
- **결과 화면**: 점수, 정오답, 해설 한눈에 확인
- **실시간 리더보드**: Firebase 기반 즉시 반영 (점수 내림차순 → 시간 오름차순 정렬)

---

## 🛠 기술 스택

| 구분 | 기술 |
|------|------|
| 프레임워크 | React 18 + TypeScript |
| 빌드 도구 | Vite |
| 스타일링 | Tailwind CSS |
| 상태관리 | Zustand |
| 라우팅 | React Router v6 |
| 데이터베이스 | Firebase Firestore |
| AI 문제 생성 | OpenAI GPT-5.5 |
| 인증 (MVP) | 환경변수 비밀번호 + sessionStorage |

---

## 🚀 시작하기

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경변수 설정

`.env` 파일을 생성하고 아래 내용을 채웁니다.

```env
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id

VITE_ADMIN_PASSWORD=your_admin_password

VITE_OPENAI_API_KEY=sk-...
```

> ⚠️ `.env` 파일은 `.gitignore`에 포함되어 있으므로 절대 커밋하지 마세요.

### 3. Firebase Firestore 보안 규칙 설정

[Firebase 콘솔 → Firestore Database → 규칙](https://console.firebase.google.com)에서 아래 규칙을 적용합니다.

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
```

> 💡 MVP는 사내망(VPN) 환경 전용 운영을 권장합니다. Phase 2에서 Firebase Authentication으로 전환 예정.

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 `http://localhost:5173` 접속

---

## 📱 사용 방법

### 관리자 (교육담당자)

1. `http://localhost:5173/admin/login` 접속
2. 관리자 비밀번호 입력 (기본값: `admin1234`)
3. **"새 퀴즈 세트 만들기"** 클릭
4. 퀴즈 제목 입력 → 주제 또는 교육 텍스트 붙여넣기
5. 문제 수 / 난이도 / 타이머 설정
6. **"AI로 문제 생성하기"** 클릭 (약 10~30초 소요)
7. 생성된 문제 검토 후 **"공개 저장"**
8. 대시보드에서 발급된 **6자리 코드** 확인 → 임직원에게 공유

### 임직원

1. `http://localhost:5173` 접속
2. 교육담당자에게 받은 **6자리 코드** 입력 또는 **퀴즈 목록 보기**
3. 닉네임 입력 (2~10자, 부서 선택 입력)
4. 퀴즈 진행 — 타이머 안에 답변 선택
5. 결과 확인 및 **리더보드**에서 순위 확인

---

## 📂 프로젝트 구조

```
kbs_aiquiz/
├── src/
│   ├── components/
│   │   └── AdminRoute.tsx        # 관리자 라우트 보호
│   ├── lib/
│   │   ├── firebase.ts           # Firebase 초기화
│   │   ├── firestore.ts          # Firestore CRUD 유틸
│   │   └── openai.ts             # OpenAI 문제 생성
│   ├── pages/
│   │   ├── Home.tsx              # 홈 (코드 입력)
│   │   ├── admin/
│   │   │   ├── AdminLogin.tsx    # 관리자 로그인
│   │   │   ├── AdminDashboard.tsx# 관리자 대시보드
│   │   │   ├── CreateQuiz.tsx    # 퀴즈 생성
│   │   │   └── EditQuiz.tsx      # 퀴즈 수정
│   │   └── quiz/
│   │       ├── NicknameEntry.tsx # 닉네임 입력
│   │       ├── QuizList.tsx      # 퀴즈 목록
│   │       ├── QuizPlay.tsx      # 퀴즈 진행 (타이머)
│   │       ├── QuizResult.tsx    # 결과 화면
│   │       └── Leaderboard.tsx   # 리더보드
│   ├── store/
│   │   └── useStore.ts           # Zustand 상태관리
│   ├── types/
│   │   └── index.ts              # TypeScript 타입 정의
│   └── App.tsx                   # 라우팅
├── docs/                         # 스크린샷
├── .env                          # 환경변수 (gitignore)
├── .gitignore
├── index.html
├── package.json
├── tailwind.config.js
└── vite.config.ts
```

---

## 🗺 개발 로드맵

### Phase 1 — MVP ✅ (현재)
- [x] Firebase Firestore 연동
- [x] 관리자 비밀번호 인증
- [x] OpenAI GPT 문제 자동 생성
- [x] 퀴즈 진행 + 카운트다운 타이머
- [x] 결과 화면 (정오답 + 해설)
- [x] 실시간 리더보드

### Phase 2 — 기능 완성 (예정)
- [ ] Firebase Authentication 도입
- [ ] PDF 업로드 → 문제 자동 생성
- [ ] 관리자 응시 현황 대시보드
- [ ] QR 코드 공유
- [ ] 단답형 문제 유형 추가

### Phase 3 — 고도화 (예정)
- [ ] 부서별 리더보드 필터링
- [ ] CSV 데이터 내보내기
- [ ] 문제 선택 재생성

---

## ⚠️ 보안 주의사항

- `VITE_OPENAI_API_KEY`와 `VITE_ADMIN_PASSWORD`는 클라이언트 번들에 포함됩니다.
- **반드시 사내망(VPN) 환경에서만 배포**하거나, Phase 2에서 Firebase Cloud Functions + Firebase Auth로 전환하세요.
- `.env` 파일을 GitHub 등 외부에 절대 업로드하지 마세요.

---

*문서 버전: 1.0 | 최종 수정: 2026-06-24*
