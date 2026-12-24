#!/bin/sh
set -eu

npx prisma migrate deploy
node prisma/grant-app-role.mjs
exec node .output/server/index.mjs
