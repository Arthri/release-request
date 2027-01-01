// Tests for validating whether a release request is valid.

import { run } from "../src/index";
import { expect, it, vi } from "vitest";
import { messages } from "./fixtures/logging";
import { context } from "./fixtures/context";
import { octokit, octokitRest } from "./fixtures/octokit";
import { payload } from "./fixtures/payload";
import { Repository } from "@octokit/webhooks-types";
import { expectedOutputs } from "./fixtures/io";

it("should fail on non-pull request events", async () => {
  messages.push({
    level: "error",
    content: "Release requests must be triggered by pull request events.",
  });
  context.eventName = "push";
  await run();
});

it.for(["edited", "labeled", "unlabeled"] as const)(
  "should do nothing on closed pull requests",
  async (action) => {
    messages.push({
      level: "info",
      content: "Pull request is closed. Nothing to do.",
    });

    expectedOutputs.set("operation", "skipped");

    const restSpy = vi.spyOn(octokit, "rest", "get");

    payload.pull_request.state = "closed";
    payload.action = action;
    await run();

    expect(restSpy).toHaveBeenCalledTimes(0);
  },
);

it("should do nothing on pull requests not labeled as release requests", async () => {
  messages.push({
    level: "info",
    content: "Pull request is not a release request. Nothing to do.",
  });

  expectedOutputs.set("operation", "skipped");

  const restSpy = vi.spyOn(octokit, "rest", "get");

  payload.pull_request.labels.length = 0;
  await run();

  expect(restSpy).toHaveBeenCalledTimes(0);
});

it.for([
  ["COLLABORATOR", true],
  ["OWNER", true],
  ["CONTRIBUTOR", false],
  ["FIRST_TIMER", false],
  ["FIRST_TIME_CONTRIBUTOR", false],
  ["MANNEQUIN", false],
  ["MEMBER", false],
  ["NONE", false],
] as const)(
  "should only allow release requests from owners and collaborators",
  async ([association, successful]) => {
    const restSpy = vi.spyOn(octokit, "rest", "get");

    payload.pull_request.author_association = association;

    if (successful) {
      expectedOutputs.set("release-tag", "v1.0.0");
      expectedOutputs.set("release-title", undefined);
      expectedOutputs.set("is-prerelease", false);
      expectedOutputs.set("operation", "created");

      const getReleaseByTagSpy = vi
        .spyOn(octokitRest.repos, "getReleaseByTag")
        .mockImplementationOnce(async (params) => {
          if (params?.tag === "v1.0.0") {
            return { status: 404 };
          }
        });

      const createReleaseSpy = vi
        .spyOn(octokitRest.repos, "createRelease")
        .mockReturnValueOnce(Promise.resolve() as any); // eslint-disable-line @typescript-eslint/no-explicit-any

      await run();

      expect(getReleaseByTagSpy).toHaveBeenCalledExactlyOnceWith({
        owner: "Arthri",
        repo: "release-request",
        tag: "v1.0.0",
      });

      expect(createReleaseSpy).toHaveBeenCalledExactlyOnceWith({
        owner: "Arthri",
        repo: "release-request",
        tag_name: "v1.0.0",
        target_commitish: "master",
        name: undefined,
        body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent eu nisi eget mi rutrum scelerisque. Nunc ultricies leo sit amet elit dictum, vitae pretium massa porta. Duis id tempor mi, a consectetur sapien. Sed imperdiet euismod neque, sit amet maximus leo luctus eget. Donec at semper nulla, id semper mauris. Quisque tristique, urna non blandit aliquet, tellus lectus fringilla dolor, vitae maximus nibh mi id nisl. Aenean urna mauris, tempor ut elit vel, mollis tempor arcu. Integer consectetur purus eros.",
        discussion_category_name: undefined,
        draft: true,
        prerelease: false,
        make_latest: "legacy",
        generate_release_notes: false,
      });
    } else {
      messages.push({
        level: "error",
        content:
          "Only collaborators or the repository owner may create release requests.",
        shouldComment: true,
      });

      await run();

      expect(restSpy).toHaveBeenCalledTimes(1);
    }
  },
);

it("should fail if the head branch is in another repository", async () => {
  messages.push({
    level: "error",
    content:
      "Release requests' head branches must be in the same repository as the base branches.",
    shouldComment: true,
  });

  payload.pull_request.head.repo = {
    id: 634431332,
  } satisfies Partial<Repository> as any; // eslint-disable-line @typescript-eslint/no-explicit-any
  await run();
});

it("should fail if the tag already exists", async () => {
  messages.push({
    level: "error",
    content: `A release for the tag v1.0.0 already exists.`,
    shouldComment: true,
  });

  expectedOutputs.set("release-tag", "v1.0.0");
  expectedOutputs.set("release-title", undefined);
  expectedOutputs.set("is-prerelease", false);

  const getReleaseByTagSpy = vi
    .spyOn(octokitRest.repos, "getReleaseByTag")
    .mockImplementationOnce(async (params) => {
      if (params?.tag === "v1.0.0") {
        return {
          status: 200,
          data: {
            id: 101850301,
            tag_name: "v1.0.0",
            target_commitish: "master",
            name: "Core Release",
            draft: false,
            immutable: false,
            prerelease: false,
            created_at: "2023-05-04T10:28:21Z",
            updated_at: "2023-05-04T10:33:43Z",
            published_at: "2023-05-04T10:33:43Z",
            assets: [],
            body: null,
          },
        };
      }
    });

  await run();

  expect(getReleaseByTagSpy).toHaveBeenCalledExactlyOnceWith({
    owner: "Arthri",
    repo: "release-request",
    tag: "v1.0.0",
  });
});

it("should update if the release already exists", async () => {
  expectedOutputs.set("release-tag", "v1.0.0");
  expectedOutputs.set("release-title", undefined);
  expectedOutputs.set("is-prerelease", false);
  expectedOutputs.set("operation", "updated");

  const getReleaseByTagSpy = vi
    .spyOn(octokitRest.repos, "getReleaseByTag")
    .mockImplementationOnce(async (params) => {
      if (params?.tag === "v1.0.0") {
        return {
          status: 200,
          data: {
            id: 101850301,
            tag_name: "v1.0.0",
            target_commitish: "master",
            name: "Core Release",
            draft: true,
            immutable: false,
            prerelease: false,
            created_at: "2023-05-04T10:28:21Z",
            updated_at: "2023-05-04T10:33:43Z",
            published_at: "2023-05-04T10:33:43Z",
            assets: [],
            body: null,
          },
        };
      }
    });

  const updateReleaseSpy = vi
    .spyOn(octokitRest.repos, "updateRelease")
    .mockReturnValueOnce(Promise.resolve() as any); // eslint-disable-line @typescript-eslint/no-explicit-any

  await run();

  expect(getReleaseByTagSpy).toHaveBeenCalledExactlyOnceWith({
    owner: "Arthri",
    repo: "release-request",
    tag: "v1.0.0",
  });

  expect(updateReleaseSpy).toHaveBeenCalledExactlyOnceWith({
    owner: "Arthri",
    repo: "release-request",
    tag_name: "v1.0.0",
    target_commitish: "master",
    name: undefined,
    body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent eu nisi eget mi rutrum scelerisque. Nunc ultricies leo sit amet elit dictum, vitae pretium massa porta. Duis id tempor mi, a consectetur sapien. Sed imperdiet euismod neque, sit amet maximus leo luctus eget. Donec at semper nulla, id semper mauris. Quisque tristique, urna non blandit aliquet, tellus lectus fringilla dolor, vitae maximus nibh mi id nisl. Aenean urna mauris, tempor ut elit vel, mollis tempor arcu. Integer consectetur purus eros.",
    discussion_category_name: undefined,
    draft: true,
    prerelease: false,
    make_latest: "legacy",
    release_id: 101850301,
  });
});
