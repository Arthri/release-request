import { expect, it, vi } from "vitest";
import { messages } from "./fixtures/logging";
import { octokit, octokitRest } from "./fixtures/octokit";
import { payload } from "./fixtures/payload";
import { run } from "../src";
import { expectedOutputs } from "./fixtures/io";

it.for([
  "",
  "rELeaSe v1.1.0",
  "prERelEasE v1.0.0",
  "Pre-release v1.0.0",
  "Release 1.0.0",
  "Release v1",
  "Release v1.0.0-?",
  "Release v1.0.0a",
  "Release v1.0b.0",
  "Release v1c.0.0",
  "Release v1.0.0.0d",
  "Release v1.0.0 |",
  "Release v1.0.0| ",
  "Release v1.0.0 | ",
  "Release v1.0.0 |                                      ",
  "Release v1.0.0\t|",
  "Release v1.0.0|\t",
  "Release v1.0.0\t|\t",
  "Release v1.0.0\t|\t\t\t\t\t",
  "Release v1.0.0| release\ttitle",
  "Release  v1.0.0",
  "Release: v1.0.0",
] as const)(
  'should fail because "%s" is not in the correct format.',
  async (title) => {
    messages.push({
      level: "error",
      content: "The release request's title is not in the correct format.",
      shouldComment: true,
    });

    const restSpy = vi.spyOn(octokit, "rest", "get");

    payload.pull_request.title = title;
    await run();

    expect(restSpy).toHaveBeenCalledTimes(1);
  },
);

it.for([
  ["Release v1.0.0", "release", "v1.0.0", undefined],
  ["Release v1.0.0 | title", "release", "v1.0.0", "title"],
  ["Release v1.0.0.0", "release", "v1.0.0.0", undefined],
  ["Release v1.0.0  | title", "release", "v1.0.0", "title"],
  ["Release v1.0.0 |  title", "release", "v1.0.0", "title"],
  ["Release v1.0.0 |title", "release", "v1.0.0", "title"],
  ["Release v1.0.0|title", "release", "v1.0.0", "title"],
  ["Prerelease v1.0.0|title", "prerelease", "v1.0.0", "title"],
] as const)(
  '%s -> should create a draft %s with the tag %s and the name "%s"',
  async ([title, release, tag, name]) => {
    payload.pull_request.title = title;

    expectedOutputs.set("release-tag", tag);
    expectedOutputs.set("release-title", name);
    expectedOutputs.set("is-prerelease", release === "prerelease");
    expectedOutputs.set("operation", "created");

    const getReleaseByTagSpy = vi
      .spyOn(octokitRest.repos, "getReleaseByTag")
      .mockImplementationOnce(async (params) => {
        if (params?.tag === tag) {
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
      tag: tag,
    });

    expect(createReleaseSpy).toHaveBeenCalledExactlyOnceWith({
      owner: "Arthri",
      repo: "release-request",
      tag_name: tag,
      target_commitish: "master",
      name: name,
      body: "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Praesent eu nisi eget mi rutrum scelerisque. Nunc ultricies leo sit amet elit dictum, vitae pretium massa porta. Duis id tempor mi, a consectetur sapien. Sed imperdiet euismod neque, sit amet maximus leo luctus eget. Donec at semper nulla, id semper mauris. Quisque tristique, urna non blandit aliquet, tellus lectus fringilla dolor, vitae maximus nibh mi id nisl. Aenean urna mauris, tempor ut elit vel, mollis tempor arcu. Integer consectetur purus eros.",
      discussion_category_name: undefined,
      draft: true,
      prerelease: release === "prerelease",
      make_latest: "legacy",
      generate_release_notes: false,
    });
  },
);
