#!/usr/bin/env bash
set -euo pipefail
node --test tests/study.test.mjs
node rules.test.mjs
temp=$(mktemp -d "$PWD/.test-XXXXXX")
trap 'rm -rf "$temp"' EXIT
cp -r src index.html world.html vite.config.mts public "$temp/"
# Only the disposable emulator build uses this simulated identity.
python3 - "$temp/src/sync.ts" <<'PY'
import sys,pathlib
p=pathlib.Path(sys.argv[1])
source=p.read_text()
start=source.index(' const res=await')
end=source.index(' const auth=')
source="import {connectFirestoreEmulator} from 'firebase/firestore'\n"+source[:start]+"""
 const app=initializeApp({apiKey:'demo',projectId:'demo-hibiki'})
"""+source[end:]
source=source.replace('onAuthStateChanged(auth,user=>{',"""connectFirestoreEmulator(db,'127.0.0.1',8080,{mockUserToken:{sub:'tester'}})
 ;(user=>{""")
i=source.rindex(' })')
p.write_text(source[:i]+" })({uid:'tester',email:'test'})"+source[i+3:])
PY
node_modules/.bin/vite build "$temp" --outDir test-dist
(cd "$temp" && python3 ../tests/sync.py)

# Production guest-mode World checks are separate from the simulated identity.
npm run test:world
python3 tests/study.py
