// Tests for validating whether a release request is valid.

import { run } from "../src/index";
import { expect, it, vi } from "vitest";
import { messages } from "./fixtures/logging";
import { context } from "./fixtures/context";
import { octokit } from "./fixtures/octokit";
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
  // TODO
  // ["COLLABORATOR", true],
  // ["OWNER", true],
  ["CONTRIBUTOR", false],
  ["FIRST_TIMER", false],
  ["FIRST_TIME_CONTRIBUTOR", false],
  ["MANNEQUIN", false],
  ["MEMBER", false],
  ["NONE", false],
] as const)(
  "should only allow release requests from owners and collaborators",
  async ([association, successful]) => {
    payload.pull_request.author_association = association;

    if (successful) {
      throw new Error("todo");
    } else {
      messages.push({
        level: "error",
        content:
          "Only collaborators or the repository owner may create release requests.",
        shouldComment: true,
      });

      const restSpy = vi.spyOn(octokit, "rest", "get");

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

it.for([""] as const)(
  "should fail if the title is not in the correct format",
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
