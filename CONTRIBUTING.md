# Contributing to PlayUBC

**Invited GitHub writers** can use [the friend workflow](docs/friends.md) to preview and publish supported browser modules or a walkable room. GitHub checks the change and the contributor's access before automated approval. Other pull requests follow the guide below.

For local-first, data-only creations, [follow this guide](docs/creator.md). The community branch accepts one validated addition at a time. Everything below applies to reviewed code changes on main.

**Improve a place** · Open the [campus guide](https://playubc.com/places/), choose a landmark, and publish a factual note or a correction. All revisions are public. Leave unknown amenities unchecked. Do not post personal details, advertising or unsafe directions. A previous revision can be restored from the same page.

**Improve the game** · Fork the repo, create a topic branch, and open a pull request against `main`. You can also use the pencil icon on GitHub to propose a small change. Include what changed, what you tested and any remaining limitations. For visuals include a before/after pair from the same camera and time of day. For map and texture updates include provenance and licensing.

- Start with [AI_HANDOFF.md](AI_HANDOFF.md) and [API.md](API.md). Update API.md first for interface changes.
- Use Canadian English in the game. Preserve keyboard controls, touch input, offline startup and attribution.
- Run the Node tests and build from the README. Exercise the affected path locally. Use synthetic data when testing public edits or feedback.
- Exclude generated builds, private photographs, mail recipients, logs, account identifiers, secrets and local configuration.
- A maintainer reviews code and handles releases. Verified merges publish game modules. [Invited contributors](docs/studio.md) can publish from Studio. Report suspected credential leaks privately through GitHub's private vulnerability reporting if available. Never paste a secret into a public issue.

By contributing, you confirm that you can share the work under the applicable [project terms](NOTICE.md).
