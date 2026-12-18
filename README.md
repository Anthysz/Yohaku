# Yohaku — 余白

> Protect time. Preserve creativity.

An open-source scheduling and workload management application
designed for artists, managers, and creative production teams.

## Motivation

Artists and creative professionals often balance recording sessions,
rehearsals, live performances, meetings, and other commitments.

Yohaku aims to simplify scheduling, reduce administrative workloads,
and help creative teams maintain a sustainable working environment.

The name Yohaku (余白) represents the concept of negative space —
the intentional room left for creativity, rest, and personal well-being.

### About the Project

Yohaku is my first major software engineering and full-stack development project as a computer
science student. Development began during my first semester as an
opportunity to explore full-stack development, software architecture,
and database design while building something meaningful for artists
and creative teams.

As I continue learning, the project will evolve alongside my
understanding of software engineering. Feedback, constructive
criticism, and contributions are always welcome.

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
| ----------- | ------------ |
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

## Contributing

Contributions to Yohaku are welcome, whether through bug reports,
feature suggestions, documentation improvements, or code contributions.

Before contributing, please read the [Contributing Guidelines](./CONTRIBUTING.md)
for information about the development workflow, commit conventions,
and pull request requirements.

### Getting Started

1. Fork the repository.
2. Create a new branch from `dev`.
3. Implement and test your changes.
4. Commit your changes following the Conventional Commits specification.
5. Open a pull request targeting the `dev` branch.

### Branches

| Branch | Purpose |
| -------- | --------- |
| `main` | Stable releases |
| `dev` | Active development |

### AI-Assisted Development

AI-assisted development is permitted. Contributors are responsible for
reviewing, understanding, and verifying all submitted code, regardless
of how it was produced.

## AI Usage Disclosure

This project incorporates AI-assisted tools throughout development
for the following purposes:

- Naming
- Brainstorming and conceptual exploration
- Technical consultation
- Code review and debugging assistance
- Researching development best practices
- Documentation and sample data generation
- Test Cases

The author retains responsibility for design decisions,
implementation, testing, and maintenance.
