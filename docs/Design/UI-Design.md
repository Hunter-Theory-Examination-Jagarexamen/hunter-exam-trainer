# UI Navigation Flow

```mermaid
flowchart TD

    A[Login]

    A --> B[Home]

    B --> C[Quiz: choose mode]

    C --> D[Practice by Subject]
    C --> F[Random Practice]
    C --> W[Weak Questions]
    B --> E[Mock Exam]

    D --> G[Question Screen]
    E --> G
    F --> G
    W --> G

    G --> H[Results]

    H --> I[Statistics]

    D --> P[Feedback Form]
    F --> P
    W --> P
    H --> P
    B --> P

    A --> J[Admin]

    J --> K[Manage Questions]

    J --> L[Manage Users]

    J --> M[View Statistics]

    J --> N[Users list: administrators and participants]

    N --> Q["One user: details, role and login help; for participants also results and deletion"]

    J --> O[Review Feedback]

    O --> K

```