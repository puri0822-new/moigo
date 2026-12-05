# 배포·서버 운영

마지막 갱신: 2026-12-05. 비용은 모두 무료 범위 안에서 운영합니다.

## 1. 전체 구조

```
브라우저
  │  https://moigo-design.vercel.app
  ▼
Vercel ── 화면(design/) 정적 파일
  │  /v1/* 요청만 rewrite (design/vercel.json)
  ▼
Oracle Cloud 서버 (도쿄) ── https://moigo-api.duckdns.org
  nginx(443) → uvicorn(127.0.0.1:8000, FastAPI)
  │                      │
  ▼                      ▼
Supabase (서울)         외부 API: 토스증권 · 네이버 뉴스 · Claude/Gemini/CLOVA · Firebase
  Postgres DB + Storage(사진)
```

| 역할 | 서비스 | 주소 / 위치 |
|---|---|---|
| 화면 | Vercel | https://moigo-design.vercel.app (Root Directory `design`, Production 브랜치 `backend_D`) |
| 백엔드 | Oracle Cloud Always Free, VM.Standard.E2.1.Micro, Oracle Linux 9 | 도쿄, 고정 IP `129.203.171.163` |
| 백엔드 도메인 | DuckDNS | `moigo-api.duckdns.org` → `129.203.171.163` |
| HTTPS 인증서 | Let's Encrypt (certbot) | 자동 갱신 |
| DB | Supabase Postgres 17 | 서울 (`ap-northeast-2`), Session pooler로 접속 |
| 사진 | Supabase Storage | `uploads` 버킷 (Public), `avatars/`·`posts/` 폴더 |
| 로그인 | Firebase Auth | 승인 도메인에 `moigo-design.vercel.app` 등록됨 |

**왜 이렇게 나눴나**
- 백엔드는 항상 켜져 있어야 합니다. 서버 안에서 차트 갱신·주문 체결·AI 추천 스케줄러가 계속 돌기 때문입니다. 서버리스(Vercel 함수)에서는 이 작업들이 돌지 않습니다.
- 토스증권 API는 **등록된 IP에서만** 호출됩니다. 그래서 고정 IP가 있는 서버가 필요합니다. `129.203.171.163`이 토스에 등록돼 있습니다.
- 화면과 API가 같은 주소(`/v1`)로 보이도록 Vercel이 요청을 넘겨 주기 때문에 CORS 설정이 필요 없습니다.

## 2. 배포하는 법

### 화면 (Vercel)

`backend_D` 브랜치에 push하면 Vercel이 자동으로 빌드·배포합니다. 1~2분 걸립니다.

```bash
git push origin backend_D
```

- 빌드 명령은 `tsc -b && vite build`입니다. **타입 오류가 하나라도 있으면 배포가 실패**하니 push 전에 `cd design && npm run build`로 확인하세요.
- 환경변수는 Vercel 대시보드(Settings → Environment Variables)에 있습니다: `VITE_FIREBASE_*` 6개, `VITE_API_BASE_URL=/v1`. `.env.production`은 git에 올라가지 않으므로 Vercel이 읽지 않습니다.
- 다른 브랜치에 push하면 미리보기(Preview) 배포만 생기고 실제 주소에는 반영되지 않습니다.

### 백엔드 (Oracle 서버)

서버의 코드는 git이 아니라 맥에서 복사해 넣은 것입니다. 저장소 루트에서:

```bash
./scripts/deploy-backend.sh
```

코드 복사 → 라이브러리 설치 → 재시작 → 응답 확인까지 합니다. 서버가 작아서 재시작 후 첫 응답까지 1분 정도 걸릴 수 있습니다.

### DB 스키마 변경

새 마이그레이션은 Supabase에도 실행해야 합니다. 주소는 `backend/.env.deploy`의 `DATABASE_URL`에서 `+asyncpg`를 뺀 것입니다.

```bash
psql "<Supabase 주소>" -f docs/migrations/0xx_새파일.sql
```

**새 테이블을 만들면 RLS를 꼭 켜세요.** Supabase는 `public` 스키마의 테이블을 Data API로 자동 공개합니다. RLS가 꺼져 있으면 밖에서 읽힐 수 있습니다. 백엔드는 테이블 소유자(`postgres`)로 접속하므로 RLS를 켜도 영향이 없습니다.

```sql
ALTER TABLE public.새테이블 ENABLE ROW LEVEL SECURITY;
```

## 3. 설정 파일과 비밀 키

| 파일 | 위치 | 용도 |
|---|---|---|
| `backend/.env` | 맥 | 로컬 개발용. 로컬 Postgres를 씀 |
| `backend/.env.deploy` | 맥 | Supabase 접속 정보(`DATABASE_URL`, `SUPABASE_URL`, `SUPABASE_SECRET_KEY`) 보관용 |
| `/opt/moigo/backend/.env` | 서버 | 실제 서비스 설정. 로컬 `.env` + `.env.deploy` + 서버 전용 값 |
| `/opt/moigo/secrets/firebase.json` | 서버 | Firebase 서비스 계정 키 |
| `~/.ssh/moigo_oracle` | 맥 | 서버 SSH 키 |

모두 git에 올라가지 않습니다. 서버 `.env`에서 로컬과 다른 값:
- `DATABASE_URL`, `SUPABASE_*`: Supabase
- `JWT_SECRET_KEY`: 서버 전용으로 새로 만든 값. 로컬에서 받은 로그인 토큰은 배포 사이트에서 쓸 수 없음
- `FIREBASE_SERVICE_ACCOUNT_PATH=/opt/moigo/secrets/firebase.json`
- `AI_SCHEDULER_ENABLED=true`

**AI 스케줄러는 배포 서버에서만 켭니다.** 같은 DB를 쓰는 서버 두 대가 모두 켜져 있으면 추천이 두 번 만들어집니다. 로컬은 로컬 DB를 쓰므로 상관없습니다.

서버 `.env`를 고친 뒤에는 재시작해야 반영됩니다 (`sudo systemctl restart moigo`).

## 4. 서버 운영

접속:

```bash
ssh -i ~/.ssh/moigo_oracle opc@129.203.171.163
```

| 하고 싶은 것 | 명령 |
|---|---|
| 백엔드 상태 | `systemctl status moigo` |
| 백엔드 로그 (실시간) | `sudo journalctl -u moigo -f` |
| 최근 에러만 | `sudo journalctl -u moigo --since "-1h" \| grep -iE "error\|exception"` |
| 백엔드 재시작 | `sudo systemctl restart moigo` |
| nginx 설정 확인·반영 | `sudo nginx -t && sudo systemctl reload nginx` |
| 메모리 확인 | `free -h` |
| 인증서 만료일 | `sudo /usr/local/bin/certbot certificates` |

서버 구성:
- **백엔드**: systemd 서비스 `moigo` (`/etc/systemd/system/moigo.service`). 서버가 재부팅되면 자동으로 켜지고, 죽으면 5초 뒤 다시 켜집니다. `/opt/moigo/backend`, Python 3.11 venv.
- **nginx**: `/etc/nginx/conf.d/moigo.conf`. `/v1/`만 백엔드로 넘기고 나머지는 404. 업로드 크기 6MB까지. http는 https로 리다이렉트.
- **HTTPS**: certbot은 `/opt/certbot` venv에 설치. `certbot-renew.timer`가 하루 두 번 갱신을 확인합니다.
- **방화벽**: Oracle Security List에서 TCP 22·80·443 허용, 서버 firewalld에서 http·https 허용.
- **SELinux**: 켜져 있음. nginx가 백엔드에 연결하도록 `httpd_can_network_connect`를 켜 둠.
- **스왑**: 메모리가 1GB 정도라 스왑 2GB(`/.swapfile` 500MB + `/swapfile` 1.5GB)를 씁니다.

### 메모리 관련 주의

- 이 서버에서 `dnf`(패키지 설치)는 메모리를 2GB 가까이 써서 서버를 멈추게 한 적이 있습니다. 자동 패키지 목록 갱신(`dnf-makecache`)은 꺼 두었습니다(mask).
- 패키지를 설치해야 하면 저장소를 줄여서 실행하세요.
  ```bash
  sudo dnf install -y --disablerepo="*" --enablerepo=ol9_baseos_latest,ol9_appstream --setopt=install_weak_deps=False <패키지>
  ```
- 서버가 SSH에 응답하지 않으면 Oracle 콘솔 → Instances → `moigo` → Reboot에서 **Force reboot**를 체크해 재부팅하세요. 디스크의 코드와 설정은 그대로 남고, 백엔드는 자동으로 켜집니다.

## 5. 외부 서비스 관리

| 서비스 | 확인할 것 |
|---|---|
| 토스증권 | 서버 IP `129.203.171.163` 등록. 서버를 새로 만들면 IP를 다시 붙이고 등록해야 합니다(Reserved IP라 다시 붙일 수 있음). 서버와 로컬이 같은 키로 토큰을 받으면 서로의 토큰이 끊기지만 자동으로 다시 받습니다 |
| DuckDNS | 도메인이 IP를 가리키는지 (`dig +short moigo-api.duckdns.org`) |
| Supabase | 무료 플랜은 1주일간 활동이 없으면 일시 정지됩니다. 백그라운드 작업이 계속 DB를 쓰므로 보통은 정지되지 않습니다 |
| Firebase | 화면 도메인을 바꾸면 Authentication → Settings → 승인된 도메인에 추가 |
| Oracle | Always Free 서버가 오래 거의 쓰이지 않으면 회수될 수 있다는 정책이 있습니다 |

## 6. 문제가 생겼을 때

| 증상 | 확인 순서 |
|---|---|
| 사이트 화면이 안 뜸 | Vercel 대시보드 → Deployments에서 최근 빌드 실패 여부 |
| 화면은 뜨는데 데이터가 안 나옴 | `curl https://moigo-api.duckdns.org/v1/stocks` → 안 되면 서버 접속해 `systemctl status moigo`, 로그 확인 |
| 소셜 로그인만 안 됨 | Firebase 승인 도메인 |
| 사진 업로드 실패(502) | 서버 로그, Supabase Storage `uploads` 버킷 상태 |
| AI 추천이 안 생김 | 평일 16시(KST) 이후 + 그날 장이 열렸을 때만 만듭니다. 서버 로그에서 `AI 추천 생성 실패` 검색 |
| 시세·주문 오류 | 토스 IP 등록 여부, 서버 로그의 토스 응답 코드 |
