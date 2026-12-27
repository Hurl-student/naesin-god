# 내신의 신

흩어진 시험 자료를 한곳에 모으고, AI가 그 자료로 문제를 만들어 주는 내신 공부 앱입니다. 고등학생이 자기 경험으로 만들었습니다.

- **자료**: 프린트 사진, PDF, 글을 넣으면 AI가 핵심과 용어를 정리합니다.
- **문제**: 난이도와 문항 수를 고르면 AI가 바로 출제합니다. 정답을 가리고 다시 풀어 보고, 답이 엇갈린 문제는 뺀 뒤 새로 채웁니다.
- **해설**: 틀린 문제를 쉬운 말로 다시 설명하고, 비슷한 문제 3개를 더 만듭니다.
- **오답**: 틀린 문제가 1일, 3일, 7일 뒤에 돌아옵니다.
- **오늘의 항로**: 시험일과 준비도를 보고 오늘 할 공부를 순서대로 정합니다.
- **시뮬레이션**: 교실에 앉아 시간을 재며 OMR에 마킹합니다.
- **백업**: 파일 하나로 저장해 다른 기기로 옮깁니다.

## AI를 켜서 배포하기

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FHurl-student%2Fnaesin-god&env=ANTHROPIC_API_KEY&envDescription=Claude%20API%20key&envLink=https%3A%2F%2Fplatform.claude.com%2Fsettings%2Fkeys&project-name=naesin-god&repository-name=naesin-god)

1. [Claude Console](https://platform.claude.com/settings/keys)에서 API 키를 만듭니다.
2. 위 버튼을 누르고 `ANTHROPIC_API_KEY` 칸에 키를 넣습니다.
3. 배포가 끝나면 나오는 주소를 공유합니다. 그 주소로 들어온 사람은 키 없이 AI를 씁니다.

키는 서버(`api/ai.js`)에만 있고 브라우저로 나가지 않습니다. **코드나 이슈에 키를 적지 마세요.**

방문자가 쓰는 AI 요금은 키 주인에게 청구됩니다. 공유하기 전에 Claude Console에서 월 사용 한도를 정하세요. 서버에는 IP마다 10분에 60번이라는 제한이 있지만, 서버가 여러 개로 늘어나면 정확히 지켜지지 않습니다.

| 환경 변수 | 뜻 | 기본값 |
|---|---|---|
| `ANTHROPIC_API_KEY` | Claude API 키 (필수) | 없음 |
| `AI_MODEL` | 사용할 모델 | `claude-opus-5-6` |
| `AI_LIMIT_PER_10MIN` | IP마다 10분 동안 허용할 요청 수 | `60` |

기본 모델은 데이터를 30일 동안 보관하는 조직에서만 쓸 수 있습니다.

## 내 컴퓨터에서 실행하기

Node.js 20 이상이 필요합니다.

```bash
npm install
ANTHROPIC_API_KEY=내_키 npm start
```

`http://localhost:3000`을 엽니다. 키가 없으면 AI 대신 자료의 용어로 만든 기본 문제가 나옵니다. GitHub Pages에는 서버가 없어서 역시 기본 문제만 나옵니다.

## 개인정보

공부 기록과 원본 사진은 쓰는 사람의 브라우저에 저장됩니다. AI를 쓸 때는 자료의 글과 사진이 이 앱의 서버를 거쳐 Anthropic으로 전송됩니다.
