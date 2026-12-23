# Wall-art editor

Save a design JSON before replacing a design. Choose a starter or apply a preset in the settings drawer. Use Undo to restore the previous design. For an older file, keep the original until you have checked the upgrade preview.

In Colours, choose one to eight bands. Edit a band or choose a palette. Save JSON to retain these settings. Export 3MF for material assignments. For STL, download the colour groups before releasing the downloaded file. Check the assignments in your slicer.

Use Room view to check scale. Exit, Escape or browser Back returns to the editor. Camera and light settings affect the preview. Weight uses the accepted geometry and selected density; it does not predict slicer infill or supports.

## Local Windows checks

1. Run `node scripts/check-wall-art-catalogue.mjs` for native checks. Append one recipe ID to isolate a failure.
2. Run `npm.cmd run build`, then `npm.cmd run preview -- --host 127.0.0.1 --port 4173 --strictPort`.
3. In another terminal run `node scripts/check-editor-browser.mjs`, then `node scripts/check-editor-browser.mjs --exports`. Keep the headed browser available. Inspect `artifacts/editor/` and compare with [qualification evidence](../qa/wall-art-editor.md).
4. Run `node scripts/check-editor-browser.mjs --inspection` to compare exports before and after preview changes.
5. At browser zoom 200%, use the keyboard to open settings and Colours. Select eight bands with End. Check focus, page width and error recovery.
