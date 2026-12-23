#!/usr/bin/env bash
# Owner-run, Android only. Never commit the keystore or credentials.
set +x
set -Eeuo pipefail
umask 077
export LC_ALL=C
repo='7ts8wphp9w-droid/Ravnsouth'
owner='7ts8wphp9w-droid'
alias_name='ravnsouth-android-upload'
die() { printf '%s\n' "$*" >&2; exit 1; }
for bin in gh keytool openssl base64 awk tr grep mktemp; do
  command -v "$bin" >/dev/null || die "Required tool not available: $bin"
done
[[ "$(gh api user --jq .login)" == "$owner" ]] ||
  die 'Sign in to the Ravnsouth owner account in this terminal first.'
[[ "$(gh api "repos/$repo" --jq .permissions.admin)" == true ]] ||
  die 'Repository administrator access is required. No key has been generated.'
names=(ANDROID_UPLOAD_KEYSTORE_BASE64 ANDROID_UPLOAD_KEYSTORE_PASSWORD ANDROID_UPLOAD_KEY_ALIAS ANDROID_UPLOAD_KEY_PASSWORD ANDROID_UPLOAD_CERT_SHA256)
existing="$(gh secret list --repo "$repo" --json name --jq '.[].name')" ||
  die 'Cannot read Actions secret names. No key has been generated.'
for name in "${names[@]}"; do
  if grep -Fxq "$name" <<< "$existing"; then
    die "STOP: $name already exists. Do not replace or rotate an existing key."
  fi
done
printf 'Generating a new Android-only upload key; no Apple settings are affected.\n'
tmp="$(mktemp -d "${TMPDIR:-/tmp}/ravnsouth-android-upload.XXXXXXXX")"
success=0
cleanup() {
  if [[ "$success" == 1 ]]; then
    rm -rf -- "$tmp"
  else
    printf 'Setup did not finish. Keep the private recovery directory %s in this session; do not share its contents or rerun blindly.\n' "$tmp" >&2
  fi
}
trap cleanup EXIT
RAVNSOUTH_KS_PASSWORD="$(openssl rand -hex 32)"
export RAVNSOUTH_KS_PASSWORD
printf '%s' "$RAVNSOUTH_KS_PASSWORD" > "$tmp/password"
keytool -genkeypair -keystore "$tmp/upload.p12" -storetype PKCS12 \
  -alias "$alias_name" -keyalg RSA -keysize 3072 -validity 10000 \
  -dname 'CN=Ravnsouth Android Upload, O=Ravnsouth Ltd, C=GB' \
  -storepass:env RAVNSOUTH_KS_PASSWORD -keypass:env RAVNSOUTH_KS_PASSWORD -noprompt
fingerprint="$(keytool -list -v -keystore "$tmp/upload.p12" -alias "$alias_name" \
  -storepass:env RAVNSOUTH_KS_PASSWORD | awk '/SHA256:/{sub(/^.*SHA256: /,"");gsub(/[:[:space:]]/,"");print;exit}')"
[[ "$fingerprint" =~ ^[0-9A-F]{64}$ ]] || die 'Could not verify upload certificate fingerprint.'
printf '%s' "$fingerprint" > "$tmp/fingerprint"
# Upload the key last. All secret values go via stdin to GitHub's encrypted secret store,
# never to source control, command-line arguments, or logs.
printf '%s' "$RAVNSOUTH_KS_PASSWORD" | gh secret set ANDROID_UPLOAD_KEYSTORE_PASSWORD --repo "$repo"
printf '%s' "$RAVNSOUTH_KS_PASSWORD" | gh secret set ANDROID_UPLOAD_KEY_PASSWORD --repo "$repo"
printf '%s' "$alias_name" | gh secret set ANDROID_UPLOAD_KEY_ALIAS --repo "$repo"
printf '%s' "$fingerprint" | gh secret set ANDROID_UPLOAD_CERT_SHA256 --repo "$repo"
base64 -w0 "$tmp/upload.p12" | gh secret set ANDROID_UPLOAD_KEYSTORE_BASE64 --repo "$repo"
unset RAVNSOUTH_KS_PASSWORD
existing="$(gh secret list --repo "$repo" --json name --jq '.[].name')"
for name in "${names[@]}"; do
  grep -Fxq "$name" <<< "$existing" || die "Expected secret name missing: $name"
done
success=1
printf 'SUCCESS: All 5 Android upload signing secret names are present. Android release signing still needs the signing audit.\n'
printf 'Public upload certificate SHA-256: %s\n' "$fingerprint"
