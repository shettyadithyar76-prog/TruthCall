$ErrorActionPreference = "Stop"

Write-Host "Checking Docker daemon..."
docker info --format "{{.ServerVersion}}" | Out-Null
if ($LASTEXITCODE -ne 0) {
  Write-Error "Docker Desktop is not running. Please start Docker Desktop and re-run this script."
}

Write-Host "Building TruthCall Android APK inside Docker (BuildKit enabled)..."
$env:DOCKER_BUILDKIT = "1"
docker build -f apps/mobile/Dockerfile.android -t truthcall-apk-builder .
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

$cid = docker create truthcall-apk-builder
try {
  docker cp "${cid}:/out/TruthCall.apk" "./TruthCall.apk"
  Write-Host "APK ready: $((Resolve-Path './TruthCall.apk').Path)"
} finally {
  docker rm $cid | Out-Null
}
