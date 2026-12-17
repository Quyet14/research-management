param(
  [Parameter(Mandatory=$true)][string]$BackupFile,
  [string]$HostName = "127.0.0.1",
  [int]$Port = 3306,
  [string]$UserName = "root",
  [string]$Database = "nckh",
  [string]$FileArchive,
  [string]$FileStorageDirectory = "$PSScriptRoot\..\apps\api\private-files",
  [switch]$Confirmed
)

if (-not $Confirmed) { throw "Restore is destructive. Re-run with -Confirmed after stopping API/worker traffic." }
if (-not (Test-Path -LiteralPath $BackupFile)) { throw "Backup file not found: $BackupFile" }
if ($HostName -notmatch '^[A-Za-z0-9_.:-]+$' -or $UserName -notmatch '^[A-Za-z0-9_.@$-]+$' -or $Database -notmatch '^[A-Za-z0-9_$-]+$') {
  throw "HostName, UserName, or Database contains unsupported characters."
}

$backup = (Resolve-Path -LiteralPath $BackupFile).Path
$manifestPath = Join-Path (Split-Path -Parent $backup) (([IO.Path]::GetFileNameWithoutExtension($backup)) + ".manifest.json")
$manifest = $null
$restoreFileStorage = $false
if (Test-Path -LiteralPath $manifestPath) {
  $manifest = Get-Content -LiteralPath $manifestPath -Raw | ConvertFrom-Json
  if ($manifest.databaseFile -ne [IO.Path]::GetFileName($backup)) { throw "Manifest database filename does not match the selected backup." }
  $databaseHash = (Get-FileHash -LiteralPath $backup -Algorithm SHA256).Hash
  if ($databaseHash -ne $manifest.databaseSha256) { throw "Database backup checksum mismatch." }
  if (-not $FileArchive -and $manifest.fileStorageArchive) {
    $FileArchive = Join-Path (Split-Path -Parent $manifestPath) $manifest.fileStorageArchive
  }
  if ($manifest.fileCount -gt 0 -and -not $FileArchive) { throw "The manifest requires the matching file archive." }
  $restoreFileStorage = $manifest.fileCount -ge 0
}
if ($FileArchive) {
  if (-not (Test-Path -LiteralPath $FileArchive)) { throw "File archive not found: $FileArchive" }
  $FileArchive = (Resolve-Path -LiteralPath $FileArchive).Path
  if ($manifest -and (Get-FileHash -LiteralPath $FileArchive -Algorithm SHA256).Hash -ne $manifest.fileStorageSha256) {
    throw "File storage archive checksum mismatch."
  }
  $restoreFileStorage = $true
}

Write-Output "Restore scope: database '$Database' on ${HostName}:$Port"
Write-Output "Restore source: $backup"
if ($FileArchive) { Write-Output "File storage source: $FileArchive" }

$started = Get-Date
$mysql = Get-Command mysql -ErrorAction SilentlyContinue
if (-not $mysql) {
  $candidate = "d:\program files\xampp\mysql\bin\mysql.exe"
  if (Test-Path -LiteralPath $candidate) { $mysql = Get-Item $candidate }
}
if (-not $mysql) { throw "mysql.exe is not installed or not in PATH." }
$mysqlPath = if ($mysql.Source) { $mysql.Source } elseif ($mysql.Path) { $mysql.Path } else { $mysql.FullName }

Add-Type -AssemblyName System.IO.Compression.FileSystem
$targetPath = [IO.Path]::GetFullPath($FileStorageDirectory)
$volumeRoot = [IO.Path]::GetPathRoot($targetPath)
if ($FileArchive -and $targetPath.TrimEnd('\') -eq $volumeRoot.TrimEnd('\')) { throw "File storage restore cannot target a drive root." }
$stagePath = $null
if ($restoreFileStorage) {
 $parentPath = Split-Path -Parent $targetPath
 New-Item -ItemType Directory -Force -Path $parentPath | Out-Null
 $stagePath = Join-Path $parentPath (".nckh-restore-" + [guid]::NewGuid().ToString("N"))
 New-Item -ItemType Directory -Path $stagePath | Out-Null
}
if ($FileArchive) {
 $stageFullPath = [IO.Path]::GetFullPath($stagePath).TrimEnd('\') + '\'
 $archive = [IO.Compression.ZipFile]::OpenRead($FileArchive)
 try {
   $filesInArchive = 0
   foreach ($entry in $archive.Entries) {
     $relativePath = $entry.FullName.Replace('/', '\')
     if ([IO.Path]::IsPathRooted($relativePath) -or $relativePath -match '(^|\\)\.\.(\\|$)' -or $relativePath -match '^[A-Za-z]:') {
       throw "Unsafe path in file archive: $($entry.FullName)"
     }
     if ((($entry.ExternalAttributes -shr 16) -band 0xF000) -eq 0xA000) { throw "Symbolic links are not allowed in file archives." }
     $destination = [IO.Path]::GetFullPath((Join-Path $stagePath $relativePath))
     if (-not $destination.StartsWith($stageFullPath, [StringComparison]::OrdinalIgnoreCase)) { throw "Archive entry escapes the restore directory." }
     if ($entry.FullName.EndsWith('/')) {
       New-Item -ItemType Directory -Force -Path $destination | Out-Null
       continue
     }
     if ($entry.Length -gt 100MB) { throw "File archive entry exceeds the supported size limit." }
     New-Item -ItemType Directory -Force -Path (Split-Path -Parent $destination) | Out-Null
     [IO.Compression.ZipFileExtensions]::ExtractToFile($entry, $destination, $false)
     $filesInArchive++
   }
   if ($manifest -and $filesInArchive -ne $manifest.fileCount) { throw "File count in archive does not match the manifest." }
 } catch {
   if ($stagePath -and (Test-Path -LiteralPath $stagePath)) { Remove-Item -LiteralPath $stagePath -Recurse -Force }
   throw
 } finally {
   $archive.Dispose()
 }
}

$restoreProcess = New-Object System.Diagnostics.Process
$restoreProcess.StartInfo.FileName = $mysqlPath
$restoreProcess.StartInfo.Arguments = "--default-character-set=utf8mb4 --host=$HostName --port=$Port --user=$UserName $Database"
$restoreProcess.StartInfo.UseShellExecute = $false
$restoreProcess.StartInfo.RedirectStandardInput = $true
if (-not $restoreProcess.Start()) {
  if ($stagePath -and (Test-Path -LiteralPath $stagePath)) { Remove-Item -LiteralPath $stagePath -Recurse -Force }
 throw "Could not start mysql restore process."
}
$inputStream = [IO.File]::OpenRead($backup)
try {
 $inputStream.CopyTo($restoreProcess.StandardInput.BaseStream)
} finally {
 $inputStream.Dispose()
 $restoreProcess.StandardInput.Close()
}
$restoreProcess.WaitForExit()
if ($restoreProcess.ExitCode -ne 0) {
 if ($stagePath -and (Test-Path -LiteralPath $stagePath)) { Remove-Item -LiteralPath $stagePath -Recurse -Force }
 throw "mysql restore failed with exit code $($restoreProcess.ExitCode)"
}
$restoreProcess.Dispose()

if ($restoreFileStorage) {
 $previousPath = $null
 if (Test-Path -LiteralPath $targetPath) {
   $previousPath = "$targetPath.pre-restore-$(Get-Date -Format 'yyyyMMdd-HHmmss')"
   Move-Item -LiteralPath $targetPath -Destination $previousPath
 }
 try {
   Move-Item -LiteralPath $stagePath -Destination $targetPath
   $stagePath = $null
 } catch {
   if ($previousPath -and (Test-Path -LiteralPath $previousPath) -and -not (Test-Path -LiteralPath $targetPath)) {
     Move-Item -LiteralPath $previousPath -Destination $targetPath
   }
   throw "Database restore completed, but file storage replacement failed. Previous files were preserved; inspect staged files at $stagePath."
 }
 if ($previousPath) { Write-Output "Previous file storage preserved at: $previousPath" }
}

$elapsed = (Get-Date) - $started
Write-Output ("Restore completed in {0:N1} seconds" -f $elapsed.TotalSeconds)
Write-Output "Verify health, migration status, and application smoke tests before restoring traffic."
if ($stagePath -and (Test-Path -LiteralPath $stagePath)) { Remove-Item -LiteralPath $stagePath -Recurse -Force }
