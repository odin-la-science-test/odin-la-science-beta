---
title: Platform architecture
description: A high-level view of how the OLS platform is put together.
---

The OLS platform is a single-page web application backed by a REST API.

## Components

- **Web client** — a React single-page application that talks to the API over
  HTTPS.
- **API** — a NestJS service exposing the REST surface documented in the
  [API reference](/api-reference/). Its contract is defined by an OpenAPI
  specification, from which the typed client is generated.
- **Database** — a PostgreSQL instance holding the platform's persistent state.

## Contract-first API

The API surface is contract-first: the OpenAPI specification is the source of
truth, and both the server validation and the client types are derived from it.
This keeps the documented surface and the running surface in step.

## Where to go next

- [Get started](/getting-started/introduction/) with your first request.
- Browse the [guides](/guides/overview/) for task-focused workflows.
