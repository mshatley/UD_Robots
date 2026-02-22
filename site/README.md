# UD CEOE Search Tool

This project is a multi-database search interface built with React and Vite. It allows users to query multiple historical data sources, apply structured filters per database, and export results in CSV format.

# Overview

The application supports:
Multi-select database querying
Global keyword search
Per-database structured filter building
Type-aware operators (text, number, date)
Results grouped by source
Client-side CSV export
Optional server-side CSV export with fallback

The frontend is structured to match the expected backend payload.

# Project Structure

src/
  components/
    Header.jsx
    SearchForm.jsx
    ResultsTable.jsx
  App.jsx
  main.jsx

## Component Responsibilities

SearchForm
Handles user input, database selection, and filter construction. Prevents submission unless at least one database is selected. Submits a structured payload to the parent component.

ResultsTable
Displays results dynamically based on returned row data. Generates table headers from object keys. Supports both client-side CSV download and optional server-side export.

App
Maintains global application state, including search results and last executed search parameters. Coordinates data flow between SearchForm and ResultsTable. Generates export URLs for server-side CSV downloads.

# Search Payload Structure

When a search is submitted, the frontend sends the following structure:
{
  query: string,
  sources: string[],
  fieldFilters: {
    [databaseName]: [
      {
        field: string,
        op: string,
        value: string | number,
        value2?: string | number
      }
    ]
  }
}


# CSV Export

## Client-Side Export
Results can be exported directly in the browser using the Blob API. This option is always available.

## Server-Side Export
If a backend export endpoint exists (/api/export/:source), the application generates a URL containing:

q (search query)
filters (JSON-encoded field filters for that source)
size (maximum record count; server-enforced cap)

If the server export fails, the interface automatically falls back to client-side export.


# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
