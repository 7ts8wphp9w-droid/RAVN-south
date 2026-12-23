#!/usr/bin/env bash
# One-time Android setup for the owner's GitHub Codespace only.
# Opens GitHub's official device authorization. No credential is sent to this
# repository, ChatGPT, or any other service. Only encrypted Actions secrets
# for the Ravnsouth Android upload key are written.
set +x
set -Eeuo pipefail
umask 077

repo='7ts8wphp9w-droid/Ravnsouth'
owner='7ts8wphp9w-droid'
die() { printf '\nSTOP: %s\n' "$*" >&2; exit 1; }
[[ "${CODESPACES:-}" == true && "${GITHUB_USER:-}" == "$owner" ]] ||
  die 'This task is only for the Ravnsouth owner in their own GitHub Codespace.'
cd "$(dirname "$0")/.."
for bin in gh keytool openssl base64 git mktemp grep tr; do
  command -v "$bin" >/dev/null || die "Required tool unavailable: $bin"
done
[[ "$(git branch --show-current)" == android/owner-upload-key-setup ]] ||
  die 'Open the dedicated Android owner setup branch only.'

printf '\nRAVNSOUTH - ANDROID UPLOAD KEY SETUP\n'
printf 'Apple credentials and the live website will not be changed.\n'
printf 'Checking GitHub permissions before creating any upload key.\n'

# In a Codespace the built-in repository token may have limited permissions.
# Don't access or print any credential; check permissions and secret names only.
owner_admin() {
  [[ "$(gh api --hostname github.com user --jq .login 2>/dev/null)" == "$owner" ]] &&
  [[ "$(gh api --hostname github.com "repos/$repo" --jq '.id == 1412986775 and .permissions.admin == true' 2>/dev/null)" == true ]] &&
  gh secret list --repo "$repo" --json name >/dev/null 2>&1
}
# Check actual write access with a uniquely named, non-sensitive temporary
# probe. Remove it before proceeding; never overwrite an existing secret.
can_write_android_secrets() {
  local probe result
  probe="RAVNSOUTH_ANDROID_SETUP_CHECK_$(openssl rand -hex 8 | tr '[:lower:]' '[:upper:]')"
  if ! printf '%s' 'permission-check-only' | gh secret set "$probe" --repo "$repo" >/dev/null 2>&1; then
    return 1
  fi
  if ! gh secret delete "$probe" --repo "$repo" >/dev/null 2>&1; then
    die "Permission probe could not be cleaned up: $probe. No upload key was created."
  fi
}
if ! owner_admin || ! can_write_android_secrets; then
  # GitHub CLI's own device flow runs in the user's Codespace, not an external
  # agent. Keep its local authorization configuration isolated and remove it.
  export GH_CONFIG_DIR="$(mktemp -d "${TMPDIR:-/tmp}/ravnsouth-owner-auth.XXXXXXXX")"
  cleanup_auth() {
    gh auth logout --hostname github.com --user "$owner" </dev/null >/dev/null 2>&1 || true
    rm -rf -- "$GH_CONFIG_DIR"
  }
  trap cleanup_auth EXIT
  unset GH_TOKEN GITHUB_TOKEN GH_ENTERPRISE_TOKEN GITHUB_ENTERPRISE_TOKEN
  export GH_HOST=github.com
  export GH_PROMPT_DISABLED=1
  export GH_BROWSER=/bin/true
  printf '\nOpen https://github.com/login/device on your iPhone.\n'
  printf 'Enter only the new one-time code displayed below on GitHub itself.\n'
  printf 'Authorize the official GitHub CLI as the Ravnsouth owner.\n'
  printf 'Return here; this task continues automatically.\n\n'
  gh auth login --hostname github.com --web --git-protocol https </dev/null ||
    die 'GitHub sign-in did not complete. No Android key was created.'
  owner_admin && can_write_android_secrets || die 'The signed-in account cannot write Ravnsouth Actions secrets. No key was generated.'
fi

# Existing names are never overwritten. The original validated script
# performs all key generation, encrypted secret storage, and verification.
bash scripts/provision-android-upload-key.sh
printf '\nDONE. Tell ChatGPT the setup shows SUCCESS. Do not send keys or tokens.\n'
