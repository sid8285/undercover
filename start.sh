#!/usr/bin/env bash
# Serves Undercover on your local network so spymasters' phones can open the key link.
cd "$(dirname "$0")"

# Your address on the network: the interface the Mac uses for its internet connection
# (Wi-Fi, Ethernet or a dock), falling back to the usual Wi-Fi interfaces.
IFACE="$(route -n get default 2>/dev/null | awk '/interface:/{print $2}')"
IP=""
[ -n "$IFACE" ] && IP="$(ipconfig getifaddr "$IFACE" 2>/dev/null)"
[ -z "$IP" ] && IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)"
[ -z "$IP" ] && IP="$(hostname -I 2>/dev/null | awk '{print $1}')"
if [ -z "$IP" ]; then
  IP="localhost"
  echo "Couldn't find your network address; phones won't be able to open the spymaster link."
fi

# First free port from 8000 (or $PORT) upwards.
port_in_use() { lsof -nP -iTCP:"$1" -sTCP:LISTEN >/dev/null 2>&1; }
PORT="${PORT:-8000}"
for _ in $(seq 1 20); do
  port_in_use "$PORT" || break
  PORT=$((PORT + 1))
done
if port_in_use "$PORT"; then
  echo "Couldn't find a free port. Close other servers and try again."
  exit 1
fi

URL="http://$IP:$PORT/"
echo ""
echo "  🕵️  Undercover is running at  $URL"
echo "  Keep this window open while you play. Press Ctrl+C to stop."
echo ""

python3 -m http.server "$PORT" --bind 0.0.0.0 &
SERVER=$!
trap 'kill $SERVER 2>/dev/null' EXIT INT TERM

# Open the browser only once the server is actually answering.
for _ in $(seq 1 30); do
  if curl -s -o /dev/null "http://127.0.0.1:$PORT/"; then
    open "$URL" 2>/dev/null || xdg-open "$URL" 2>/dev/null
    break
  fi
  if ! kill -0 "$SERVER" 2>/dev/null; then
    echo "The server didn't start."
    exit 1
  fi
  sleep 0.2
done
wait "$SERVER"
