# Yohaku — 余白

> Protect time. Preserve creativity.

An open-source scheduling and workload management application
designed for artists, managers, and creative production teams.

## Motivation

Artists and creative professionals often balance recording sessions,
rehearsals, live performances, meetings, and other commitments.

Yohaku aims to simplify scheduling, reduce administrative workloads,
and help creative teams maintain a sustainable working environment.

## Features

### Implemented

- Relational database foundation
- Artist and staff profiles
- Team membership management
- Event and participant data structures

### Planned

- Interactive calendar
- Schedule conflict detection
- Workload monitoring
- Rest period management
- Schedule recommendations
- Modification history and restoration
- Configurable storage backends
- English and Japanese localization
- Cross-platform support

## Technology Stack

| Component | Technology |
|-----------|------------|
| Frontend | Next.js, TypeScript |
| Backend | Next.js |
| Database | PostgreSQL |
| Infrastructure | Docker |
| Future native application | Rust, Tauri |

## Database Schema

<p align="center">
  <a href="./docs/images/schema.png">
    <img
      src="./docs/images/schema.png"
      alt="Database Entity Relationship Diagram"
      width="100%"
    />
  </a>
</p>

<p align="center">
  <i>Entity Relationship Diagram (ERD) — PostgreSQL</i>
</p>

## Development Status

Early development. The project is currently focused on
database architecture and core scheduling functionality.

## Roadmap

- [x] PostgreSQL database foundation
- [x] Core scheduling schema
- [ ] Database queries and validation
- [ ] Backend implementation
- [ ] Calendar interface
- [ ] Conflict detection
- [ ] Workload management
- [ ] Browser-based demonstration
- [ ] Stable web release
- [ ] Native applications

## License

Unless otherwise specified, all original source code is licensed
under the Mozilla Public License 2.0 (MPL-2.0).

See [LICENSE](LICENSE) for details.

## Disclaimer

This is an independent open-source project and is not officially
affiliated with any entertainment company or artist.

## AI Usage Disclosure

This project incorporates AI-assisted tools throughout development
for the following purposes:

- Naming
- Brainstorming and conceptual exploration
- Technical consultation
- Code review and debugging assistance
- Researching development best practices
- Documentation and sample data generation

The author retains responsibility for design decisions,
implementation, testing, and maintenance.