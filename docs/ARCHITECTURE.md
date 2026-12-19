# Architecture

## Request and data flow

```mermaid
flowchart LR
  User[Signed-in DevOps user] --> UI[React form or page]
  UI -->|Axios /api| API[Express routes]
  API --> Auth[HTTP-only session cookie]
  Auth --> UserStore[(User collection)]
  API --> Validate[Joi validation middleware]
  Validate --> Controller[Incident or stats controller]
  Controller --> Model[Mongoose Incident model]
  Model --> DB[(MongoDB)]
  DB -->|aggregation results| Stats[Stats response]
  Stats --> Charts[Recharts dashboard]
  Controller -->|JSON response| UI
```

1. A user creates, edits, filters, or changes the status of an incident in the React client.
2. Axios sends the request to the Express API. The Vite development server uses the configured API URL; Docker's Nginx forwards `/api` requests to the server container.
3. Route middleware validates request bodies and query parameters with Joi. Invalid requests return a list of field-level errors.
4. Controllers implement incident operations and status-transition rules; Mongoose validates and persists incident documents and timeline entries.
5. The stats controller groups incident documents in MongoDB, derives daily counts and MTTR, and returns JSON for the dashboard's charts and stat cards.

The backend is organized into routes, controllers, validators, middleware, models, configuration, and small utilities. The frontend separates API calls, reusable components, pages, and formatting/status helpers.
