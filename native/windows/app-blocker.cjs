const { spawn, execFile } = require('node:child_process')

// Never offered and never blocked: CozyQuest itself and parts of Windows.
const NEVER = ['cozyquest', 'explorer', 'applicationframehost', 'textinputhost', 'systemsettings', 'shellexperiencehost', 'searchhost', 'startmenuexperiencehost', 'lockapp']
const POWERSHELL = ['-NoProfile', '-NonInteractive', '-Command']

const LIST = `[Console]::OutputEncoding=[Text.Encoding]::UTF8
ConvertTo-Json -Compress @(Get-Process | Where-Object { $_.MainWindowHandle -ne 0 } | ForEach-Object { @{ name=$_.ProcessName; label=[string]$_.Description } })`

// Minimizes a chosen app when it comes to the front, and ends together with CozyQuest.
const WATCH = `[Console]::OutputEncoding=[Text.Encoding]::UTF8
Add-Type -Namespace Cozy -Name Win -MemberDefinition @'
[DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
[DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr window, out uint process);
[DllImport("user32.dll")] public static extern bool ShowWindowAsync(IntPtr window, int command);
'@
$names = $env:COZY_BLOCKED -split '\\|'
while (Get-Process -Id $env:COZY_PID -ErrorAction SilentlyContinue) {
  $window = [Cozy.Win]::GetForegroundWindow()
  $id = [uint32]0
  [void][Cozy.Win]::GetWindowThreadProcessId($window, [ref]$id)
  $name = (Get-Process -Id $id -ErrorAction SilentlyContinue).ProcessName
  if ($name -and $names -contains $name) {
    [void][Cozy.Win]::ShowWindowAsync($window, 6)
    [Console]::Out.WriteLine($name)
  }
  Start-Sleep -Milliseconds 700
}`

const allowed = (name) => typeof name === 'string' && name.length > 0 && name.length <= 100 && !/[|\r\n\0]/.test(name) && !NEVER.includes(name.toLowerCase())

/** The apps that have a window open, by name. Window titles are not read. */
function listApps() {
  return new Promise((resolve, reject) => {
    execFile('powershell.exe', [...POWERSHELL, LIST], { windowsHide: true, timeout: 15_000 }, (error, output) => {
      if (error) return reject(Error('Could not list the open apps'))
      const apps = new Map()
      for (const { name, label } of [JSON.parse(output || '[]')].flat()) if (allowed(name)) apps.set(name.toLowerCase(), { name, label: label.trim() || name })
      resolve([...apps.values()].sort((a, b) => a.label.localeCompare(b.label)))
    })
  })
}

function createBlocker(onBlocked) {
  let watcher
  const stop = () => {
    watcher?.kill()
    watcher = undefined
  }
  return {
    start(names) {
      stop()
      const chosen = Array.isArray(names) ? names.filter(allowed).slice(0, 50) : []
      if (!chosen.length) return
      watcher = spawn('powershell.exe', [...POWERSHELL, WATCH], {
        windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'],
        env: { ...process.env, COZY_BLOCKED: chosen.join('|'), COZY_PID: String(process.pid) },
      })
      watcher.on('error', (error) => console.error('Could not block apps', error))
      watcher.stdout.setEncoding('utf8').on('data', (text) => {
        for (const name of text.split(/\r?\n/)) if (name) onBlocked(name)
      })
    },
    stop,
  }
}

module.exports = { listApps, createBlocker }
