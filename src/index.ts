import * as core from "@actions/core";
import * as github from "@actions/github";
import { getContext } from "./context.js";
import { extract, shouldRun, createOrReplaceDraft } from "./steps.js";
import { setUpdated } from "./operation.js";

export async function run() {
  try {
    if (github.context.eventName !== "pull_request") {
      throw new Error(
        "Release requests must be triggered by pull request events.",
      );
    }

    const context = getContext();
    if (!(await shouldRun(context))) {
      return;
    }

    const releaseInformation = await extract(context);
    await createOrReplaceDraft(context, releaseInformation);

    setUpdated();
  } catch (error) {
    core.setFailed(error instanceof Error ? error : "Fatal error.");
  }
}
