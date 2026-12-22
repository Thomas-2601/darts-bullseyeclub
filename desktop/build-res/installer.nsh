!macro customInstall
  MessageBox MB_YESNO|MB_ICONQUESTION "Soll das BullseyeClub-Zertifikat auf diesem PC als vertrauenswürdig eingetragen werden?$\r$\n$\r$\nDann gilt die Signatur des Programms hier als gültig und Windows warnt nicht mehr vor einem unbekannten Herausgeber. Windows fragt dazu noch einmal nach. Es betrifft nur dein Benutzerkonto." /SD IDNO IDNO bcSkip
    InitPluginsDir
    File /oname=$PLUGINSDIR\BullseyeClub.cer "${BUILD_RESOURCES_DIR}\BullseyeClub.cer"
    nsExec::ExecToLog 'certutil -user -addstore TrustedPublisher "$PLUGINSDIR\BullseyeClub.cer"'
    nsExec::ExecToLog 'certutil -user -addstore Root "$PLUGINSDIR\BullseyeClub.cer"'
  bcSkip:
!macroend
