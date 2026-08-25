import * as core from "@actions/core";
import { afterEach } from "node:test";
import { beforeEach, expect, vi } from "vitest";

export const defaultInputs: Readonly<Record<string, string>> = {
  token: "PLACEHOLDER_TOKEN",
};

export let inputs: Record<string, string> = {};

export let outputs: Map<string, unknown>;

export let expectedOutputs: Map<string, unknown>;

beforeEach(() => {
  inputs = structuredClone(defaultInputs);
  vi.mocked(core.getInput).mockImplementation(
    (name: string) => inputs[name] ?? "",
  );
  vi.mocked(core.getBooleanInput).mockImplementation(
    (name: string) => inputs[name] === "true",
  );

  outputs = new Map();
  expectedOutputs = new Map();
  vi.mocked(core.setOutput).mockImplementation((name: string, value: unknown) =>
    outputs.set(name, value),
  );
});

afterEach(() => {
  expect(outputs).equal(expectedOutputs);
});
