#!/usr/bin/env bash
set -euo pipefail
# Run once as project administrator using gcloud and gh. No service account keys.
project=hibiki-six-spark-7k2
repo=molanaw/hibiki
pool=hibiki-actions
sa="hibiki-deploy@$project.iam.gserviceaccount.com"
test "$(gh api repos/$repo --jq .id)" = 1514556658
number=$(gcloud projects describe "$project" --format='value(projectNumber)')
test -n "$number"
gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com firebasehosting.googleapis.com firebaserules.googleapis.com --project="$project"
if ! gcloud iam service-accounts describe "$sa" --project="$project" >/dev/null 2>&1; then
 gcloud iam service-accounts create hibiki-deploy --project="$project"
fi
for role in datastore.indexAdmin firebasehosting.admin firebaserules.admin serviceusage.serviceUsageConsumer; do
 gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:$sa" --role="roles/$role" --condition=None --quiet >/dev/null
done
args=(--location=global --project="$project")
if ! gcloud iam workload-identity-pools describe "$pool" "${args[@]}" >/dev/null 2>&1; then
 gcloud iam workload-identity-pools create "$pool" "${args[@]}"
fi
provider=(--workload-identity-pool="$pool" "${args[@]}")
op=create-oidc
if gcloud iam workload-identity-pools providers describe github "${provider[@]}" >/dev/null 2>&1; then op=update-oidc; fi
gcloud iam workload-identity-pools providers "$op" github "${provider[@]}" \
 --issuer-uri=https://token.actions.githubusercontent.com \
 --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
 --attribute-condition="assertion.repository_id=='1514556658' && assertion.repository_owner_id=='88649781' && assertion.ref=='refs/heads/main' && assertion.workflow_ref=='molanaw/hibiki/.github/workflows/firebase.yml@refs/heads/main' && assertion.event_name in ['push','workflow_dispatch']"
path="projects/$number/locations/global/workloadIdentityPools/$pool"
gcloud iam service-accounts add-iam-policy-binding "$sa" --project="$project" --role=roles/iam.workloadIdentityUser --member="principalSet://iam.googleapis.com/$path/attribute.repository_id/1514556658"
gh variable set HIBIKI_WIF --repo "$repo" --body "$path/providers/github"
echo 'Ready. After IAM propagation, push main or run gh workflow run firebase.yml --ref main'
