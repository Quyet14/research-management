param(
  [string]$HostName = "127.0.0.1",
  [int]$Port = 3306,
  [string]$UserName = "root",
  [string]$Database = "nckh",
  [string]$OutputDirectory = "$PSScriptRoot\..\backups",
  [string]$FileStorageDirectory = "$PSScriptRoot\..\apps\api\private-files"
)

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
if ($HostName -notmatch '^[A-Za-z0-9_.:-]+$' -or $UserName -notmatch '^[A-Za-z0-9_.@$-]+$' -or $Database -notmatch '^[A-Za-z0-9_$-]+$') {
  throw "HostName, UserName, or Database contains unsupported characters."
}
New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
$outputFile = Join-Path $OutputDirectory ("nckh-$timestamp.sql")
$storagePath = (Resolve-Path -LiteralPath $FileStorageDirectory -ErrorAction Stop).Path
$storedFiles = @(Get-ChildItem -LiteralPath $storagePath -File -Recurse)
$archiveFile = Join-Path $OutputDirectory ("nckh-$timestamp-files.zip")
$manifestFile = Join-Path $OutputDirectory ("nckh-$timestamp.manifest.json")

$started = Get-Date
$mysqlDump = Get-Command mysqldump -ErrorAction SilentlyContinue
if (-not $mysqlDump) {
  $candidate = "d:\program files\xampp\mysql\bin\mysqldump.exe"
  if (Test-Path -LiteralPath $candidate) { $mysqlDump = Get-Item $candidate }
}
if (-not $mysqlDump) { throw "mysqldump.exe is not installed or not in PATH." }
$mysqlDumpPath = if ($mysqlDump.Source) { $mysqlDump.Source } elseif ($mysqlDump.Path) { $mysqlDump.Path } else { $mysqlDump.FullName }
$dumpProcess = New-Object System.Diagnostics.Process
$dumpProcess.StartInfo.FileName = $mysqlDumpPath
$dumpProcess.StartInfo.Arguments = "--default-character-set=utf8mb4 --host=$HostName --port=$Port --user=$UserName --routines --triggers --events --single-transaction $Database"
$dumpProcess.StartInfo.UseShellExecute = $false
$dumpProcess.StartInfo.RedirectStandardOutput = $true
if (-not $dumpProcess.Start()) { throw "Could not start mysqldump." }
$outputStream = [IO.File]::Create($outputFile)
try {
  $dumpProcess.StandardOutput.BaseStream.CopyTo($outputStream)
} finally {
  $outputStream.Dispose()
}
$dumpProcess.WaitForExit()
if ($dumpProcess.ExitCode -ne 0) { throw "mysqldump failed with exit code $($dumpProcess.ExitCode)" }
$dumpProcess.Dispose()

if ($storedFiles.Count -gt 0) {
  Compress-Archive -Path (Join-Path $storagePath '*') -DestinationPath $archiveFile -CompressionLevel Optimal
}

$manifest = [ordered]@{
  formatVersion = 1
  createdAt = (Get-Date).ToUniversalTime().ToString("o")
  host = $HostName
  port = $Port
  database = $Database
  databaseFile = [IO.Path]::GetFileName($outputFile)
  databaseSha256 = (Get-FileHash -LiteralPath $outputFile -Algorithm SHA256).Hash
  fileStorageArchive = if ($storedFiles.Count -gt 0) { [IO.Path]::GetFileName($archiveFile) } else { $null }
  fileStorageSha256 = if ($storedFiles.Count -gt 0) { (Get-FileHash -LiteralPath $archiveFile -Algorithm SHA256).Hash } else { $null }
  fileCount = $storedFiles.Count
}
$manifest | ConvertTo-Json | Set-Content -LiteralPath $manifestFile -Encoding UTF8

$elapsed = (Get-Date) - $started
$size = (Get-Item $outputFile).Length
Write-Output ("Backup created: {0}" -f $outputFile)
Write-Output ("Duration: {0:N1} seconds; size: {1:N0} bytes" -f $elapsed.TotalSeconds, $size)
Write-Output ("File storage files: {0}; archive: {1}" -f $storedFiles.Count, $(if ($storedFiles.Count -gt 0) { $archiveFile } else { "empty" }))
Write-Output ("Integrity manifest: {0}" -f $manifestFile)
