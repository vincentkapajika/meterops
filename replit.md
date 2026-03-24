# Meter Management Platform

## Overview

A full-stack meter management platform with two separate interfaces: a customer-facing app for viewing and recharging meters, and an admin dashboard for managing all meters and monitoring the system.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)
- **Frontend**: React + Vite, TanStack Query, Recharts, react-hook-form, framer-motion

## Structure

```text
artifacts-monorepo/
├── artifacts/
│   ├── api-server/         # Express API server (port 8080, path /api)
│   ├── meter-app/          # Customer app (port 21406, path /)
│   └── meter-admin/        # Admin dashboard (port 21636, path /admin/)
├── lib/
│   ├── api-spec/           # OpenAPI spec + Orval codegen config
│   ├── api-client-react/   # Generated React Query hooks
│   ├── api-zod/            # Generated Zod schemas
│   └── db/                 # Drizzle ORM schema + DB connection
└── scripts/                # Utility scripts
```

## Demo Credentials

- **Admin**: admin@meters.com / admin123
- **Customer 1**: jean@example.com / user123
- **Customer 2**: marie@example.com / user123

## Features

### Customer App (/)
- Login / Register
- Dashboard with live consumption graphs (cubic meters)
- Meter selection and detail view
- Recharge via Cash, Airtel Money, Orange Money, or Card
- Threshold alerts
- Consumption history (hour/day/week/month)

### Admin Dashboard (/admin/)
- Admin login
- Overview stats (total meters, revenue, consumption)
- Full meter management (load, assign, clear errors)
- Recharge monitoring
- User management
- Alert management

## Database Schema

- `users` — customers and admins
- `meters` — water/utility meters with status, balance, error state
- `readings` — time-series consumption readings (cubic meters)
- `recharges` — payment and token records
- `alerts` — threshold and low-balance alerts

## Auth

Simple token-based auth (in-memory token store). Tokens are stored in localStorage on the frontend and sent as `Authorization: Bearer <token>` headers.

## Demo Meters

- MTR-001-2024: Active, Jean's meter, Douala (45.25 m³ balance)
- MTR-002-2024: Active, Jean's meter, Yaoundé (12.75 m³ balance)
- MTR-003-2024: Active, Marie's meter, Yaoundé (89.00 m³ balance)
- MTR-004-2024: Error state (communication timeout)
- MTR-005-2024: Inactive (unassigned)
- MTR-006-2024: Disconnected (unassigned)
