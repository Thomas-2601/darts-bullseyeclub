; Eigene Installer-Schritte für BullseyeClub
; 1) Beim Start von Hand: ist schon eine Version installiert, wird vorher nachgefragt, ob aktualisiert werden soll.
;    Läuft der Installer still (Update aus dem Programm, /S) oder mit --updated, entfällt jede Frage.
; 2) Die Zertifikatsfrage kommt nur einmal und nie bei Updates.
!macro customInit
  ${ifNot} ${Silent}
  ${andIfNot} ${isUpdated}
    ReadRegStr $0 SHELL_CONTEXT "${UNINSTALL_REGISTRY_KEY}" "DisplayVersion"
    ${if} $0 != ""
      ${if} $0 == "${VERSION}"
        MessageBox MB_YESNO|MB_ICONQUESTION "BullseyeClub ${VERSION} ist bereits installiert.$\r$\n$\r$\nTrotzdem neu installieren?" IDYES bcGo
      ${else}
        MessageBox MB_YESNO|MB_ICONQUESTION "BullseyeClub $0 ist installiert.$\r$\n$\r$\nJetzt auf Version ${VERSION} aktualisieren? Deine Daten bleiben erhalten." IDYES bcGo
      ${endif}
      Quit
      bcGo:
    ${endif}
  ${endif}
!macroend

!macro customInstall
  ${ifNot} ${Silent}
  ${andIfNot} ${isUpdated}
    ReadRegStr $1 HKCU "Software\BullseyeClub" "CertAsked"
    ${if} $1 == ""
      WriteRegStr HKCU "Software\BullseyeClub" "CertAsked" "1"
      MessageBox MB_YESNO|MB_ICONQUESTION "Soll das BullseyeClub-Zertifikat auf diesem PC als vertrauenswürdig eingetragen werden?$\r$\n$\r$\nDann gilt die Signatur des Programms hier als gültig und Windows warnt nicht mehr vor einem unbekannten Herausgeber. Windows fragt dazu noch einmal nach. Es betrifft nur dein Benutzerkonto." /SD IDNO IDNO bcSkip
        InitPluginsDir
        File /oname=$PLUGINSDIR\BullseyeClub.cer "${BUILD_RESOURCES_DIR}\BullseyeClub.cer"
        nsExec::ExecToLog 'certutil -user -addstore TrustedPublisher "$PLUGINSDIR\BullseyeClub.cer"'
        nsExec::ExecToLog 'certutil -user -addstore Root "$PLUGINSDIR\BullseyeClub.cer"'
      bcSkip:
    ${endif}
  ${endif}
!macroend
