import * as github from "@actions/github";
import { GitHub } from "@actions/github/lib/utils";
import { beforeEach, vi } from "vitest";

const newOctokit = () => vi.mockObject(new GitHub(), { spy: true });

export let octokit: ReturnType<typeof newOctokit>;
export let octokitRest: (typeof octokit)["rest"];

beforeEach(() => {
  octokit = newOctokit();
  octokitRest = octokit.rest;
  // spyOn data properties causes it to become null
  // https://github.com/vitest-dev/vitest/issues/11062
  vi.spyOn(octokit, "rest", "get").mockImplementation(() => octokitRest);

  vi.mocked(github.getOctokit).mockReturnValue(octokit);
});
