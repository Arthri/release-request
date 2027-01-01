import * as core from "@actions/core";

export type Config = {
  discussionCategoryName?: string;
  generateReleaseNotes: boolean;
  makeLatest?: "legacy" | "false" | "true";
  releaseRequestLabel: string;
  token: string;
};

function getMakeLatest() {
  const makeLatest = core.getInput("make-latest");
  if (
    makeLatest !== "legacy" &&
    makeLatest !== "true" &&
    makeLatest !== "false" &&
    makeLatest !== "" &&
    makeLatest !== undefined
  ) {
    throw new Error("Invalid value for make-latest input.");
  }
  return makeLatest || "legacy";
}

export function getConfig(): Config {
  const discussionCategoryName = core.getInput("discussion-category-name");

  return {
    discussionCategoryName:
      discussionCategoryName === "" ? undefined : discussionCategoryName,
    generateReleaseNotes:
      core.getBooleanInput("generate-release-notes") || false,
    makeLatest: getMakeLatest(),
    releaseRequestLabel: core.getInput("release-request-label") || "release",
    token: core.getInput("token", { required: true }),
  };
}
