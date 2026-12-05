#!/usr/bin/env bash
# 맥에 있는 backend 코드를 Oracle 서버로 올리고 백엔드를 재시작한다.
# 사용: ./scripts/deploy-backend.sh  (저장소 루트에서)
# .env·venv·uploads는 올리지 않는다. 서버의 .env는 /opt/moigo/backend/.env를 직접 고친다 (docs/DEPLOY.md 참고)
set -euo pipefail

SERVER="opc@129.203.171.163"
KEY="$HOME/.ssh/moigo_oracle"
REMOTE_DIR="/opt/moigo/backend"

cd "$(dirname "$0")/../backend"

echo "▶ 코드 복사"
COPYFILE_DISABLE=1 tar czf - \
  --exclude venv --exclude .venv --exclude uploads --exclude __pycache__ \
  --exclude '.env*' --exclude '*.pyc' \
  app requirements.txt \
  | ssh -i "$KEY" "$SERVER" "tar xzf - -C $REMOTE_DIR 2>/dev/null"

echo "▶ 라이브러리 설치 (requirements.txt가 바뀐 경우에만 실제로 설치됨)"
ssh -i "$KEY" "$SERVER" "cd $REMOTE_DIR && venv/bin/pip install -q --no-cache-dir -r requirements.txt"

echo "▶ 재시작"
ssh -i "$KEY" "$SERVER" "sudo systemctl restart moigo"

echo "▶ 확인 (서버가 느려서 켜지는 데 1분 정도 걸릴 수 있음)"
for _ in $(seq 1 40); do
  if curl -s -o /dev/null -f https://moigo-api.duckdns.org/v1/stocks; then
    echo "✓ https://moigo-api.duckdns.org/v1/stocks 정상"
    exit 0
  fi
  sleep 3
done
echo "✗ 2분 안에 응답이 없습니다. 로그 확인: ssh -i $KEY $SERVER 'sudo journalctl -u moigo -n 50'"
exit 1
