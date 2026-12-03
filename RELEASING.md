# Releasing

Releases are driven by the commit messages on `main`. Nobody edits a version
number by hand.

## How it works

1. Every merge to `main` updates a release pull request, opened by
   release-please. It works out the next version from the Conventional Commits
   since the last release, writes `CHANGELOG.md` and bumps `package.json`.
2. Merging that pull request tags `vX.Y.Z` and publishes a GitHub Release.
3. The release triggers `publish.yml`, which:
   - waits for the checks on that exact commit and stops if any failed,
   - refuses to continue if the version is already on npm,
   - rebuilds, runs the dist smoke tests, publint and arethetypeswrong,
   - publishes with npm trusted publishing, so no token is stored anywhere and
     provenance is attached automatically,
   - uploads the published tarball to the release.

`feat:` gives a minor bump, `fix:` a patch, and a `!` or a `BREAKING CHANGE:`
footer a major one. Before 1.0.0 a breaking change bumps the minor.

## What a human has to do once

- **0.1.0 is published by hand**, from a commit whose CI is green, by whoever
  holds the npm account. release-please takes over from 0.1.1.
- **npm trusted publishing** has to be configured once on npmjs.com for
  `@checkslip/sdk`. Fill it in as:
  - repository: `Checkslip/sdk-js`
  - workflow: `release-please.yml`
  - environment: `release`

  The workflow is **`release-please.yml`, not `publish.yml`**, even though the
  publish happens in `publish.yml`. The OIDC token's `workflow_ref` claim names
  the workflow that started the run, and `publish.yml` is a reusable workflow
  called by the release job. Naming the reusable file makes npm reject the
  token. No token is created either way.
- **Provenance needs a public repository.** On a private repository the publish
  still works, but without a provenance attestation.
- Allow GitHub Actions to create pull requests in the repository settings, or
  release-please cannot open its release pull request.
- A `release` environment gates the publish job, so a release can require a
  review before it goes out.

## The npm page lags this repository, on purpose

`package.json`'s `description` and `keywords` were approved on 3 December 2026
(checkslip/proofreader `h-mx6w9kr167146a`, pm GO `h-mx6waur1060db1`). The text
now names the source that issued the slip, and `wallet` was added to the
keywords because wallet slips have been accepted since 2 December and someone
searching for that word could not find this package at all.

**npm shows the metadata of the last published version, so the npm page keeps
the previous wording — a bank-only phrase — until the next release goes out.**
That gap is expected and is not a thing to repair: pm ruled that no release is
cut for wording alone, and the two sibling SDKs carried the same change out
earlier because they had a release due the same day (Rust 0.15.0 and PHP
0.11.1, 3 December).

Whoever cuts the next release closes this out: once it is published, open
<https://www.npmjs.com/package/@checkslip/sdk>, confirm the page shows the new
description and lists `wallet`, and report it. Then delete this section — it
exists only to carry its own unlock condition, so that the one place where the
old text is still visible to a customer is not something anyone has to keep in
their head.

## If something goes wrong

A published version cannot be replaced. Fix forward: land the fix on `main` and
let release-please cut the next patch.

## The release pull request

It is opened by release-please with `GITHUB_TOKEN`, and a pull request opened
that way raises no events, so it gets no checks of its own. Two things follow,
and both have caught someone out:

- GitHub still records a CI run and a Commits run for the release branch that
  **start no jobs at all**: no steps, no logs, conclusion failure. They block
  nothing. The suite is run against that branch by the `verify-release-pr` job
  in `release-please.yml`, and `report-release-pr` posts that result as the
  **Release PR verified** check on the branch head. It then tries to approve
  the empty runs, which is what those runs are waiting for, and deletes them
  if the workflow token cannot approve its own runs. Either way it only ever
  touches a run whose job count is zero. Read that check.
- If you edit the release branch by hand, for example to add a line to
  `CHANGELOG.md`, the commit subject still has to be a Conventional Commit:
  `commits.yml` reads **every** commit in the pull request, and on this host
  `--amend` and force-push are blocked, so a plain-sentence subject cannot be
  repaired afterwards. Use `docs:`, which is hidden from the changelog. After
  an edit, run the **Release please** workflow by hand (`workflow_dispatch`
  with an empty input) so the branch is verified and reported again.
