#!/usr/bin/env bash
# Daily copy of the database and uploaded photos, run from cron. Restore steps are in DEPLOY.md.
set -euo pipefail
umask 077

dir="${BACKUP_DIR:-$HOME/cms-backups}"
day="$(date +%F)"
mkdir -p "$dir"

# Temporary names first: a copy that dies halfway must never look like a good backup.
docker exec cms-db sh -c 'MYSQL_PWD="$MYSQL_ROOT_PASSWORD" exec mysqldump --single-transaction --no-tablespaces -uroot "$MYSQL_DATABASE"' | gzip > "$dir/.db.tmp"
mv "$dir/.db.tmp" "$dir/db-$day.sql.gz"

docker exec cms-app tar -cf - -C /var/www/html/storage/app/public . > "$dir/.uploads.tmp"
mv "$dir/.uploads.tmp" "$dir/uploads-$day.tar"

# Last on purpose: if the copies above start failing, the older good ones are not thrown away.
find "$dir" -maxdepth 1 -type f \( -name 'db-*' -o -name 'uploads-*' \) -mtime +13 -delete

echo "$(date '+%F %T') ok: $(du -h "$dir/db-$day.sql.gz" | cut -f1) database, $(du -h "$dir/uploads-$day.tar" | cut -f1) photos"
