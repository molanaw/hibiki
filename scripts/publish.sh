#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
for cmd in git gh gcloud; do command -v "$cmd" >/dev/null || { echo "Install $cmd first"; exit 1; }; done
repo=molanaw/hibiki
url="https://github.com/$repo.git"
gh auth status >/dev/null 2>&1 || gh auth login --hostname github.com --git-protocol https --web --scopes workflow
if [[ -z $(gcloud auth list --filter=status:ACTIVE --format='value(account)') ]]; then gcloud auth login; fi
test -f .github/workflows/firebase.yml
if [[ ! -d .git ]]; then
 if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then echo 'Extract into a separate directory.'; exit 1; fi
 git init -b main
 git remote add origin "$url"
fi
test "$(git remote get-url origin)" = "$url"
test "$(git branch --show-current)" = main
gitgh(){ git -c credential.helper= -c 'credential.helper=!gh auth git-credential' "$@"; }
refs=$(gitgh ls-remote --heads origin)
if [[ -n "$refs" ]]; then echo 'Remote has branches. Stopping to protect existing work.'; exit 1; fi
if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
 git add .github/workflows/firebase.yml .gitignore README.md data firebase.json firestore.rules index.html package*.json public rules.test.mjs scripts src tests tsconfig.json
 login=$(gh api user --jq .login)
 id=$(gh api user --jq .id)
 git -c user.name="$login" -c user.email="$id+$login@users.noreply.github.com" commit -m 'Build Hibiki React study app with Firebase progress sync and CI/CD'
fi
bash scripts/setup-cd.sh
gitgh push -u origin main
echo 'Track CI and deployment at https://github.com/molanaw/hibiki/actions'
