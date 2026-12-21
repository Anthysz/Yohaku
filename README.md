<p align="center">
  <a href="https://cpk-logo-maker.rnarron.workers.dev/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/images/icon-dark.svg">
      <source media="(prefers-color-scheme: light)" srcset="./docs/images/icon.svg">
      <img
        src="./docs/images/icon.svg"
        alt="Yohaku 余白 — Protect time, preserve creativity"
        width="500"
      />
    </picture>
  </a>
</p>

[![CI](https://github.com/Anthysz/Yohaku/actions/workflows/CI.yml/badge.svg?branch=dev)](https://github.com/Anthysz/Yohaku/actions/workflows/CI.yml)

Yohaku is an open-source scheduling project for artists and creative teams.
Its TypeScript engine detects when the same person is booked for overlapping
events, even if their roles or time zones differ, and checks that people get
enough rest between bookings.

**Early development.** You can [try the engine](#try-the-engine) locally.
The PostgreSQL schema is available separately. The web app currently shows
a placeholder page. Calendar editing and workload monitoring in the app are
planned.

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

## Try the engine

Use Node.js 24 and pnpm 12.29.0 from the repository root. The engine runs
without a database or a web server.

```sh
pnpm install --frozen-lockfile
pnpm run build:engine
pnpm --filter @yohaku/engine test
```

The following examples use the local [`@yohaku/engine`](./packages/engine)
workspace package. Paste them into a terminal from the repository root after
building the engine.

### Detect a conflict

```sh
node --input-type=module <<'JS'
import { checkConflicts, validateSchedule } from "@yohaku/engine";

const recording = {
  id: "recording",
  name: "Recording",
  status: "Scheduled",
  startsAt: "2026-12-18T10:00:00Z",
  endsAt: "2026-12-18T12:00:00Z",
  participants: [{ personId: "p1", roleId: "singer" }]
};

const rehearsal = {
  ...recording,
  id: "rehearsal",
  name: "Rehearsal",
  startsAt: "2026-12-18T20:30:00+09:00",
  endsAt: "2026-12-18T22:00:00+09:00"
};

if ([recording, rehearsal].every(event => validateSchedule(event))) {
  console.log(checkConflicts(rehearsal, [recording], true).conflicts);
}
JS
```

The rehearsal starts at 11:30 UTC. The result identifies `p1` and a
30-minute overlap with the recording, from 11:30 to 12:00 UTC.

### Check rest between bookings

```sh
node --input-type=module <<'JS'
import { checkRest } from "@yohaku/engine";

const rehearsal = {
  id: "rehearsal",
  name: "Rehearsal",
  status: "Scheduled",
  startsAt: "2026-12-18T11:30:00Z",
  endsAt: "2026-12-18T13:00:00Z",
  participants: [{ personId: "p1", roleId: "singer" }]
};

const interview = {
  ...rehearsal,
  id: "interview",
  name: "Interview",
  startsAt: "2026-12-18T22:20:00+09:00",
  endsAt: "2026-12-18T23:00:00+09:00"
};

console.log(checkRest([rehearsal, interview], 30, true).violations);
JS
```

The interview starts at 13:20 UTC, 20 minutes after the rehearsal ends. With a
30-minute minimum, the result reports one violation for `p1` with 20 minutes of rest.

### Scheduling rules

- Use timestamps with seconds and an explicit UTC designator (`Z`) or numeric offset.
- Validate each event before checking conflicts or rest. Invalid data throws an error.
- `validateSchedule`, `checkConflicts` and `checkRest` return a boolean by default.
  Pass `true` as the final argument for a detailed, typed result.

**Conflicts**

- Events can run back to back. A conflict requires shared time and a shared person.
- Cancelled events are skipped. When editing an event, its existing ID is skipped too.
- Detailed results identify the people involved in each conflict and the overlap in UTC.

**Rest**

- `checkRest(events, minimumRestMinutes)` measures, for each person, the gap between
  the end of one booking and the start of the next.
- A gap shorter than the minimum is a violation. A gap equal to the minimum is fine.
- Back-to-back events have zero rest, so they only pass when the minimum is 0.
- Overlapping events count as zero rest. The overlap itself is reported by `checkConflicts`.
- Cancelled events are skipped.

## Project structure

| Component | Current state |
| --- | --- |
| [Scheduling engine](./packages/engine/src) | TypeScript validation, UTC normalization, participant conflict detection and rest-period checks |
| [Automated tests](./packages/engine/tests) | Vitest examples, boundary cases and randomized comparisons with reference implementations |
| [Continuous integration](./.github/workflows/ci.yml) | GitHub Actions workflow that builds, tests, type-checks and lints the project |
| [Database](./database/init) | PostgreSQL schema and sample data for people, teams, events and music |
| [Web app](./app) | Next.js starter with PostgreSQL connection configuration |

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

## Roadmap

- [x] PostgreSQL schema and sample data
- [x] Standalone scheduling engine with event validation, conflict detection and rest checks
- [x] Automated engine tests
- [ ] Retrieve events and participants from PostgreSQL and map them to engine inputs
- [ ] Show a scheduling conflict in the browser
- [ ] Suggest free time slots where everyone is available and rested
- [ ] Create and edit events in the calendar
- [ ] Show rest-period warnings and workload monitoring in the app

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

### Questions, ideas and bugs

- Questions and ideas are welcome in [Discussions](https://github.com/Anthysz/Yohaku/discussions).
- Bug reports and concrete feature requests belong in
  [Issues](https://github.com/Anthysz/Yohaku/issues). The issue forms ask for the
  details that help most, such as the events you used and the call you made.

### Submitting a change

1. Fork the repository.
2. Create a new branch from `dev`.
3. Implement and test your changes.
4. Commit your changes following the Conventional Commits specification.
5. Open a pull request targeting the `dev` branch.

### Branches

| Branch | Purpose |
| -------- | --------- |
| `main` | Stable project milestones |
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
- Implementation assistance and test case generation

The author retains responsibility for design decisions,
implementation, testing, and maintenance.