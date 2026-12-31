# 영남 오픈 소스

온라인 테니스 게임 **영남 오픈**(영남테니스클럽)과 **S.E.M.T OPEN**(S.E.M.T 테니스클럽)의 소스입니다. 두 게임은 같은 소스에서 나옵니다.
실제로 서비스되는 파일은 저장소 맨 위의 `youngnam-open.html` 과 `semt-open.html` 이고, 이 폴더의 소스를 합쳐서 만듭니다.

## 게임이 둘

`build.py` 가 먼저 영남 오픈(`dist/index.html`)을 만들고, 그 파일에서 아래만 바꿔 S.E.M.T OPEN(`dist/semt-open.html`)을 만듭니다(`build.py` 의 `SITES`).

| | 영남 오픈 | S.E.M.T OPEN |
|---|---|---|
| 주소 | `youngnam-open.html` | `semt-open.html` |
| 자료가 쌓이는 자리 | `youngnam-open/` | `youngnam-open/semt-open/` |
| 폰에 기억하는 자리(localStorage 앞머리) | `wolchon-` | `semt-` |
| 코트 현수막 양옆 글씨 | 월촌 테니스장 · SINCE 1993 | S.E.M.T · TENNIS CLUB |
| 미리보기 그림과 아이콘 | `youngnam-open.png`, `youngnam-icon.png` | `semt-open.png`, `semt-icon.png` |

접속자, 방, 채팅, 랭킹, 전적, 대회는 게임마다 따로입니다. 관리자 아이디와 비밀번호는 같습니다.
S.E.M.T OPEN 자료를 `youngnam-open/` 아래에 둔 것은 Firebase 규칙을 더 고치지 않아도 되기 때문입니다(영남 오픈은 그 아래를 읽지 않습니다).
게임을 더 늘리려면 `SITES` 에 한 줄을 더하고, `tools/youngnam-card/update.py` 의 `GAMES` 와 `test/og.py` 에도 더합니다.

## 폴더

| 위치 | 내용 |
|---|---|
| `src/index.html` | 화면 틀과 스타일. 아래 스크립트를 순서대로 불러옵니다 |
| `src/net.js` | 접속 계층. Firebase / Claude 아티팩트 방 / 시험용(한 브라우저 안) 세 가지를 같은 모양으로 씁니다 |
| `src/engine.js` | 경기 엔진. 공 궤적, 타구 판정, 자세 품질(퍼펙트·밀림), 집중과 불꽃 샷, 서브, 컴퓨터 선수, 온라인 동기화, 관전 |
| `src/render.js` | 코트와 점수판, 관중석, 효과 그리기 |
| `src/char.js` | 캐릭터 그리기와 스윙 동작(자세 표) |
| `src/app.js` | 대기실, 방, 채팅, 랭킹, 대회, 전적, 관리자 설정, 소리, 조작 |
| `build.py` | 위 파일을 하나로 합쳐 `dist/index.html`을 만듭니다 |
| `test/` | 자동 시험과 그림 확인 스크립트 |

카톡 미리보기 자동 갱신은 `../tools/youngnam-card/` 와 `../.github/workflows/youngnam-card.yml` 에 있습니다.

## 고쳐서 올리는 법

```
python3 build.py                      # dist/index.html(영남 오픈)과 dist/semt-open.html(S.E.M.T OPEN) 생성
cp dist/index.html ../youngnam-open.html
cp dist/semt-open.html ../semt-open.html
git add -A && git commit -m "..." && git push
```

올리면 1~2분 뒤 https://hoons9096-cloud.github.io/Tennis-invite/youngnam-open.html 에 반영됩니다.
`youngnam-open.html` 의 미리보기 태그(og:title 등)는 자동 작업이 대회 상태에 맞춰 다시 고칩니다.

## 시험 중인 조작: 스틱 + 구질 단추

"컴퓨터와 연습"을 누르면 나오는 **조작**에서 "스틱 + 구질 단추"를 고르면 켜집니다(한 번 고르면 기억합니다. 주소 뒤에 `?pad` 를 붙여도 켜집니다).
컴퓨터 연습에서만 쓰고, 온라인 경기와 한 폰 대결은 끌어서 움직이는 기존 조작입니다.

- 왼쪽 스틱: 선수 이동. 오른쪽 단추(강타·스핀·로브·드롭)를 누른 뒤 공이 맞을 때까지는 공을 보낼 방향이 됩니다.
- 단추를 누르면 발이 알아서 공에 맞춰집니다. 누르고 0.07~0.30초(경기 시간) 뒤에 맞으면 퍼펙트, 0.62초까지 보통, 그 밖은 빗맞음. 강타는 0.09~0.26초라야 퍼펙트.
- 안 누르고 닿기만 하면 "막기"(느리고 짧은 공). 집중이 가득 차면 다음 강타가 불꽃 샷.
- 엔진: `src/engine.js` 의 `padPress`, `padHit`, `meetAt`, `PADAI`(이 조작 상대일 때의 컴퓨터 세기). 화면: `src/app.js` 의 `padTick` 과 조작판, `src/render.js` 의 조준 표시와 타이밍 원.
- 키보드: 화살표로 이동, A 강타 · S 스핀 · D 로브 · F 드롭. `&pb=숫자` 로 화면 아래 조작판 자리 높이를 바꿔 볼 수 있습니다.
- 시험: `test/padsim.py`(솜씨가 다른 흉내 선수를 컴퓨터와 붙여 승률을 본다), `test/padui.py`(화면 조작).

## 데이터가 있는 곳

Firebase Realtime Database `tennis-score-a3654` 의 `youngnam-open/` 아래입니다.

| 자리 | 내용 |
|---|---|
| `lobby/` | 지금 접속한 사람과 상태(방, 경기, 관전, 관전 중 응원 한마디 `say`). 접속이 끊기면 지워집니다 |
| `m/<경기>/` | 진행 중인 경기의 선수별 상태. 경기가 끝나면 지워집니다 |
| `rank/` | 이름별 점수와 승패 |
| `log/` | 전적(경기마다 한 줄) |
| `chat/` | 대기실 채팅 |
| `cup`, `cupr/<대회>/` | 대회 설정과 대회 순위 |

로그인이 없어서 사람은 이름으로만 구분하고, 위 자리는 누구나 읽고 쓸 수 있습니다.
대기실에는 열어 둔 화면(탭·기기)마다 한 줄씩 올라오지만, 화면에서는 같은 이름을 한 사람으로 묶어 보여 줍니다.
5분 동안 손대지 않은 화면은 자리 비움이 되고, 방은 10분 동안 손대지 않으면 닫힙니다. 시험할 때는 주소에 `&idle=초` 로 줄일 수 있습니다.

## 소리

소리는 파일 없이 Web Audio로 그때그때 만듭니다(`src/app.js` 의 `snd`, `sfx`).
소리 단추는 하나입니다(대기실 오른쪽 위, 경기 화면 오른쪽 위). 처음에는 켜져 있되 폰의 무음 모드를 따르고,
단추로 직접 켠 소리는 아이폰 무음 모드에서도 납니다(`navigator.audioSession.type = 'playback'`. 이때 다른 앱에서 듣던 음악은 멈춥니다).
아이폰은 다른 앱에 다녀오면 소리를 재우므로, 화면 어디든 손을 뗄 때마다 다시 깨웁니다(`wake`).

## 관리자 화면

설정 탭의 "관리자"에서 아이디와 비밀번호로 엽니다. 페이지에는 비밀번호 대신
`SHA-256("yn-open|아이디|비밀번호")` 값만 들어 있습니다(`src/app.js` 의 `ADM`).
바꾸려면 새 값을 계산해 `ADM` 을 바꾸고 다시 빌드합니다. 화면만 잠그는 장치이고 서버 쪽 잠금은 아닙니다.

## 시험

Python 3, Playwright(Chromium), Pillow가 필요합니다. 이 폴더에서 `python3 -m http.server 8000` 을 띄워 놓고 돌립니다.

| 스크립트 | 확인하는 것 |
|---|---|
| `test/sim.py` | 컴퓨터끼리 수백 경기: 멈추는 경기가 없는지, 난이도 순서가 맞는지 |
| `test/ui.py` | 신청·수락·거절, 방, 연습, 한 폰 대결, 포기까지 눌러 보기 |
| `test/net.py` | 온라인 경기: 지연·끊김을 넣어도 양쪽 점수가 같은지 (`mock&lag=150&jit=120&drop=0.1`) |
| `test/watch.py`, `test/wdisc.py`, `test/aud.py` | 관전, 관전 중 선수 이탈, 관중석 |
| `test/rooms.py`, `test/chat.py`, `test/ident.py` | 방, 채팅, 같은 폰 재접속 |
| `test/cheer.py` | 관전 채팅: 관전자의 응원 단추와 채팅이 관전 화면의 채팅창에 쌓이고, 선수와 다른 관전자 화면의 관중석에 말풍선으로 떴다가 지워지는지 |
| `test/wake.py` | 소리: 잠든 소리가 손을 떼는 순간 깨어나는지, 소리 단추가 끄고 켜는지와 오디오 세션 종류를 바꾸는지 |
| `test/dup.py` | 같은 이름으로 화면을 여러 개 열어도 한 사람으로 보이는지, 자기 화면끼리 붙지 않는지, 손 안 댄 화면이 자리 비움이 되는지 |
| `test/cup.py` | 대회 만들기부터 우승자까지. 관리자 비밀번호는 `ADM_PW` 환경 변수로 줍니다 |
| `test/snd.py`, `test/fx.py`, `test/burst2.py`, `test/lobby.py` | 소리 측정, 효과·스윙·첫 화면 그림 확인 |
| `test/og.py` | 카톡 미리보기 그림과 아이콘 만들기 (`python3 test/og.py semt` 처럼 게임을 고른다) |
| `test/two.py` | 두 게임이 같은 Firebase에서 접속자·랭킹·전적이 섞이지 않는지 |

주소 뒤에 붙이는 시험용 값: `?mock`(한 브라우저 안에서 온라인 흉내), `?off`(오프라인), `&auto=1`(자동으로 치기),
`&sp=3`(빠르게), `&name=이름`, `&lag= &jit= &drop=`(지연·흔들림·끊김).

Firebase 통신 방식 시험은 `firebase-server` 를 로컬에 띄워서 합니다(`test/fbsrv.js`, 포트 5000).
이때 `dist/fb.html?fb=ws://localhost:5000&root=이름-open` 으로 엽니다. `test/` 폴더에 Firebase SDK 두 파일
(`firebase-app-compat.js`, `firebase-database-compat.js`, 10.12.2)을 내려받아 두어야 하고,
`firebase-server` 는 연결 끊김 처리(onDisconnect)를 받도록 고친 것을 썼습니다. 고친 파일은 `test/firebase-server.patched.js` 이고,
설치한 `firebase-server` 패키지의 같은 이름 파일(`dist/` 아래)을 이것으로 바꿔 씁니다.
