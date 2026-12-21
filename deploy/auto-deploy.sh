#!/usr/bin/env bash
# Run by cron every two minutes: installs the newest image GitHub Actions published, after a backup.
# Nothing reaches into the server from outside; it only asks the registry whether something new is there.
# Pin a version with APP_IMAGE=ghcr.io/gingerlyi/cms:sha-xxxxxxx in .env. Steps are in DEPLOY.md.
set -euo pipefail
cd "$(dirname "$0")/.."

# One at a time: a deploy can take longer than the gap between two runs.
exec 9>/tmp/cms-auto-deploy.lock
flock -n 9 || exit 0

env_value() { sed -n "s/^$1=//p" .env | tail -n 1 | tr -d "\"'\r"; }

image="$(env_value APP_IMAGE)"
image="${image:-ghcr.io/gingerlyi/cms:latest}"

docker pull -q "$image" >/dev/null
wanted="$(docker image inspect -f '{{.Id}}' "$image")"
running="$(docker inspect -f '{{.Image}}' cms-app 2>/dev/null || true)"
[ "$wanted" = "$running" ] && exit 0

log() { echo "$(date '+%F %T') $*"; }
# Same bot as the order messages; silent when TELEGRAM_* in .env is empty.
telegram() {
    token="$(env_value TELEGRAM_BOT_TOKEN)" chat="$(env_value TELEGRAM_CHAT_ID)"
    [ -n "$token" ] && [ -n "$chat" ] || return 0
    curl -fsS -m 10 -o /dev/null --data-urlencode "chat_id=$chat" --data-urlencode "text=$1" \
        "https://api.telegram.org/bot$token/sendMessage" || log "telegram message failed"
}

commit="$(docker image inspect -f '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")"
commit="${commit:0:7}"
status=starting
trap 'if [ $? = 0 ]; then telegram "✅ Website sudah diperbarui ke versi $commit."; else telegram "❌ Update ke versi $commit gagal (status: $status). Cek di server: tail ~/cms-deploy.log"; fi' EXIT
log "installing $image, commit $commit"
bash deploy/backup.sh
docker compose up -d app

for _ in $(seq 1 60); do
    status="$(docker inspect -f '{{.State.Health.Status}}' cms-app)"
    [ "$status" = healthy ] && break
    sleep 5
done
log "cms-app is $status"

# Each image is about 800 MB; old ones would fill the disk within weeks. Only this project's, never other apps'.
docker image prune -f --filter "label=org.opencontainers.image.source=https://github.com/gingerlyi/CMS" >/dev/null
[ "$status" = healthy ]
