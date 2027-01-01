# release-request
A workflow action which introduces and handles the creation and execution of "release requests," a type of pull requests associated with GitHub Releases.

## Installation
Add a new workflow under `.github/workflows/` with the following contents.
```yml
name: Release Request

on:
  pull_request:
    types:
      - closed
      - edited
      - labeled
      - opened
      - unlabeled
    branches:
      - dev

jobs:
  handle:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
    steps:
      - uses: Arthri/release-request@v3
```

Add the following pull request labels: `release`, `release:major`, `release:minor`, `release:patch`, and `release:prerelease`. A shell script for creating the labels using the GitHub CLI is provided below.
```sh
gh label create 'release:major' -c '#D93F0B' -d 'Requests for new major releases containing breaking changes, new features, and/or bugfixes'
gh label create 'release:minor' -c '#0E8A16' -d 'Requests for new minor releases containing new features and/or bugfixes'
gh label create 'release:patch' -c '#1D76DB' -d 'Requests for new patch releases containing bugfixes'
gh label create 'release:prerelease' -c '#D0E20C' -d 'Requests for new prereleases'
gh label create 'release' -c '#5319e7' -d 'Requests for new releases'
```

## Release Request Format
The format for release requests' titles is `<Prer|R>elease vMajor.Minor[.Patch[.Build]][-suffix][ | Title]`. The following are all valid titles.
- `Release v1.2.3`.
- `Prerelease v1.2.4-alpha`.
- `Release v1.2.5 | Performance Update`.

The following are all invalid titles.
- `pReReLeAse v1.2` - Invalid capitalization.
- `release v1.2.4` - Invalid capitalization.
- `Release v1.2.3.4.5` - Too many version fields.

Release requests' contents do not currently have a format. Any format is valid.

## Usage
The intended usage pattern for release requests is as follows,
1. The repository owner or a collaborator creates a new pull request with the version and type of release specified in the title. The release must be tagged with the `release` label as well as the appropriate release type label. The pull request body may contain anything. The pull request head branch is commonly `dev`, while the base branch is commonly `master`. Pull request templates for release requests are available in this repository in the `.github` folder.
1. The release workflow triggers and creates a draft GitHub release.
1. Optionally, the same workflow may also run other steps for publishing to other platforms, such as NuGet. For the purposes of release requests, publishing to other platforms must succeed before the release request is undrafted and published. If publishing is not successful, users may still edit or push new changes to the pull request head branch to fix any issues with the repository. When publishing to all other platforms succeed, users can move to the next step. GitHub releases are effectively published last, in relation to all other platforms or registries.
1. The user merges the release request ***before*** publishing the draft release. The draft release is set to target the base branch by default, which would not contain the new commits before the release request is merged.

The v3 process improves integration with immutable GitHub releases:
- Issues found while publishing to other platforms can be fixed before the GitHub release is published.
- Other steps can modify the draft release, for example by adding changelogs or artifacts. As of August 21, 2026, GitHub does not emit events when draft releases are created or modified, making it difficult for workflows to modify drafts after creation and before the immutable release is published.

Only owners or collaborators of the repository may create release requests, and the head branch must be in the same repository: that is, release requests cannot be triggered by pull requests from forks.

```yml
on:
  pull_request:
    types:
      - closed
      - edited
      - labeled
      - opened
      - unlabeled
    branches:
      # Configure base branch globs for release requests; use multiple entries as needed. The default is dev.
      - release/nuget
      - staging/**

jobs:
  handle:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
    steps:
      - uses: Arthri/release-request@v3
        with:
          # Defaults to legacy (compare version numbers); true always sets latest, false never does.
          make-latest: 'true'
          # Set a category to create a discussion when publishing; for example, announcements. No discussion is created by default.
          discussion-category-name: announcements
          # Allow GitHub to generate release notes for empty release names or notes. Defaults to false.
          generate-release-notes: 'true'
          # Only PRs with this label are release requests; only one label can be specified. Defaults to "release".
          release-request-label: custom-label
```

## Outputs

| Output | Description |
| --- | --- |
| `release-tag` | The tag of the release. |
| `release-title` | The title of the release. |
| `is-prerelease` | Whether the release is a prerelease (`true` or `false`). |
| `operation` | `created` for a newly created release request, `updated` for an edited open release request, or `skipped` for unrelated actions. It may be undefined if an error occurs. |

To run a follow-up step after a release request is created or updated, use the action's `operation` output in the step's condition. Replace the example command with your own action or commands.

```yml
name: Release Request

on:
  pull_request:
    types:
      - closed
      - edited
      - labeled
      - opened
      - unlabeled
    branches:
      - dev

jobs:
  handle:
    runs-on: ubuntu-latest
    permissions:
      contents: write
      pull-requests: write
    steps:
      - id: release-request
        uses: Arthri/release-request@v3
      - name: Follow up
        if: ${{ steps.release-request.outputs.operation == 'created' || steps.release-request.outputs.operation == 'updated' }}
        run: echo "Run follow-up commands here"
```
