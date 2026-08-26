import * as core from "@actions/core";

const operationName = "operation";

export function setSkipped() {
  core.setOutput(operationName, "skipped");
}

export function setUpdated() {
  core.setOutput(operationName, "updated");
}
