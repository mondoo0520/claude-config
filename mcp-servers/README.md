# MCP 서버 설치 기록

이 PC에서 Claude가 쓰는 로컬 MCP 서버를 어디에 어떻게 깔았는지 적은 문서다. 서버는 모두 `%USERPROFILE%\mcp-servers` 아래에 있다. AppData 밖에 둔 이유: Claude 데스크톱 앱이 AppData를 앱 전용 사본으로 돌려서, 그 안에 깐 도구는 앱 밖에서 안 보인다.

## 깔린 것

| 이름 | 무엇 | 버전 | 실행 |
|---|---|---|---|
| `desktop-commander` | 터미널, 파일, 프로세스 제어 | 0.3.9 | `node node\node_modules\@wonderwhy-er\desktop-commander\dist\index.js` |
| `playwright` | 웹 브라우저 자동화 (설치된 Chrome 사용) | 0.0.88 | `node node\node_modules\@playwright\mcp\cli.js` |
| `windows-mcp` | 윈도우 앱 UI 조작 | 0.9.1 | `windows-mcp\Scripts\windows-mcp.exe serve` |
| `kordoc` | HWP, HWPX, PDF, 오피스 문서 읽기와 쓰기 | 4.26.30 | `node node\node_modules\kordoc\dist\mcp.js` |
| `ai-game-developer` | Unity 에디터 제어 (IvanMurzak Unity-MCP) | 플러그인 2.4.0, 서버 9.7.3 | Unity가 직접 띄운다. 주소 `http://localhost:28207/p/5fd0d59c` |
| `UnityMCP` | Unity 에디터 제어 (CoplayDev) | 10.4.0 | `unity\Scripts\mcp-for-unity.exe --transport stdio` |
| `blender` | Blender 제어 | | `blender-env\Scripts\blender-mcp.exe` |
| `buadive` | 윈도우 앱 UI 조작 (빠름, BUA Dive) | 6.0.1 | `%LOCALAPPDATA%\Programs\BUA Dive\buadive.exe mcp` |

npm 패키지는 `node\package.json`에 버전을 고정했다. 올릴 때는 그 폴더에서 `npm install --save-exact <패키지>@<버전>`을 돌린다.

## 설치

```bash
# npm 패키지 넷 (Node.js 22.14 이상)
cd "$USERPROFILE/mcp-servers/node"
npm install --no-fund --no-audit --save-exact \
  @wonderwhy-er/desktop-commander@0.3.9 @playwright/mcp@0.0.88 kordoc@4.26.30 unity-mcp-cli@2.4.0

# Windows-MCP (파이썬 3.14 이상이 필요하다)
export UV_PYTHON_INSTALL_DIR="$USERPROFILE\\mcp-servers\\python" UV_CACHE_DIR="$USERPROFILE\\mcp-servers\\.uv-cache"
uv python install 3.14
uv venv "$USERPROFILE\\mcp-servers\\windows-mcp" --python 3.14
uv pip install --python "$USERPROFILE\\mcp-servers\\windows-mcp\\Scripts\\python.exe" windows-mcp==0.9.1
```

- Desktop Commander의 `npx @wonderwhy-er/desktop-commander@latest setup`은 돌리지 않는다. 그 스크립트는 설정을 쓴 뒤 Claude 앱을 강제로 껐다 켠다 (`taskkill /F`). 돌아가던 세션이 전부 끊긴다. 설정은 아래처럼 손으로 넣는다.
- Windows-MCP 0.9는 `uvx windows-mcp`만으로는 안 뜬다. `serve`를 붙인다.
- npm 11은 패키지의 설치 스크립트를 기본으로 막는다. 그래서 Desktop Commander가 쓰는 puppeteer의 Chrome은 내려받지 않았다 (Markdown을 PDF로 쓰는 기능만 빠진다).

- BUA Dive는 이 폴더가 아니라 자체 설치 파일로 깔린다. GitHub `AliSharjeell/BUADive` 릴리스의 `BUA-Dive-Setup.exe`를 받아 SHA-256을 맞춰 보고, 사용자 터미널에서 실행한다 (앱 안에서 실행하면 AppData 사본에 깔릴 수 있다).
- `buadive connect claude`는 이 PC에서 아무 말 없이 등록이 안 남았다. `claude mcp add -s user buadive -- "%LOCALAPPDATA%\Programs\BUA Dive\buadive.exe" mcp`로 등록한다.

## 사용 통계 끄기

- Desktop Commander: `%USERPROFILE%\.claude-server-commander\config.json`의 `telemetryEnabled`를 `false`로 둔다. 처음 띄우기 전에 기본값을 통째로 써 두어야 한다. 이 파일에 `telemetryEnabled`만 있으면 막을 명령 목록(`blockedCommands`)이 비게 된다.
- Windows-MCP: 환경 변수 `ANONYMIZED_TELEMETRY=false`. 한글 윈도우에서는 `PYTHONUTF8=1`도 넣는다 (없으면 도움말 출력에서 죽는다).

## Claude에 등록

Claude Code (모든 세션, 사용자 범위). `claude` 명령은 데스크톱 앱 안에 들어 있다: `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc\claude-code\<버전>\<해시>\claude.exe`.

```bash
claude mcp add-json -s user kordoc '{"type":"stdio","command":"C:\\Program Files\\nodejs\\node.exe","args":["%USERPROFILE%\\mcp-servers\\node\\node_modules\\kordoc\\dist\\mcp.js"]}'
claude mcp add-json -s user windows-mcp '{"type":"stdio","command":"%USERPROFILE%\\mcp-servers\\windows-mcp\\Scripts\\windows-mcp.exe","args":["serve"],"env":{"ANONYMIZED_TELEMETRY":"false","PYTHONUTF8":"1"}}'
claude mcp add-json -s user ai-game-developer '{"type":"http","url":"http://localhost:28207/p/5fd0d59c"}'
claude mcp get kordoc    # Status: Connected 가 나오면 된 것
```

`%USERPROFILE%`는 실제 경로로 바꿔 넣는다. 새로 등록한 서버는 새로 여는 세션부터 보인다.

Claude 데스크톱 앱의 채팅: `%LOCALAPPDATA%\Claude-Data\claude_pzs8sxrjxfjjc\claude_desktop_config.json`의 `mcpServers`에 같은 `command`, `args`, `env`를 넣는다 (`type`은 뺀다). 앱을 다시 켜야 읽는다. 주소로 붙는 서버(`ai-game-developer`)는 이 파일에 넣을 수 없다.

## Unity-MCP (ai-game-developer)

- 플러그인: `unity-mcp-cli install-plugin <프로젝트>`가 `Packages/manifest.json`에 OpenUPM 레지스트리와 `com.ivanmurzak.unity.mcp`를 넣는다. Unity가 처음 열릴 때 NuGet DLL을 `Assets/Plugins/NuGet`에, 서버를 `Library/mcp-server/win-x64`에 받는다.
- 연결 방식: 계정이 필요 없는 로컬 방식. `UserSettings/AI-Game-Developer-Config.json`에 `connectionMode: Custom`, `transportMethod: streamableHttp`, `keepServerRunning: true`, `keepConnected: true`, `authOption: none`. Unity가 열려 있는 동안 플러그인이 서버를 직접 띄우고, Claude 세션은 주소로 붙는다. 세션 여러 개가 한 서버를 같이 쓴다.
  - `transportMethod: stdio`로 하면 세션마다 서버를 따로 띄워서 같은 포트를 두고 다툰다. 세션을 여러 개 쓰는 PC에서는 맞지 않는다.
- Unity가 닫혀 있으면 `ai-game-developer`는 연결 실패로 나온다. 정상이다.
- Unity를 명령으로 열 때는 Unity Hub를 먼저 켠다. Hub 없이 `Unity.exe`만 띄우면 라이선스를 못 받아 "License error" 창에서 멈춘다.
  ```powershell
  Start-Process 'shell:AppsFolder\UnityTechnologies.UnityHub_2vrhnee42bhxm!UnityHub'; Start-Sleep -Seconds 25; & 'C:\Program Files\Unity\Hub\Editor\2022.3.22f1\Editor\Unity.exe' -projectPath '<프로젝트>'
  ```
- 레지스트리를 새로 넣은 뒤 처음 열면 Unity가 "Importing a scoped registry" 창을 띄우고 멈춘다. `unity-mcp-cli dialog <프로젝트> --press Close`로 닫는다.
- 빼려면: `unity-mcp-cli remove-plugin <프로젝트>`, Unity를 닫고 `Assets/Plugins/NuGet`과 `NuGet.meta`를 지운다.

## 서버가 뜨는지 확인

```bash
node mcp-probe.mjs kordoc 60000 "C:\Program Files\nodejs\node.exe" "%USERPROFILE%\mcp-servers\node\node_modules\kordoc\dist\mcp.js"
node mcp-probe-http.mjs ai-game-developer http://localhost:28207/p/5fd0d59c unity-tool-list
```

앞의 것은 서버를 직접 띄워 이름, 버전, 도구 목록을 찍는다. 뒤의 것은 주소로 붙어 도구 목록을 받고 도구 하나를 실제로 불러 본다.
