#!/bin/sh
set -eu

AGENT_CONFIG=/openbao/agent.hcl

if [ -f "$AGENT_CONFIG" ] && grep -Eq '^[[:space:]]*exec[[:space:]]*\{' "$AGENT_CONFIG"; then
  exec bao agent -config="$AGENT_CONFIG"
fi

exec ./start.sh
