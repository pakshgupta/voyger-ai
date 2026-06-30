## Database Schema

```mermaid
erDiagram

USER ||--|| TRAVEL_PREFERENCE : has
USER ||--|| TRAVEL_DNA : owns
USER ||--o{ SESSION : creates
USER ||--o{ NOTIFICATION : receives
USER ||--o{ RECOMMENDATION : receives
USER ||--o{ TRIP : owns

TRIP ||--o{ TRIP_DAY : contains
TRIP ||--o{ MEMORY : generates
TRIP ||--o{ BOOKING : includes
TRIP ||--|| AI_REFLECTION : produces

TRIP_DAY ||--o{ ACTIVITY : contains

ACTIVITY }o--|| PLACE : occurs_at
ACTIVITY ||--o| BOOKING : books

MEMORY ||--o{ MEDIA : contains
MEMORY }o--|| PLACE : captured_at
MEMORY }o--|| MEMORY_BOOK : belongs_to

MEDIA ||--|| VISION_METADATA : analyzed_by

AI_REFLECTION ||--o{ TRAVEL_INSIGHT : generates

TRAVEL_INSIGHT }o--|| TRAVEL_DNA : updates

TRAVEL_DNA ||--o{ RECOMMENDATION : powers
```
