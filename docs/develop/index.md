---
title: Local Development
description: Run the ExcaliDash backend, frontend, and VitePress documentation site locally with Node.js 24, SQLite, ESLint, and Playwright tests.
---

<script setup>
import { setupSlides } from "../.vitepress/theme/screenshot-flows";
</script>

# Local development

Run the backend and frontend dev servers in separate terminals from a local clone.

## Prerequisites

- Node.js `24.22.1+` (`nvm use` picks up `.nvmrc`)
- npm `10`
- Git

## Install dependencies

From the repository root:

```bash
npm run install:all
npm install
```

### Embedded editor version

The frontend pins `@excalidraw/excalidraw` to `0.18.0-17d8904`, the published
`next` build that includes sticky notes. The stable `0.18.1` release does not
include them. Keep the exact version and frontend lockfile together when updating;
prerelease builds can change the embedding API. Where this build differs from the
stable release:

- `onExcalidrawAPI` delivers the editor API, and `setViewport` replaces `scrollToContent`.
- `exportScene` replaces the separate SVG, canvas and blob exports; `frontend/src/utils/excalidrawExport.ts` adapts it.
- The app owns the follow target: `useEditorCollaboration` keeps it and passes it as the `userToFollow` prop.

### Russian

Russian is available as **Русский** in **Settings → Language**, and the same
saved preference selects the editor's built-in `ru-RU` translation. The strings
live in `frontend/src/i18n/locales/ru.ts`. When upstream adds text, the type check
fails until it is translated there.

## Configure environment files

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Update the placeholder paths in `backend/.env`:

```dotenv
DATABASE_URL=file:./dev.db
BACKUP_DIR=./backups
```

## Start the backend

```bash
cd backend
npm run dev
```

## Start the frontend

In a second terminal:

```bash
cd frontend
npm run dev
```

Open `http://localhost:6767` and walk through the first-run setup below.

<ScreenshotCarousel label="First-run setup after starting the local services" :slides="setupSlides" />

## Useful workspace scripts

Run from the repository root:

| Command            | Purpose                                                      |
| ------------------ | ------------------------------------------------------------ |
| `npm run check`    | Run Prettier, ESLint, version parity, and env boundary check |
| `npm run build`    | Build both backend and frontend bundles                      |
| `npm run test`     | Run backend integration tests and Playwright e2e suites      |
| `npm run docs:dev` | Start this VitePress docs site locally with live reload      |

## Fork CI and container publishing

CI publishes images to `ghcr.io/<owner>/<repository>-backend` and
`ghcr.io/<owner>/<repository>-frontend`, with the repository path lowercased.
It authenticates using the built-in `GITHUB_TOKEN` with `packages: write`;
no Docker Hub secret is required. Pushes to `dev` publish development images
and pushes to `main` publish stable images, after tests pass. Pull requests
build without publishing. Manual runs build without publishing by default; select
**Publish container images** on `dev` or `main` to publish a deployable image pair.
For example:

```sh
gh workflow run CI --ref dev -f publish_images=true
```

Forks retain the upstream `VERSION` without introducing their own release versions.
GitHub release creation and release-driven branch synchronization run only in
`ZimengXiong/ExcaliDash`. Container builds still use commit-specific development
tags and the upstream version for stable images; these do not change the app version
or create Git tags or GitHub releases in the fork.

The production Compose file defaults to this fork's images at
`ghcr.io/secretagentnull/excalidash`. Set `EXCALIDASH_IMAGE_PREFIX` to use a
different fork, and `EXCALIDASH_TAG` to select a release (`latest` by default,
`dev` for development). New GHCR packages may be private; make both packages
public in GitHub's package settings for anonymous pulls, or authenticate Docker
with an account that has package read access.

To deploy the image pair published from `dev`, use:

```sh
EXCALIDASH_TAG=dev docker compose -f docker-compose.prod.yml pull
EXCALIDASH_TAG=dev docker compose -f docker-compose.prod.yml up -d
```

The `latest` tag is published only by a successful build on `main`.
