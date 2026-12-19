#!/bin/sh
# Use this clone as the installed theme: link it into Herdr's home. Run it once; it also
# installs a post-merge hook, so a later `git pull` updates the running window.
# Herdr doesn't see edits made behind a link, but re-creating the link reloads the mod.
set -eu
repo=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
home=${HERDR_APP_HOME:-$HOME/.config/herdr-app}
backup="$home.backup/$(date +%Y%m%d-%H%M%S)"

for p in mods/world-of-codecraft themes/World-of-Codecraft.json layouts/World-of-Codecraft.json; do
  mkdir -p "$home/$(dirname "$p")"
  if [ -e "$home/$p" ] && [ ! -L "$home/$p" ]; then
    mkdir -p "$backup/$(dirname "$p")"
    mv "$home/$p" "$backup/$p"
    echo "kept the old $p in $backup"
  fi
  ln -sfn "$repo/$p" "$home/$p"
done

hook="$repo/.git/hooks/post-merge"
if [ -d "$repo/.git/hooks" ] && [ ! -e "$hook" ]; then
  printf '#!/bin/sh\nexec "$(git rev-parse --show-toplevel)/link.sh"\n' > "$hook"
  chmod +x "$hook"
fi
echo "linked $repo into $home"
