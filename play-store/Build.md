# Building Hex & Crown on this PC

Run the following in a new PowerShell window from the repository root, under the Windows account used for signing.

```powershell
cd hex-and-crown
npm.cmd ci
.\build-release.ps1
```

The script uses JDK 21 and Android SDK platform 36 with build tools 35.0.0. The temporary installation is under %TEMP%\hexbuild26. If Windows clears it, install those tools again and set JAVA_HOME and ANDROID_HOME.

Find the test APK at android/app/build/outputs/apk/debug/app-debug.apk and the Play bundle at android/app/build/outputs/bundle/release/app-release.aab. A debug installation uses a different key from Play. Uninstall it before switching to a Play test track.

## Protect your upload key

The local signing directory is %LOCALAPPDATA%\HexCrownSigning. The upload.p12 keystore uses alias upload. Windows protects password.dpapi for this account on this PC. Copying the two files alone to another computer will not recover the password.

Before replacing this PC, back up upload.p12 to encrypted storage and save its password separately in a trusted password manager. In a private Windows PowerShell session, the following retrieves the password for your own use. It displays the password on screen. Never share the output or commit it.

```powershell
$secret = Get-Content "$env:LOCALAPPDATA\HexCrownSigning\password.dpapi" | ConvertTo-SecureString
([pscredential]::new('upload', $secret)).GetNetworkCredential().Password
```
