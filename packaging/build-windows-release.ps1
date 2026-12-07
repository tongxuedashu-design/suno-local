[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$OutputDirectory,
    [string]$MakeNsis = 'makensis.exe',
    [string]$SevenZip = '7z.exe',
    [string]$Version = '0.20.1'
)

$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
if ($Version -notmatch '^\d+\.\d+\.\d+$') { throw 'Invalid release version.' }

$compiler = (Get-Command $MakeNsis -CommandType Application).Source
$extractor = (Get-Command $SevenZip -CommandType Application).Source
$root = Split-Path -Parent $PSScriptRoot
$output = [IO.Directory]::CreateDirectory($OutputDirectory).FullName
$cache = [IO.Directory]::CreateDirectory((Join-Path $PSScriptRoot 'cache')).FullName
$setupName = "Suno-Local-$Version-Windows11-x64-Setup.exe"
$distribution = Join-Path $output $setupName
if (Test-Path -LiteralPath $distribution) { throw "Output already exists: $distribution" }

$baseUrl = 'https://github.com/the13thhuhuzu/suno-local/releases/download/v0.2.0/'
$runtimeName = 'Suno-Local-0.2.0-Windows11-x64-Setup.exe'
$sourceNames = @('ffmpeg-9.0.2.tar.xz', 'lame-3.100.tar.gz')
$assets = [ordered]@{
    'Suno-Local-0.2.0-Windows11-x64-Setup.exe' = '0315e08326d126ab37fce9b01cb11ebdcbbd1b3b80141aa778cb8d1f9f1ef1fd'
    'ffmpeg-9.0.2.tar.xz' = '8c3850283eb25fa026482078a04051e0be17347b09ef81a0849bec15a96e002e'
    'lame-3.100.tar.gz' = 'ddfe36cab873794038ae2c1210557ad34857a4b6bdc515785d1da9e175b1da1e'
}
foreach ($file in $assets.Keys) {
    $download = Join-Path $cache $file
    if (-not (Test-Path -LiteralPath $download) -or (Get-FileHash -LiteralPath $download).Hash -ne $assets[$file]) {
        Invoke-WebRequest -UseBasicParsing -Uri ($baseUrl + $file) -OutFile $download -TimeoutSec 90
    }
    if ((Get-FileHash -LiteralPath $download).Hash -ne $assets[$file]) { throw "SHA-256 mismatch for $file" }
}

$stage = Join-Path $cache ('windows-release-' + [Guid]::NewGuid().ToString('N'))
$payload = Join-Path $stage 'payload'
New-Item -ItemType Directory -Path $payload -Force | Out-Null
try {
    $donor = Join-Path $cache $runtimeName
    $dependencies = @(
        'bin\node.exe', 'bin\ffmpeg.exe', 'bin\ffprobe.exe',
        'Third-Party\Sources.txt', 'Third-Party\Node-LICENSE.txt',
        'Third-Party\FFmpeg-LICENSE.txt', 'Third-Party\FFmpeg-build.txt',
        'Third-Party\LAME-LICENSE.txt', 'Third-Party\Zig-LICENSE.txt', 'Third-Party\MinGW-COPYING.txt'
    )
    & $extractor x $donor "-o$payload" @dependencies -y -bso0
    if ($LASTEXITCODE -ne 0) { throw 'Third-party runtime extraction failed.' }
    foreach ($file in $dependencies) {
        if (-not (Test-Path -LiteralPath (Join-Path $payload $file) -PathType Leaf)) { throw "Missing runtime file $file" }
    }

    $releaseSource = Join-Path $PSScriptRoot 'windows-release'
    foreach ($file in @('app.mjs', 'index.html', 'ui.js', 'README.zh-CN.md')) {
        Copy-Item -LiteralPath (Join-Path $releaseSource $file) -Destination $payload
    }
    Copy-Item -LiteralPath (Join-Path $root 'LICENSE') -Destination $payload

    $launcher = Join-Path $payload 'Suno Local.exe'
    & $compiler /V2 "/DOUTPUT=$launcher" (Join-Path $PSScriptRoot 'launcher.nsi')
    if ($LASTEXITCODE -ne 0) { throw 'Launcher compilation failed.' }

    $setup = Join-Path $stage $setupName
    $compileArgs = @(
        '/V2', "/DOUTPUT=$setup", "/DPAYLOAD=$payload", "/DVERSION=$Version",
        '/DSUNO_WINDOWS_RELEASE', '/DUNINSTALL_ID=TongxuedashuSunoLocal',
        '/DNATIVE_WINDOWS_BUILD', (Join-Path $PSScriptRoot 'windows.nsi')
    )
    & $compiler @compileArgs
    if ($LASTEXITCODE -ne 0) { throw 'Installer compilation failed.' }

    Copy-Item -LiteralPath $setup -Destination $distribution
    foreach ($file in $sourceNames) {
        Copy-Item -LiteralPath (Join-Path $cache $file) -Destination $output
    }
    $manifest = foreach ($file in @($setupName) + $sourceNames) {
        ((Get-FileHash -LiteralPath (Join-Path $output $file)).Hash.ToLowerInvariant()) + '  ' + $file
    }
    [IO.File]::WriteAllLines((Join-Path $output 'SHA256SUMS.txt'), [string[]]$manifest, [Text.Encoding]::ASCII)
    Write-Output $distribution
} finally {
    $item = Get-Item -LiteralPath $stage -ErrorAction SilentlyContinue
    if ($item -and $item.Parent.FullName -eq $cache -and $item.Name -match '^windows-release-[a-f0-9]{32}$' -and
            -not $item.Attributes.HasFlag([IO.FileAttributes]::ReparsePoint)) {
        Remove-Item -LiteralPath $item.FullName -Recurse -Force
    }
}
