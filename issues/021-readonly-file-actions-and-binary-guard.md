## Parent PRD

`prd/chat-landmarks-v2.md`

## What to build

The read-only per-file actions that make a diff useful without ever mutating anything, plus the
binary/oversized guard that keeps the view clean.

- **Open full diff ↗** — opens VS Code's native side-by-side diff editor for the file. Because the real file
  has usually drifted, this materializes the turn's `before` and `after` as **read-only virtual documents**
  via a `TextDocumentContentProvider` on a custom scheme, then invokes `vscode.diff`.
- **Open current file** — plain navigation to the live file on disk.
- **Copy** — copy the file's unified diff, or its resulting (`after`) content, to the clipboard.
- **No write actions** — explicitly no accept / reject / apply / revert anywhere; the companion stays a
  read-only lens and does not shadow Copilot's own controls.
- **Binary / oversized guard** — binary files (e.g. images) and oversized/minified files are detected and
  shown as a badge with **"diff not shown"** instead of dumping content; this is the boundary for both
  inline rendering and the actions above.

Introduces the diff virtual-document provider and the per-file action commands (glue), plus binary/oversized
detection in the adapter/diff builder. See PRD → Implementation Decisions (Modules: Diff virtual-document
provider; Interaction contracts: per-file actions) and Privacy/safety contract.

## Acceptance criteria

- [ ] Each file offers "open full diff ↗" that opens VS Code's native diff editor showing the turn's before vs after as read-only documents (works even after the real file changed).
- [ ] Each file offers "open current file" that navigates to the live file.
- [ ] Each file offers "copy" for its diff and/or its `after` content.
- [ ] No accept/reject/apply/revert affordance exists anywhere in the code-changes UI.
- [ ] Binary and oversized files render a badge with "diff not shown" and expose no inline diff dump.
- [ ] Binary/oversized detection is covered by a unit test on the adapter/diff builder.
- [ ] All existing tests remain green.

## Blocked by

- Blocked by `issues/016-v2-code-changes-walking-skeleton.md`

## User stories addressed

- User story 102
- User story 103
- User story 104
- User story 105
- User story 106
- User story 107
