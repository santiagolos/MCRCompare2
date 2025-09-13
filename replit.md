# Overview

MCR Analyzer is a desktop application designed to analyze, optimize, and generate MCR (Machine Control Resource) files for manufacturing processes including drilling, milling, and cutting operations. The application provides pattern detection, file comparison, optimization suggestions, and automated MCR generation capabilities with a modern React-based user interface.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The client is built with **React 18** using TypeScript and follows a component-based architecture. The UI leverages **shadcn/ui** components built on **Radix UI** primitives for accessibility and consistency, styled with **Tailwind CSS** using a dark theme design system.

**Key Frontend Decisions:**
- **Vite** as the build tool for fast development and optimized production builds
- **Wouter** for lightweight client-side routing instead of React Router
- **TanStack Query** for server state management, data fetching, and caching
- **React Hook Form** with **Zod** validation for form handling
- Component co-location pattern with UI components in `/components/ui/` and feature components in `/components/`

The frontend implements a tabbed dashboard interface with dedicated sections for file upload, analysis, comparison, MCR generation, and results viewing.

## Backend Architecture

The server uses **Express.js** with TypeScript in an ESM configuration. The architecture follows a layered approach with clear separation between routing, business logic, and data access.

**Key Backend Decisions:**
- **Memory-based storage** for development with an interface (`IStorage`) that allows easy migration to persistent databases
- **Multer** for file upload handling with memory storage and file validation
- Mock authentication system for development (returns hardcoded user session)
- RESTful API design with JSON responses and proper error handling

## Data Storage Solutions

The application uses **Drizzle ORM** with **PostgreSQL** (configured for Neon Database) for data persistence. The schema supports:

**Core Entities:**
- **Users** - Authentication and user management
- **MCR Files** - File metadata, content, processing status, and file type classification
- **Patterns** - Detected optimization patterns with confidence scores and suggestions
- **Comparisons** - File comparison results and analysis
- **System Logs** - Activity tracking and audit trails

**Storage Strategy:**
- Development uses in-memory storage via `MemStorage` class
- Production configured for PostgreSQL with Drizzle migrations
- File content stored as text in database rather than filesystem for simplicity

## Authentication and Authorization

Currently implements a **mock authentication system** for development:
- Hardcoded user session injection via middleware
- No actual authentication flow implemented
- User context available throughout the application
- Ready for integration with real authentication providers

## External Dependencies

### Database Services
- **Neon Database** - Serverless PostgreSQL for production
- **Drizzle ORM** - Type-safe database operations and migrations

### File Processing
- **Multer** - File upload middleware with memory storage
- **Custom MCR Parser** - Application-specific parsing logic for MCR file formats

### UI and Styling
- **Tailwind CSS** - Utility-first CSS framework
- **shadcn/ui** - Pre-built component library based on Radix UI
- **Radix UI** - Unstyled, accessible UI primitives
- **Lucide React** - Icon library

### Development Tools
- **Vite** - Build tool with HMR and optimized production builds
- **TypeScript** - Static type checking
- **ESBuild** - Fast JavaScript bundler for server builds
- **Replit-specific plugins** - Development environment integration

### State Management
- **TanStack Query** - Server state management and caching
- **React Hook Form** - Form state management
- **Zod** - Runtime type validation and schema definition