# Vérifie que tout écran (.page + <h1>) possède <app-aide-bouton> — voir
# CLAUDE.md, section "Aide contextuelle par écran". Lit le JSON du hook
# PostToolUse (Write|Edit) sur stdin, ne fait rien si le fichier concerné
# n'est pas un *.component.html sous src/app.

$ErrorActionPreference = 'SilentlyContinue'

$json = [Console]::In.ReadToEnd() | ConvertFrom-Json
$file = $json.tool_input.file_path
if (-not $file) { $file = $json.tool_response.filePath }
if (-not $file) { exit 0 }

$isScreenFile = ($file -like '*src\app*.component.html') -or ($file -like '*src/app*.component.html')
if (-not $isScreenFile) { exit 0 }

if (-not (Test-Path -LiteralPath $file)) { exit 0 }

$content = Get-Content -LiteralPath $file -Raw
$looksLikeScreen = ($content -match 'class="page"') -and ($content -match '<h1')
$hasAideBouton = $content -match 'app-aide-bouton'

if ($looksLikeScreen -and -not $hasAideBouton) {
  $reason = "Ecran sans bouton d'aide (<app-aide-bouton>) dans $file -- convention obligatoire pour tout ecran .page/<h1> (voir CLAUDE.md, section Aide contextuelle par ecran). Ajoute-le (titre + paragraphes traduits via les cles i18n AIDE_LISTE/AIDE_FORM/AIDE) avant de considerer la tache terminee."
  $output = @{
    decision      = 'block'
    reason        = $reason
    systemMessage = "Aide manquante : $file"
  } | ConvertTo-Json -Compress
  Write-Output $output
}

exit 0
