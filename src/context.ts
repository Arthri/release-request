import * as github from "@actions/github";
import { components } from "@octokit/openapi-webhooks-types";
import { Config, getConfig } from "./config.js";
import { getOctokit } from "@actions/github";

type PullRequestEvent = components["schemas"][Extract<
  keyof components["schemas"],
  `webhook-pull-request-${string}`
>];

export type Context = {
  config: Config;
  event: PullRequestEvent;
  octokit: ReturnType<typeof getOctokit>;

  error: (message: string) => Promise<never>;
};

export function getContext(): Context {
  const config = getConfig();
  const event = github.context.payload as PullRequestEvent;
  const octokit = github.getOctokit(config.token);
  return {
    config: config,
    event: event,
    octokit: octokit,

    error: async (message: string) => {
      await octokit.rest.issues.createComment({
        owner: github.context.repo.owner,
        repo: github.context.repo.repo,
        issue_number: event.pull_request.number,
        body: message,
      });
      throw new Error(message);
    },
  };
}
