import * as core from "@actions/core";
import * as github from "@actions/github";
import { afterEach, beforeEach, expect, vi } from "vitest";
import { octokit, octokitRest } from "./octokit";
import { payload } from "./payload";

const levels = ["error", "warning", "info", "notice", "debug"] as const;
type MessageLevel = (typeof levels)[number];

export type Message = {
  content: string;
  level: MessageLevel;
  shouldComment?: boolean;
};

const levelToFunction = (level: MessageLevel) => {
  switch (level) {
    case "error":
      return core.setFailed;
    case "warning":
      return core.warning;
    case "info":
      return core.info;
    case "notice":
      return core.notice;
    case "debug":
      return core.debug;
  }
};

export let messages: Message[] = [];

beforeEach(({ annotate }) => {
  messages = [];

  vi.spyOn(core, "setFailed").mockImplementation((message) =>
    annotate(`ERR: ${message}`, "error"),
  );
  vi.spyOn(core, "warning").mockImplementation((message) =>
    annotate(`WRN: ${message}`, "warning"),
  );
  vi.spyOn(core, "info").mockImplementation((message) =>
    annotate(`INF: ${message}`, "info"),
  );
  vi.spyOn(core, "notice").mockImplementation((message) =>
    annotate(`NOT: ${message}`, "notice"),
  );
  vi.spyOn(core, "debug").mockImplementation((message) =>
    annotate(`DBG: ${message}`, "debug"),
  );
  vi.spyOn(octokitRest.issues, "createComment").mockImplementation((params) =>
    annotate(
      `COMMENT on ${params?.owner}/${params?.repo}#${params?.issue_number}: ${params?.body}`,
    ),
  );
});

afterEach(() => {
  const levelsCount = new Map(levels.map((l) => [l, 0]));
  let commentCount = 0;
  for (const message of messages) {
    const callCount = (function () {
      const level = (levelsCount.get(message.level) ?? 0) + 1;
      levelsCount.set(message.level, level);
      return level;
    })();
    const argument =
      message.level === "error" ? new Error(message.content) : message.content;
    expect(levelToFunction(message.level)).toHaveBeenNthCalledWith(
      callCount,
      argument,
    );

    if (message.shouldComment) {
      expect(octokitRest.issues.createComment).toHaveBeenNthCalledWith(
        ++commentCount,
        {
          owner: github.context.repo.owner,
          repo: github.context.repo.repo,
          issue_number: payload.pull_request?.number,
          body: message.content,
        },
      );
    }
  }

  for (const [level, count] of levelsCount.entries()) {
    expect(levelToFunction(level)).toHaveBeenCalledTimes(count);
  }

  expect(octokitRest.issues.createComment).toHaveBeenCalledTimes(commentCount);
});
