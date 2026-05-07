import { test, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { ToolCallBadge, getToolCallLabel } from "../ToolCallBadge";

afterEach(() => {
  cleanup();
});

// ---------------------------------------------------------------------------
// getToolCallLabel unit tests
// ---------------------------------------------------------------------------

test("getToolCallLabel: str_replace_editor create in-progress", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "create", path: "/App.jsx" }, false)).toBe("Creating App.jsx");
});

test("getToolCallLabel: str_replace_editor create completed", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "create", path: "/App.jsx" }, true)).toBe("Created App.jsx");
});

test("getToolCallLabel: str_replace_editor str_replace in-progress", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "str_replace", path: "/components/Card.jsx" }, false)).toBe("Editing Card.jsx");
});

test("getToolCallLabel: str_replace_editor str_replace completed", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "str_replace", path: "/components/Card.jsx" }, true)).toBe("Edited Card.jsx");
});

test("getToolCallLabel: str_replace_editor insert treated same as str_replace", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "insert", path: "/index.tsx" }, false)).toBe("Editing index.tsx");
  expect(getToolCallLabel("str_replace_editor", { command: "insert", path: "/index.tsx" }, true)).toBe("Edited index.tsx");
});

test("getToolCallLabel: str_replace_editor view", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "view", path: "/utils.ts" }, false)).toBe("Reading utils.ts");
  expect(getToolCallLabel("str_replace_editor", { command: "view", path: "/utils.ts" }, true)).toBe("Read utils.ts");
});

test("getToolCallLabel: str_replace_editor unknown command falls back to Modifying", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "undo_edit", path: "/foo.jsx" }, false)).toBe("Modifying foo.jsx");
  expect(getToolCallLabel("str_replace_editor", { command: "undo_edit", path: "/foo.jsx" }, true)).toBe("Modified foo.jsx");
});

test("getToolCallLabel: file_manager rename", () => {
  expect(getToolCallLabel("file_manager", { command: "rename", path: "/old.jsx" }, false)).toBe("Renaming old.jsx");
  expect(getToolCallLabel("file_manager", { command: "rename", path: "/old.jsx" }, true)).toBe("Renamed old.jsx");
});

test("getToolCallLabel: file_manager delete", () => {
  expect(getToolCallLabel("file_manager", { command: "delete", path: "/trash.jsx" }, false)).toBe("Deleting trash.jsx");
  expect(getToolCallLabel("file_manager", { command: "delete", path: "/trash.jsx" }, true)).toBe("Deleted trash.jsx");
});

test("getToolCallLabel: unknown tool returns raw tool name", () => {
  expect(getToolCallLabel("some_other_tool", { command: "run" }, false)).toBe("some_other_tool");
  expect(getToolCallLabel("some_other_tool", { command: "run" }, true)).toBe("some_other_tool");
});

test("getToolCallLabel: missing path falls back to 'file'", () => {
  expect(getToolCallLabel("str_replace_editor", { command: "create" }, false)).toBe("Creating file");
});

// ---------------------------------------------------------------------------
// ToolCallBadge rendering tests
// ---------------------------------------------------------------------------

test("ToolCallBadge: shows spinner and in-progress label when not yet done", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "call",
      }}
    />
  );

  expect(screen.getByText("Creating App.jsx")).toBeDefined();
  // Spinner is present (svg with animate-spin class)
  const spinner = document.querySelector(".animate-spin");
  expect(spinner).not.toBeNull();
  // Green dot should NOT be present
  const dot = document.querySelector(".bg-emerald-500");
  expect(dot).toBeNull();
});

test("ToolCallBadge: shows green dot and completed label when done", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "create", path: "/App.jsx" },
        state: "result",
        result: "File created: /App.jsx",
      }}
    />
  );

  expect(screen.getByText("Created App.jsx")).toBeDefined();
  const dot = document.querySelector(".bg-emerald-500");
  expect(dot).not.toBeNull();
  const spinner = document.querySelector(".animate-spin");
  expect(spinner).toBeNull();
});

test("ToolCallBadge: editing a file", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "str_replace_editor",
        args: { command: "str_replace", path: "/components/Button.tsx" },
        state: "call",
      }}
    />
  );

  expect(screen.getByText("Editing Button.tsx")).toBeDefined();
});

test("ToolCallBadge: file_manager rename in-progress", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "file_manager",
        args: { command: "rename", path: "/old.jsx", new_path: "/new.jsx" },
        state: "call",
      }}
    />
  );

  expect(screen.getByText("Renaming old.jsx")).toBeDefined();
});

test("ToolCallBadge: file_manager delete completed", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "file_manager",
        args: { command: "delete", path: "/unused.jsx" },
        state: "result",
        result: { success: true, message: "Deleted" },
      }}
    />
  );

  expect(screen.getByText("Deleted unused.jsx")).toBeDefined();
  const dot = document.querySelector(".bg-emerald-500");
  expect(dot).not.toBeNull();
});

test("ToolCallBadge: unknown tool shows raw tool name", () => {
  render(
    <ToolCallBadge
      toolInvocation={{
        toolName: "custom_tool",
        args: {},
        state: "call",
      }}
    />
  );

  expect(screen.getByText("custom_tool")).toBeDefined();
});
