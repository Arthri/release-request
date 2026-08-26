import { expect, it, vi } from "vitest";
import { messages } from "./fixtures/logging";
import { octokit } from "./fixtures/octokit";
import { payload } from "./fixtures/payload";
import { run } from "../src";

it.for([
  "",
  "rELeaSe: v1.1.0",
  "prERelEasE: v1.0.0",
  "Pre-release: v1.0.0",
  "Release: 1.0.0",
  "Release: v1",
  "Release: v1.0.0-?",
  "Release: v1.0.0a",
  "Release: v1.0b.0",
  "Release: v1c.0.0",
  "Release: v1.0.0.0d",
  "Release: v1.0.0  | title",
  "Release: v1.0.0 |  title",
  "Release: v1.0.0 |title",
  "Release: v1.0.0|title",
  "Release: v1.0.0 |",
  "Release: v1.0.0 | ",
] as const)(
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
