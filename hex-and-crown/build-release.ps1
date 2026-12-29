$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$tools = Join-Path $env:TEMP 'hexbuild26'
if (!$env:JAVA_HOME -and (Test-Path "$tools\jdk\bin\java.exe")) {
    $env:JAVA_HOME = "$tools\jdk"
}
if ($env:JAVA_HOME) { $env:Path = "$env:JAVA_HOME\bin;$env:Path" }
if (!$env:ANDROID_HOME -and (Test-Path "$tools\sdk\platforms\android-36")) {
    $env:ANDROID_HOME = "$tools\sdk"
}
if (!$env:GRADLE_USER_HOME -and (Test-Path "$tools\gradle")) {
    $env:GRADLE_USER_HOME = "$tools\gradle"
}
# Materialize synced files as ordinary files for Gradle's file snapshotter.
if ($PSScriptRoot -match '\\OneDrive[^\\]*\\') {
    $stage = Join-Path $env:TEMP ("hex-build-" + [guid]::NewGuid())
    New-Item -ItemType Directory $stage | Out-Null
    tar.exe -cf "$stage\source.tar" --exclude=android/.gradle --exclude=android/app/build --exclude=android/build --exclude=android/capacitor-cordova-android-plugins/build android dist package.json package-lock.json capacitor.config.json build-release.ps1 node_modules
    if ($LASTEXITCODE) { throw 'Could not collect Android sources' }
    tar.exe -xf "$stage\source.tar" -C $stage
    if ($LASTEXITCODE) { throw 'Could not unpack Android sources' }
    powershell.exe -NoProfile -File "$stage\build-release.ps1"
    if ($LASTEXITCODE) { throw 'Local build failed' }
    foreach ($file in 'apk\debug\app-debug.apk','bundle\release\app-release.aab') {
        $relative = "android\app\build\outputs\$file"
        New-Item -ItemType Directory -Force (Split-Path $relative) | Out-Null
        Copy-Item "$stage\$relative" $relative
    }
    return
}
$keys = Join-Path $env:LOCALAPPDATA 'HexCrownSigning'
$secret = Get-Content "$keys\password.dpapi" | ConvertTo-SecureString
$credential = [pscredential]::new('upload', $secret)
npm.cmd run cap:sync
if ($LASTEXITCODE) { throw 'Capacitor sync failed' }
Push-Location android
try {
    $env:KEYSTORE_FILE = "$keys\upload.p12"
    $env:KEY_ALIAS = 'upload'
    $env:KEYSTORE_PASSWORD = $credential.GetNetworkCredential().Password
    $env:KEY_PASSWORD = $env:KEYSTORE_PASSWORD
    .\gradlew.bat --no-daemon --max-workers=2 :app:assembleDebug :app:bundleRelease
    if ($LASTEXITCODE) { throw 'Build failed' }
    $bundle = 'app\build\outputs\bundle\release\app-release.aab'
    $result = jarsigner.exe '-J-Duser.language=en' -verify $bundle
    if ($LASTEXITCODE -or !($result -match 'jar verified\.')) { throw 'Signature check failed' }
    Write-Output "Verified $bundle"
} finally {
    Remove-Item Env:KEYSTORE_PASSWORD,Env:KEY_PASSWORD,Env:KEY_ALIAS,Env:KEYSTORE_FILE -ErrorAction SilentlyContinue
    Pop-Location
}
