<#
.SYNOPSIS
    Builds the Spring Boot jar on this machine and deploys it to the server.

.DESCRIPTION
    1. Builds build/libs/<JarName> with Gradle (clean bootJar).
    2. Uploads it to the server as <JarName>.new. The running app is not touched yet.
    3. On the server, in one SSH session:
         - checks the upload's SHA-256 against the local jar (catches broken uploads),
         - stops the running app (SIGTERM, then SIGKILL after 30 s),
         - deletes the old jar and moves the new one into place,
         - keeps the previous log as <LogName>.prev,
         - starts the new jar with nohup and waits for "Started CoupenApplication".
    If the build, the upload or the checksum fails, the old app keeps running.

    Building and uploading before stopping keeps the downtime to the restart itself, and
    never overwrites a jar that a running JVM still has open.

.PARAMETER SshHost
    The server: an alias from ~/.ssh/config (recommended, see NOTES) or user@ip.

.PARAMETER AppArgs
    Extra Spring Boot arguments, e.g. '--server.port=8084'. Must not contain single quotes.

.EXAMPLE
    .\deploy.ps1

.EXAMPLE
    .\deploy.ps1 -AppArgs '--server.port=8084'

.EXAMPLE
    .\deploy.ps1 -SkipBuild        # redeploy the jar that is already in build/libs

.NOTES
    Passwordless login, one-time setup (run in PowerShell on this machine):

      1. ssh-keygen -t ed25519 -f "$HOME\.ssh\bhumi_deploy" -C "bhumi-deploy"
      2. Get-Content "$HOME\.ssh\bhumi_deploy.pub" | ssh root@<server-ip> "mkdir -p ~/.ssh && chmod 700 ~/.ssh && cat >> ~/.ssh/authorized_keys && chmod 600 ~/.ssh/authorized_keys"
         (asks for the server password one last time)
      3. Add to $HOME\.ssh\config:
            Host bhumi
                HostName <server-ip>
                User root
                IdentityFile ~/.ssh/bhumi_deploy
                IdentitiesOnly yes
                ServerAliveInterval 30
      4. Test: ssh -o BatchMode=yes bhumi "echo ok"   -> prints ok, no password prompt.

    Server-side settings: if <RemoteDir>/app.env exists, it is loaded before the app starts.
    Put KEY=value lines there (e.g. LLM_PROVIDER=local, SERVER_PORT=8084, JAVA_OPTS=-Xmx1g).
    A non-interactive SSH session does not read the exports in ~/.bashrc.
#>
[CmdletBinding()]
param(
    [string]$SshHost           = 'bhumi',
    [string]$RemoteDir         = '/root/bhumi-holiday',
    [string]$JarName           = 'coupen-0.0.1-SNAPSHOT.jar',
    [string]$LogName           = 'coupen.log',
    [string]$AppArgs           = '',
    [int]   $StartupTimeoutSec = 180,
    [switch]$SkipBuild
)

$ErrorActionPreference = 'Stop'
Set-Location -Path $PSScriptRoot

function Write-Step([string]$Message) {
    Write-Host ''
    Write-Host "==> $Message" -ForegroundColor Cyan
}

if ($AppArgs.Contains("'")) {
    throw "AppArgs must not contain single quotes."
}

# Runs on the server through 'bash -s'. Arguments: dir, jar, expected sha256, log, timeout, app args.
# Exit codes: 0 started, 2 bad upload (old app untouched), 3 could not stop, 4 failed to start, 5 timed out.
$remoteScript = @'
set -eu
DIR="$1"; JAR="$2"; EXPECTED_SHA="$3"; LOG="$4"; TIMEOUT="$5"; APP_ARGS="${6:-}"
NEW="$JAR.new"
# Matches "java ... <jar>" however the app was started (relative or absolute path).
PATTERN="java .*$(printf '%s' "$JAR" | sed 's/\./\\./g')"

cd "$DIR"

echo "[server] Verifying upload..."
if [ ! -f "$NEW" ]; then
    echo "[server] $DIR/$NEW not found. The running app was not touched."
    exit 2
fi
ACTUAL_SHA=$(sha256sum "$NEW" | cut -d' ' -f1)
if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
    echo "[server] Checksum mismatch, the upload is damaged. The running app was not touched."
    rm -f "$NEW"
    exit 2
fi

PIDS=$(pgrep -f "$PATTERN" || true)
if [ -n "$PIDS" ]; then
    echo "[server] Stopping running app, PID(s): $(echo $PIDS)"
    kill $PIDS || true
    for i in $(seq 1 30); do
        pgrep -f "$PATTERN" > /dev/null || break
        sleep 1
    done
    if pgrep -f "$PATTERN" > /dev/null; then
        echo "[server] Still running after 30 s, forcing stop..."
        pkill -9 -f "$PATTERN" || true
        sleep 2
    fi
    if pgrep -f "$PATTERN" > /dev/null; then
        echo "[server] Could not stop the app. The new jar is left at $DIR/$NEW."
        exit 3
    fi
else
    echo "[server] App was not running."
fi

echo "[server] Replacing $JAR..."
rm -f "$JAR"
mv "$NEW" "$JAR"

if [ -f "$LOG" ]; then
    mv -f "$LOG" "$LOG.prev"
fi

if [ -f app.env ]; then
    echo "[server] Loading app.env"
    set -a
    . ./app.env
    set +a
fi

echo "[server] Starting $JAR $APP_ARGS"
nohup java ${JAVA_OPTS:-} -jar "$JAR" $APP_ARGS > "$LOG" 2>&1 < /dev/null &
PID=$!

echo "[server] Waiting up to ${TIMEOUT} s for startup (PID $PID)..."
for i in $(seq 1 "$TIMEOUT"); do
    if grep -q "Started CoupenApplication" "$LOG"; then
        echo "[server] $(grep -m1 'Started CoupenApplication' "$LOG")"
        exit 0
    fi
    if grep -qE "APPLICATION FAILED TO START|Application run failed" "$LOG" || ! kill -0 "$PID" 2> /dev/null; then
        echo "[server] The app failed to start. Last 60 lines of $DIR/$LOG:"
        tail -n 60 "$LOG"
        exit 4
    fi
    sleep 1
done
echo "[server] No startup message after ${TIMEOUT} s. Last 30 lines of $DIR/$LOG:"
tail -n 30 "$LOG"
exit 5
'@

# -- 1. SSH access ------------------------------------------------------------
Write-Step "Checking key-based SSH access to $SshHost"
ssh -o BatchMode=yes -o ConnectTimeout=10 $SshHost "true"
if ($LASTEXITCODE -ne 0) {
    Write-Warning ("Cannot log in to $SshHost without a password (no key set up, unknown host key, " +
                   "or server unreachable). You may be asked for the password twice. " +
                   "See the one-time setup: Get-Help .\deploy.ps1 -Full")
}

# -- 2. Build -----------------------------------------------------------------
$jarPath = "build/libs/$JarName"
if ($SkipBuild) {
    Write-Step "Skipping build, using existing $jarPath"
} else {
    Write-Step "Building $JarName (gradlew clean bootJar)"
    & .\gradlew.bat clean bootJar
    if ($LASTEXITCODE -ne 0) { throw "Gradle build failed (exit code $LASTEXITCODE). Nothing was deployed." }
}
if (-not (Test-Path -Path $jarPath)) { throw "$jarPath not found. Nothing was deployed." }

$jarInfo = Get-Item -Path $jarPath
$sha256  = (Get-FileHash -Path $jarPath -Algorithm SHA256).Hash.ToLower()
Write-Host ("    {0:N1} MB, built {1}, sha256 {2}" -f ($jarInfo.Length / 1MB), $jarInfo.LastWriteTime, $sha256)

# -- 3. Upload (relative path: avoids scp reading 'C:' as a host name) -------
$remoteNew = "$RemoteDir/$JarName.new"
Write-Step "Uploading to ${SshHost}:$remoteNew"
scp $jarPath "${SshHost}:$remoteNew"
if ($LASTEXITCODE -ne 0) { throw "Upload failed (exit code $LASTEXITCODE). The running app was not touched." }

# -- 4. Verify, stop, swap, start ---------------------------------------------
# The script travels base64-encoded so Windows line endings and quoting cannot change it.
Write-Step "Swapping the jar and restarting the app on $SshHost"
$scriptBytes = [System.Text.Encoding]::UTF8.GetBytes(($remoteScript -replace "`r", ''))
$encoded     = [System.Convert]::ToBase64String($scriptBytes)
$remoteCmd   = "echo $encoded | base64 -d | bash -s -- '$RemoteDir' '$JarName' '$sha256' '$LogName' '$StartupTimeoutSec' '$AppArgs'"
ssh $SshHost $remoteCmd
$rc = $LASTEXITCODE

switch ($rc) {
    0       { Write-Step "Deployed. Follow the log with: ssh $SshHost `"tail -f $RemoteDir/$LogName`"" }
    2       { throw "The upload did not match the local jar. The old app is still running. Run the script again." }
    3       { throw "Could not stop the running app. Check it on the server: ps -ef | grep java" }
    4       { throw "The new app failed to start (log above). The previous log is $RemoteDir/$LogName.prev." }
    5       { throw "The app did not report startup within $StartupTimeoutSec s. It may still be starting: check $RemoteDir/$LogName." }
    default { throw "Remote step failed (exit code $rc)." }
}
