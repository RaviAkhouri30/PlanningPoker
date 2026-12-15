# 02 · Design — UX polish and terms re-acceptance

## Component tree

New: `terms-update-dialog` (shared, with its own `TermsUpdateViewModel`) on the room page, and the
`appFocusInvalid` directive on the hero, closing-band and join-terms forms. See
[component-tree.md](../../architecture/component-tree.md).

## Class diagram

```mermaid
classDiagram
  class TermsService {
    +accepted: Signal~boolean~
    +outdated: Signal~boolean~
    +accept() void
  }
  class TermsUpdateViewModel {
    +control: FormControl~boolean~
    +open: Signal~boolean~
    +outdated: Signal~boolean~
    +accept() void
    +leave() void
  }
  class TermsUpdateDialogComponent
  class roomMemberGuard
  class FocusInvalidDirective {
    #focusFirstInvalid() void
  }
  TermsUpdateDialogComponent --> TermsUpdateViewModel
  TermsUpdateViewModel --> TermsService
  roomMemberGuard --> TermsService
  roomMemberGuard --> MyRoomsService
```

## Sequence diagram

```mermaid
sequenceDiagram
  actor Alex
  participant Guard as roomMemberGuard
  participant Terms as TermsService
  participant Dialog as TermsUpdateDialog
  Alex->>Guard: open /r/{roomId}
  Guard->>Terms: accepted? outdated?
  alt newcomer: nothing accepted, room not saved here
    Guard-->>Alex: /r/{roomId}/join (terms step first)
  else accepted, outdated, or room saved here
    Guard->>Guard: seat check
    Guard-->>Alex: the room
    Dialog->>Terms: accepted?
    alt not the current version
      Dialog-->>Alex: blocking dialog
      Alex->>Dialog: tick, Accept and continue
      Dialog->>Terms: accept()
    end
  end
```

## Data model and rules

No change. Acceptance stays in the browser (`planning-poker.terms`).

## ADRs raised

- [ADR-0018](../../architecture/adr/0018-terms-reacceptance.md): terms on every new room, and a
  dialog when they change.
