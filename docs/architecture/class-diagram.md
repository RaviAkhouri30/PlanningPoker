# Class diagram

```mermaid
classDiagram
  class ViewModel~T~ {
    <<abstract>>
    +data Signal~T~
    +init() Observable~void~
    #attachViewHandler() Observable
    #attachCommandHandler() Observable
    #setData(value)
    #updateData(update)
  }
  class BaseComponent~T~ {
    <<abstract>>
    #model IViewModel~T~
    +ngOnInit()
  }
  class IRealtimeStore {
    <<abstract>>
    +watchDocument(path) Observable
    +watchCollection(path, orderBy) Observable
    +commit(writes) Observable~void~
  }
  class IAuthService {
    <<abstract>>
    +user$ Observable
    +signInAsGuest(name) Observable
    +prepare() Observable~void~
  }
  class IClipboardService {
    <<abstract>>
    +copy(text) Observable~void~
  }
  class IPreferenceStore {
    <<abstract>>
    +read(key) string
    +write(key, value) void
  }
  IRealtimeStore <|-- FirebaseRealtimeStore
  IRealtimeStore <|-- FakeRealtimeStore
  IAuthService <|-- FirebaseAuthService
  IAuthService <|-- FakeAuthService
  IClipboardService <|-- BrowserClipboardService
  IClipboardService <|-- FakeClipboardService
  IPreferenceStore <|-- BrowserPreferenceStore
  IPreferenceStore <|-- FakePreferenceStore
  class IFileSaver {
    <<abstract>>
    +save(file) Observable~void~
  }
  IFileSaver <|-- BrowserFileSaver
  IFileSaver <|-- FakeFileSaver
  class IServerClock {
    <<abstract>>
    +offset() Observable~number~
  }
  IServerClock <|-- BrowserServerClock
  IServerClock <|-- FakeServerClock

  ViewModel <|-- LandingViewModel
  ViewModel <|-- JoinViewModel
  ViewModel <|-- RoomViewModel
  RoomViewModel *-- RoomCommands
  RoomViewModel *-- StoryCommands
  RoomViewModel *-- RoomTour
  RoomTour ..> IPreferenceStore : seen once per browser
  RoomViewModel ..> RoomView : builds seats, stats
  RoomViewModel ..> IServerClock : countdown on server time
  RoomCommands ..> ModerationService
  RoomCommands ..> VotesService
  RoomCommands ..> RoomDefaultsService : remembers settings
  RoomCommands ..> RoomBackupService : Download CSV
  StoryCommands ..> ModerationService : start, stop, status, delete
  StoryCommands ..> StoriesService : add, edit
  RoomsService ..> RoomDefaultsService : a new room's settings
  RoomDefaultsService ..> IPreferenceStore
  ViewModel <|-- MyRoomsViewModel
  MyRoomsViewModel ..> RoomBackupService : Back up
  MyRoomsViewModel ..> RoomRemovalService : Forget
  RoomRemovalService ..> RoomsService : delete
  RoomRemovalService ..> ParticipantsService : leave
  RoomBackupService ..> RoomBackupReader : one read per room
  RoomBackupService ..> IFileSaver
  RoomBackupReader ..> IRealtimeStore
  RoomViewModel ..> RoomsService
  RoomViewModel ..> ParticipantsService
  ModerationService ..> IRealtimeStore
  VotesService ..> IRealtimeStore
  StoriesService ..> IRealtimeStore
  RoomsService ..> IRealtimeStore
  ParticipantsService ..> IRealtimeStore
```

- `RoomViewModel` combines the live streams into one `IRoomState`; `RoomView` turns that state into
  seats, players, results and the next story with pure functions.
- `RoomCommands` and `StoryCommands` (the story list and Start / Stop voting) share one `concatMap` queue, so writes keep their order,
  and each re-checks the moderator role when its action runs.
