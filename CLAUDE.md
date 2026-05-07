# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run setup          # First-time setup: install deps, generate Prisma client, run migrations
npm run dev            # Start dev server with Turbopack at http://localhost:3000
npm run dev:daemon     # Start dev server in background, logs to logs.txt
npm run build          # Production build
npm run test           # Run all tests (vitest)
npm run lint           # Run ESLint
npm run db:reset       # Drop and re-migrate the database (destructive)
npx prisma migrate dev # Create and apply a new migration after schema changes
npx prisma generate    # Regenerate Prisma client after schema changes (outputs to src/generated/prisma)
```

Run a single test file:
```bash
npx vitest run src/components/chat/__tests__/ChatInterface.test.tsx
```

## Environment

Copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without a key, the app runs with a `MockLanguageModel` that returns static demo components — useful for UI work but does not call Claude.

## Architecture

### Request Flow

1. User sends a message in `ChatInterface` → `ChatProvider` (in `src/lib/contexts/chat-context.tsx`) calls `POST /api/chat` via the Vercel AI SDK `useChat` hook.
2. The API route (`src/app/api/chat/route.ts`) reconstructs a `VirtualFileSystem` from the serialized file state sent in the request body, then calls `streamText` with two tools exposed to the model.
3. The model emits tool calls (`str_replace_editor`, `file_manager`) that mutate the `VirtualFileSystem` in-process. The final file state is persisted to the `Project.data` column (JSON string) on stream finish — only for authenticated users with a `projectId`.
4. Tool call results stream back to the client via `onToolCall`, which calls `handleToolCall` in `FileSystemContext`, updating client-side virtual FS state.
5. `PreviewFrame` watches for changes via `refreshTrigger` and re-renders the iframe by transforming all virtual FS files with Babel standalone, building an ES module import map, and setting `iframe.srcdoc`.

### Virtual File System

`VirtualFileSystem` (`src/lib/file-system.ts`) is an in-memory tree of `FileNode` objects. It is never written to disk. State lives in:
- **Client**: `FileSystemContext` (`src/lib/contexts/file-system-context.tsx`) — React context holding the live `VirtualFileSystem` instance.
- **Server**: Serialized as JSON in `Project.data` in SQLite via Prisma, and round-tripped through the request body on every chat call.

### Preview Pipeline

`createImportMap` (`src/lib/transform/jsx-transformer.ts`) transforms every `.jsx/.tsx/.js/.ts` file in the virtual FS using Babel standalone, creates blob URLs for each, and builds a native ES module import map. The `@/` import alias used inside generated components maps to the virtual FS root (`/`). Third-party packages are resolved through `esm.sh`. The resulting HTML is injected into an `<iframe srcdoc>` using `sandbox="allow-scripts allow-same-origin allow-forms"`.

### AI Tools

Two tools are registered for the model in `src/app/api/chat/route.ts`:
- `str_replace_editor` — view, create, and string-replace within virtual FS files.
- `file_manager` — rename/delete virtual FS files.

Both are built in `src/lib/tools/` and delegate to `VirtualFileSystem` methods.

The system prompt (`src/lib/prompts/generation.tsx`) instructs the model to always create `/App.jsx` as the entry point and use `@/` for local imports.

### Auth

JWT sessions are stored in an `auth-token` httpOnly cookie, signed with `JWT_SECRET` (defaults to `development-secret-key` if unset). `src/lib/auth.ts` is `server-only`. The middleware (`src/middleware.ts`) protects `/api/projects` and `/api/filesystem` routes. Anonymous users can use the app without signing in; their work is tracked in `localStorage` via `src/lib/anon-work-tracker.ts` and can be saved on sign-up.

### Data Model

The schema is defined in `prisma/schema.prisma` — reference it for the authoritative table/column definitions.

`Project.messages` stores the full Vercel AI SDK message array. `Project.data` stores the serialized `VirtualFileSystem`. Both are stored as JSON strings in SQLite (Prisma limitation with SQLite + JSON).

Prisma client is generated to `src/generated/prisma/` (not the default location). Always import from `@/generated/prisma` or use the singleton in `src/lib/prisma.ts`.

### Provider Selection

`getLanguageModel()` in `src/lib/provider.ts` returns a real `anthropic("claude-haiku-4-5")` instance when `ANTHROPIC_API_KEY` is set, or a `MockLanguageModel` otherwise. The mock produces deterministic counter/form/card components and is limited to 4 steps to prevent repetition.
