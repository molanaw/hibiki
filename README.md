# Hibiki • React + TypeScript + Vite

Existing site https://hibiki.molana.cloud/ on Firebase project hibiki-six-spark-7k2. This release replaces the default Hosting site and Firestore rules. Check for any additional production rules before deployment. Preserve the same domain to keep access to previous localStorage. No DNS change is required.

## First publish from the ZIP

Use a clean extracted directory including .github. Install Git, GitHub CLI and Google Cloud CLI. Run in Bash or Git Bash with a GitHub account that can push workflows and manage Actions variables, and the Google account that administers the project.

    gh auth login --hostname github.com --git-protocol https --web --scopes workflow
    gcloud auth login
    bash scripts/publish.sh

If already signed into gh without workflow permission use gh auth refresh -h github.com -s workflow. The script stops on a nonempty remote. It initializes a local Git repository, runs scripts/setup-cd.sh, then pushes main. Check the selected Google account with gcloud auth list. Setup enables IAM, STS, Rules and Hosting APIs, creates a dedicated deploy service account, grants Hosting and Rules admin, index admin for the Firebase CLI permission check, and service usage consumer. It configures a dedicated Workload Identity pool restricted to this repository and owner IDs, workflow and main. It sets the GitHub repository variable HIBIKI_WIF. No JSON keys, billing changes or personal tokens in the repository. Do not add other providers to the dedicated pool.

If the source is already on main, run only bash scripts/setup-cd.sh then gh workflow run firebase.yml --ref main after IAM propagation. Enable Actions in repo settings. Protect main and require reviews for workflow and rules changes. Each push to main checks TypeScript, builds, tests rules and two simulated browser sessions, then deploys rules followed by the tested dist artifact. PRs run CI only. Without HIBIKI_WIF the deploy job skips. Check https://github.com/molanaw/hibiki/actions and rerun after IAM propagation if needed.

## Local development

Use Node 24. Run npm ci then npm run dev for local guest practice, npm run build for dist. Production loads config from /__/firebase/init.json and requires Google Auth, a default Firestore database and hibiki.molana.cloud in authorized domains. For rules tests npm test uses JDK 25. For npm run test:ci also install Python Playwright and Chromium as shown in the workflow. Expected negative tests print PERMISSION_DENIED.

## Upgrade and verification

1. Before upgrading, export backups on devices with old progress. Open the new site first on the device with the most complete signed-in daily and mock history. Wait for tersinkron. The first device initializes users/{uid}/progress/six. Once present it takes priority over other old local histories. Guest and Google profiles remain separate. No automatic guest upload.
2. On the same Google account in another browser, verify the learned count, daily answers and remaining mock time. Check one review in each direction. Avoid working on the same question or exam simultaneously. For concurrent writes to the same field the last committed change wins. For cards, older review timestamps are rejected. Clock accuracy matters. The daily new-card counters use one array per day.
3. Use a personal device. Local storage and IndexedDB persist after sign-out. Wait for sync before switching devices. Current profile data includes day origin, level, daily counters, first and latest results, six mock states with answers, listening indicators, assistance and absolute section deadlines. Existing users/{uid}/sixCards IDs remain unchanged. Each login listens to learned cards and one profile document. Monitor Firebase usage.
4. For rollback revert the offending commit and deploy the prior known-good code. For the first release use Firebase Hosting release history to restore the previous site. Hosting rollback does not roll back Firestore rules. The new rules retain the legacy card path.

## Source

React components handle dashboard, daily and flashcard questions, mock selection, paper, timer display and results. src/sync.ts integrates Auth and Firestore. public/practice.js retains existing JavaScript scheduling calls, content, study logic, audio, reading room, stats and search. Trusted content markup is embedded. Keep numeric IDs stable. data/ contains reference exports, not the runtime source. Preserve source credits and licenses. Only dist is public on Hosting. The GitHub repository and study material are public, including practice answer keys.


## Hibiki World

The optional first-day-at-school experience lives at `/world.html`; open it using the dashboard link. It is an independent Vite entry and its Three.js renderer is dynamically imported only in 3D mode. It does not import the legacy study engine or Firebase. Guest World state uses `hibiki-world:guest:v1` and view preference `hibiki-world:mode:v1` in localStorage; it never reads account/profile keys. No login-specific World save or SRS awards in this release. Return to regular practice with the header link.

Controls: WASD or arrows, Shift to run, Q/R or drag to orbit, E to interact. Hold the on-screen buttons on touch devices. A text view shares the authored quest and progression; reduced motion suppresses bouncy animations. An unsupported/lost WebGL context falls back to that same text view. World restart affects only its own mission.

`npm run test:world` runs isolated quest/geometry tests, builds the two HTML entries and walks through the application in real Chromium (requires Python Playwright + Chromium, as in CI). `npm run test:ci` keeps existing emulator rules and browser sync checks and then runs World checks. See `docs/hibiki-world-implementation.md` for the release checklist, content map, evidence and limitations.
