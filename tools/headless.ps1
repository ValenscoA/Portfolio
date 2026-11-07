# Starts one headless Edge with the DevTools protocol on 9333 and a throwaway
# profile, then waits. Kill the process to stop it; the probe attaches to it.
#   pwsh -File tools/headless.ps1
param([switch]$Fresh)

$ErrorActionPreference = 'Stop'
$exe = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
$profileDir = Join-Path $env:TEMP 'va-perf-profile'

# Only the headless instances wearing this profile are stopped. A browser the
# user actually has open shares the executable name and must be left alone.
Get-CimInstance Win32_Process -Filter "Name = 'msedge.exe'" |
  Where-Object { $_.CommandLine -like "*$profileDir*" } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep -Milliseconds 600

if ($Fresh -and (Test-Path -LiteralPath $profileDir)) {
  Remove-Item -LiteralPath $profileDir -Recurse -Force -ErrorAction SilentlyContinue
}

$arguments = @(
  '--headless=new',
  '--remote-debugging-port=9333',
  "--user-data-dir=$profileDir",
  '--no-first-run',
  '--no-default-browser-check',
  '--disable-extensions',
  '--disable-background-networking',
  '--hide-scrollbars',
  '--force-device-scale-factor=1',
  '--window-size=1440,900',
  'about:blank'
)

Start-Process -FilePath $exe -ArgumentList $arguments | Out-Null
Write-Output '[headless] edge started on :9333'
