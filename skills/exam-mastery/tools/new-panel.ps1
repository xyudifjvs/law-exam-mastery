<#
new-panel.ps1: the Windows version of new-panel.sh. Installs the live mastery side panel for ONE
course by copying templates\side-panel into <MasteryFolder>\.claude\skills\<Command>-tracker and
filling in the blanks. Claude Code loads a plugin from a project's .claude\skills folder only in
sessions opened in that folder, and only after the student accepts "trust this folder" once.

  -MasteryFolder  the course's Mastery folder (it must already hold tracker.json)
  -Course         the course name shown on the panel, e.g. "Con Law"
  -Command        the slash command that reopens the panel, e.g. conlaw  ->  /conlaw
  -FolderText     the panel opens on its own when the session's folder path contains this,
                  e.g. "/Con Law" (write it with forward slashes; the panel converts Windows paths)

Run it with:
  powershell -ExecutionPolicy Bypass -File new-panel.ps1 -MasteryFolder "C:\Users\me\Law\Con Law\Mastery" -Course "Con Law" -Command conlaw -FolderText "/Con Law"
#>
param(
  [Parameter(Mandatory = $true)][string]$MasteryFolder,
  [Parameter(Mandatory = $true)][string]$Course,
  [Parameter(Mandatory = $true)][string]$Command,
  [Parameter(Mandatory = $true)][string]$FolderText
)
$ErrorActionPreference = 'Stop'

$dir = (Resolve-Path -LiteralPath $MasteryFolder).Path.TrimEnd('\', '/')
if ($dir -match "['`"]") { throw 'The folder path contains a quote mark; rename the folder first.' }
$tracker = Join-Path $dir 'tracker.json'
if (-not (Test-Path -LiteralPath $tracker)) { throw "No tracker.json in $dir yet: write it first." }

# The values land inside quoted strings in .tsx and .json files: swap quote marks for curly ones,
# and use forward slashes in paths.
$course = $Course.Replace("'", [string][char]0x2019).Replace('"', [string][char]0x201D)
$match = $FolderText.Replace('\', '/').Replace("'", [string][char]0x2019)
$plugin = (($Command.ToLower() -replace '[^a-z0-9]+', '-').Trim('-')) + '-tracker'
$trackerPath = $tracker.Replace('\', '/')

$src = Join-Path $PSScriptRoot '..\templates\side-panel'
$skills = Join-Path $dir '.claude\skills'
$out = Join-Path $skills $plugin
if (Test-Path -LiteralPath $out) { throw "Refusing: $out already exists." }
New-Item -ItemType Directory -Force -Path $skills | Out-Null
Copy-Item -LiteralPath $src -Destination $out -Recurse

$utf8NoBom = New-Object System.Text.UTF8Encoding $false
foreach ($rel in @('.claude-plugin\plugin.json', 'hooks\register.tsx', 'types\index.d.ts')) {
  $file = Join-Path $out $rel
  $text = [System.IO.File]::ReadAllText($file, $utf8NoBom)
  $text = $text.Replace('__PLUGIN__', $plugin).Replace('__COURSE__', $course).Replace('__COMMAND__', $Command)
  $text = $text.Replace('__CWD_MATCH__', $match).Replace('__TRACKER_PATH__', $trackerPath)
  [System.IO.File]::WriteAllText($file, $text, $utf8NoBom)
}

$left = Get-ChildItem -LiteralPath $out -Recurse -File | Select-String -Pattern '__[A-Z_]+__'
if ($left) { $left | ForEach-Object { Write-Host $_ }; throw 'Unfilled blanks above.' }
Write-Host "panel installed: $out"
Write-Host "command: /$Command   (opens on its own in sessions whose folder contains `"$match`")"
