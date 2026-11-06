- exported as .md from google docx renders wrongly formula "$conversations\_1={\sigma }_{id\ %\ 2\ =\ 0}(conversations)$". check the "Distributed DBs Lab3" note.
- zoom (ctrl + +) that won't change the zoom of another tab with same webapp.
- bug (or it'll be like this forever): my `___ agy claude feature roadmap: VoIP Feature Analysis & Implementation Plan` note sync in split view dies after `#### 1.4.3 How to Wire Noise Suppressors into LiveKit`
- feat: add option to enable versioning of a note (like in google docs)
- bug: when closed, then opened, it opens some random note with wrong content: here I have toprompt text in roadmap note
- we need a strip like vscode minimap that allows us to see how the entire long file looks like. because without it it's hard to orient in long notes. also, ctrl+f on page doesn't show default yellow marks on slider like it does on average pages. current slider looks great, but that's an L. Or if vscode minimap is too good we should just show different headings
- [x] TOTAL FAILURE CVE 10.0: note "LiveKit cheatsheet 06-recipes" doesn't have `Recipe 7` in rendered view (fixed: math regex was swallowing code blocks with template literals)
- search: I want to search "cheatsheet device selection" and I want it to search everything at once: title, description, content. in this example "cheatsheet" is in the title, and "device selection" is in content. currently it doesn't show me the note I need. For some reason it shows me note with only "device selection" in description and content. and that's the only note it finds, if i remove "cheatsheet" from query it will find much more notes with "device selection", including my cheatsheet note.
- [x] it fails to render numbered lists occasionally (fixed: migrated from Showdown to Marked)
- show when what I have is in LocalStorage. we'll have to poll the localStorage for that cause how we can know that other tab has opened. NO! no polling, we just check it when tab gets focused (user comes back and that's when it changes)
- make every keybind use Alt, never Ctrl. Ctrl is confusing in browser, I misclick Ctrl+N every time instead of Alt+N
- I can rename only in notes modal, what if I could open rename modal just by pressing F2 anytime
- I need to separate my prompts from answers. currently i do 3 --- but it would be better if we would create some sort of ui thing that would render as message box so that it's clear me. I'd like to add it in current cursor position on a bind. MD allows us to paste html directly, i guess that's how it can be done.
- add Export current note to md file. Maybe that should be part of "open .md files from disk"
- hyprland and my mouse. SOMETIMES it highlights whatever invisible cursor is on. I can't reproduce it consistently.
- UI consistency: 
  - image Click-to-Zoom has "Diagram View" label. we shouldn't make that conditional, we should just make it generic or remove completely.
  - in Pewview it says "Paste text from your agent on the left..." but we have somethin on the left only in Split view. again, just make it generic.

- spec? tests? or just give agents way to compare with original
- rewrite in vite+ts
- [x] swap showdown for marked (v18.1.3 - CommonMark & GFM compliant)
  opencode -s ses_e8549fffbffe5Mm7QBVyarIXO1


# old stuff

- split view sync scrolls well, but sometimes can't reach to the bottom
- make readme say it's on `https://matredit.github.io/markdown-viewer/`
- I want to write my changes and not be afraid they'll be gone if power goes out or PC crashes. Is it done already? or do I have to rely on google drive? or browser only is fine here as well? remember, even in perfect world we'll cache all our .md files in browser, and use gdrive only to sync


- add ability to save files fast in the cloud. I was going to host it on github pages, so maybe we need to use google drive for that.
  We should be able to save indivitual markdown files and list and search them nicely by name, timestamp, contents.
  And save AI conversation mode to append message after message with clear separator and also save them.

- open .md files from disk like normal app. i hope we don't need tauri or electron here. how could it be done? can we use .desktop file and open with webapp?
