#!/bin/zsh
# Double-click to play. Serves this folder on your own machine and opens the game.
# Close this Terminal window to stop it.
cd "$(dirname "$0")"
PORT=8947
( sleep 1; open "http://127.0.0.1:$PORT/index.html" ) &
exec python3 -m http.server $PORT --bind 127.0.0.1
