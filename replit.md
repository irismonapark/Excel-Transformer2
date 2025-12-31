# replit.md

## Overview

This is an Excel File Converter application designed to transform attendance data files from one format ("로얄지문파일") to another format ("한결양식파일"). The application is a full-stack TypeScript project with a React frontend using Material-UI and a Node.js/Express backend. It processes Excel files uploaded by users, performs data transformation on attendance records (work hours, overtime calculations, check-in/check-out times), and returns converted files for download.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with TypeScript
- **UI Library**: Material-UI (MUI) v7 as the primary design system, with shadcn/ui components available as secondary components
- **Styling**: Tailwind CSS combined with MUI's styling system (Emotion)
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: TanStack React Query for server state management
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (using tsx for development)
- **File Processing**: Multer for file upload handling, xlsx library for Excel file parsing and generation
- **API Pattern**: RESTful API with `/api` prefix for backend routes
- **Development**: Hot module replacement via Vite middleware in development mode

### Project Structure
- `/client` - React frontend application
  - `/src/pages` - Page components
  - `/src/components/ui` - Reusable UI components (shadcn)
  - `/src/lib` - Utility functions and API client
  - `/src/hooks` - Custom React hooks
- `/server` - Express backend
  - `routes.ts` - API route definitions including file conversion logic
  - `storage.ts` - Data storage abstraction (currently in-memory)
  - `static.ts` - Static file serving for production
  - `vite.ts` - Vite dev server integration
- `/shared` - Shared TypeScript types and schemas (Zod validation)

### Data Flow
1. User uploads Excel file via drag-and-drop or file picker
2. Frontend sends file to `/api/convert` endpoint using multipart form data
3. Backend parses Excel file, transforms attendance data (calculating work hours, overtime status)
4. Backend generates new Excel file in target format
5. Converted file is returned to frontend for download

### Database
- **ORM**: Drizzle ORM configured with PostgreSQL dialect
- **Schema Location**: `/shared/schema.ts`
- **Current State**: Basic user schema defined but primary functionality is stateless file conversion
- **Note**: Database is configured but may not be actively used for the core file conversion feature

## External Dependencies

### Core Libraries
- **xlsx**: Excel file parsing (input files)
- **exceljs**: Excel file generation with full styling support (output files)
- **multer**: Multipart form data handling for file uploads
- **zod**: Schema validation for TypeScript types

### Frontend Dependencies
- **@mui/material** & **@mui/icons-material**: Material Design components
- **@emotion/react** & **@emotion/styled**: CSS-in-JS styling for MUI
- **@tanstack/react-query**: Async state management
- **@radix-ui/***: Headless UI primitives for shadcn components

### Database & Storage
- **drizzle-orm**: TypeScript ORM
- **pg**: PostgreSQL client (requires DATABASE_URL environment variable when database features are used)
- **connect-pg-simple**: PostgreSQL session store

### Development Tools
- **vite**: Build tool and dev server
- **tsx**: TypeScript execution for Node.js
- **drizzle-kit**: Database migration tooling