#!/bin/sh
set -e

if [ "$RUN_DB_PUSH" = "true" ]; then
  MAX_RETRIES=30
  RETRY_COUNT=0

  echo "Waiting for database and applying Prisma schema..."
  until prisma db push --skip-generate; do
    RETRY_COUNT=$((RETRY_COUNT + 1))
    if [ "$RETRY_COUNT" -ge "$MAX_RETRIES" ]; then
      echo "Database did not become ready after $MAX_RETRIES attempts. Exiting."
      exit 1
    fi
    echo "Database not ready yet (attempt $RETRY_COUNT/$MAX_RETRIES). Retrying in 2s..."
    sleep 2
  done
fi

if [ "$RUN_SEED" = "true" ]; then
  echo "Running database seed..."
  if tsx prisma/seed.ts; then
    echo "Database seed completed."
  else
    echo "Warning: database seed exited with non-zero status; continuing startup."
  fi
fi

exec "$@"
