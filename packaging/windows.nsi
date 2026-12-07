Unicode true
!include "MUI2.nsh"
!include "x64.nsh"

!ifndef PRODUCT_NAME
  !define PRODUCT_NAME "Suno Local"
!endif
!ifndef UNINSTALL_ID
  !define UNINSTALL_ID "SunoLocal"
!endif

Name "${PRODUCT_NAME}"
OutFile "${OUTPUT}"
!ifdef SUNO_WINDOWS_RELEASE
  InstallDir "$LOCALAPPDATA\Programs\Tongxuedashu\Suno Local"
  VIProductVersion "${VERSION}.0"
  VIAddVersionKey "ProductName" "Suno Local"
  VIAddVersionKey "FileDescription" "Suno Local Setup"
  VIAddVersionKey "ProductVersion" "${VERSION}"
  VIAddVersionKey "FileVersion" "${VERSION}"
  VIAddVersionKey "LegalCopyright" "Copyright (c) 2026 the13thhuhuzu"
!else
  InstallDir "$LOCALAPPDATA\Programs\${PRODUCT_NAME}"
!endif
RequestExecutionLevel user
SetCompressor /SOLID lzma
ShowInstDetails show
ShowUninstDetails show

!define MUI_ABORTWARNING
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
!insertmacro MUI_LANGUAGE "English"

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_OK|MB_ICONSTOP "This package requires 64-bit Windows 11."
    Abort
  ${EndIf}
FunctionEnd

!ifdef SUNO_WINDOWS_RELEASE
Function .onVerifyInstDir
  IfFileExists "$INSTDIR\chrome-link\manifest.json" 0 +2
    Abort
FunctionEnd
!endif


Section "${PRODUCT_NAME}"
  SetShellVarContext current
  SetOutPath "$INSTDIR"
!ifdef NATIVE_WINDOWS_BUILD
  File /r "${PAYLOAD}\*"
!else
  File /r "${PAYLOAD}/*"
!endif
  WriteUninstaller "$INSTDIR\Uninstall.exe"
!ifdef SUNO_WINDOWS_RELEASE
  CreateShortcut "$SMPROGRAMS\Suno Local.lnk" "$INSTDIR\Suno Local.exe"
!else
  CreateDirectory "$SMPROGRAMS\${PRODUCT_NAME}"
  CreateShortcut "$SMPROGRAMS\${PRODUCT_NAME}\Suno Local.lnk" "$INSTDIR\Suno Local.exe"
  CreateShortcut "$SMPROGRAMS\${PRODUCT_NAME}\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
!endif
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "DisplayName" "${PRODUCT_NAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "NoModify" 1
  WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}" "NoRepair" 1
SectionEnd

Section "Uninstall"
  SetShellVarContext current
!ifdef SUNO_WINDOWS_RELEASE
  Delete "$SMPROGRAMS\Suno Local.lnk"
!else
  Delete "$SMPROGRAMS\${PRODUCT_NAME}\Suno Local.lnk"
  Delete "$SMPROGRAMS\${PRODUCT_NAME}\Uninstall.lnk"
  RMDir "$SMPROGRAMS\${PRODUCT_NAME}"
!endif
  Delete /REBOOTOK "$INSTDIR\bin\node.exe"
  Delete /REBOOTOK "$INSTDIR\bin\ffmpeg.exe"
  Delete /REBOOTOK "$INSTDIR\bin\ffprobe.exe"
  RMDir /REBOOTOK "$INSTDIR\bin"
  Delete "$INSTDIR\chrome-link\manifest.json"
  Delete "$INSTDIR\chrome-link\background.js"
  Delete "$INSTDIR\chrome-link\connect.html"
  Delete "$INSTDIR\chrome-link\connect.mjs"
  Delete "$INSTDIR\chrome-link\page-request.mjs"
  RMDir "$INSTDIR\chrome-link"
  Delete "$INSTDIR\Third-Party\Node-LICENSE.txt"
  Delete "$INSTDIR\Third-Party\FFmpeg-LICENSE.txt"
  Delete "$INSTDIR\Third-Party\FFmpeg-build.txt"
  Delete "$INSTDIR\Third-Party\LAME-LICENSE.txt"
  Delete "$INSTDIR\Third-Party\Zig-LICENSE.txt"
  Delete "$INSTDIR\Third-Party\MinGW-COPYING.txt"

  Delete "$INSTDIR\Third-Party\Sources.txt"
  RMDir "$INSTDIR\Third-Party"
  Delete "$INSTDIR\app.mjs"
  Delete "$INSTDIR\audio.mjs"
  Delete "$INSTDIR\suno.mjs"
  Delete "$INSTDIR\browser-link.mjs"
  Delete "$INSTDIR\index.html"
  Delete "$INSTDIR\ui.js"
  Delete "$INSTDIR\README.md"
  Delete "$INSTDIR\README.zh-CN.md"
  Delete "$INSTDIR\LICENSE"
  Delete /REBOOTOK "$INSTDIR\Suno Local.exe"
  Delete /REBOOTOK "$INSTDIR\Uninstall.exe"
  RMDir /REBOOTOK "$INSTDIR"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\${UNINSTALL_ID}"
SectionEnd
