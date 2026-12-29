"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Italic,
  List,
  ListOrdered,
  Underline,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  normalizeNotesEditorDom,
  readNotesLengthFromEditor,
  serializeNotesEditorElement,
} from "@/lib/ramadan-notes-editor";
import {
  normalizeRamadanNotesValue,
  prepareNotesForEditorHtml,
} from "@/lib/ramadan-notes-html";
import { RAMADAN_NOTES_MAX_LENGTH } from "@/lib/ramadan-settings-types";

interface RamadanRichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  onLengthChange?: (length: number) => void;
  onFitChange?: (fits: boolean) => void;
  onRegisterSync?: (sync: () => string) => void;
  disabled?: boolean;
  rowCount: number;
  qrCount: number;
}

const INSERT_INPUT_TYPES = new Set([
  "insertText",
  "insertReplacementText",
  "insertLineBreak",
  "insertParagraph",
  "insertFromPaste",
  "insertFromDrop",
  "insertFromYank",
  "insertTranspose",
]);

function isDeletionInput(inputType: string) {
  return (
    inputType.startsWith("delete") ||
    inputType === "historyUndo" ||
    inputType === "historyRedo"
  );
}

function notesCapacityKey(notes: string, qrCount: number, rowCount: number) {
  return `${qrCount}:${rowCount}:${notes}`;
}

export function RamadanRichTextEditor({
  value,
  onChange,
  onLengthChange,
  onFitChange,
  onRegisterSync,
  disabled = false,
  rowCount,
  qrCount,
}: RamadanRichTextEditorProps) {
  const capacityKey = notesCapacityKey(value, qrCount, rowCount);
  const editorRef = useRef<HTMLDivElement>(null);
  const isFocusedRef = useRef(false);
  const skipExternalSyncRef = useRef(false);
  const lastFittingHtmlRef = useRef(value);
  const [displayLength, setDisplayLength] = useState(0);
  const [lineCount, setLineCount] = useState(0);
  const [maxLines, setMaxLines] = useState(0);
  const [fitsPdf, setFitsPdf] = useState(true);

  const updateLength = useCallback(
    (editor: HTMLElement) => {
      const length = readNotesLengthFromEditor(editor);
      setDisplayLength(length);
      onLengthChange?.(length);
      return length;
    },
    [onLengthChange],
  );

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    if (skipExternalSyncRef.current) {
      skipExternalSyncRef.current = false;
      updateLength(editor);
      return;
    }

    if (isFocusedRef.current) return;

    normalizeNotesEditorDom(editor);
    const currentNormalized = normalizeRamadanNotesValue(
      serializeNotesEditorElement(editor),
    );
    const storedNormalized = normalizeRamadanNotesValue(value);

    if (currentNormalized === storedNormalized) {
      updateLength(editor);
      return;
    }

    editor.innerHTML = prepareNotesForEditorHtml(value);
    updateLength(editor);
  }, [value, updateLength]);

  const syncValue = useCallback((): string => {
    const editor = editorRef.current;
    if (!editor) return value;

    normalizeNotesEditorDom(editor);
    const serialized = normalizeRamadanNotesValue(
      serializeNotesEditorElement(editor),
    );
    const plainLength = readNotesLengthFromEditor(editor);

    setDisplayLength(plainLength);
    onLengthChange?.(plainLength);

    if (plainLength > RAMADAN_NOTES_MAX_LENGTH) {
      const restored = lastFittingHtmlRef.current;
      editor.innerHTML = prepareNotesForEditorHtml(restored);
      const restoredLength = readNotesLengthFromEditor(editor);
      setDisplayLength(restoredLength);
      onLengthChange?.(restoredLength);
      skipExternalSyncRef.current = true;
      onChange(normalizeRamadanNotesValue(restored));
      return restored;
    }

    skipExternalSyncRef.current = true;
    onChange(serialized);
    return serialized;
  }, [onChange, onLengthChange, value]);

  useEffect(() => {
    const notes = value;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      void fetch("/api/ramadan/notes-capacity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          notes,
          qrCount,
          rowCount: Math.max(rowCount, 1),
        }),
        signal: controller.signal,
      })
        .then(async (response) => {
          const data = (await response.json()) as {
            fits?: boolean;
            lineCount?: number;
            maxLines?: number;
          };
          if (!response.ok) return;
          const fits = data.fits !== false;
          setFitsPdf(fits);
          setLineCount(data.lineCount ?? 0);
          setMaxLines(data.maxLines ?? 0);
          onFitChange?.(fits);
          if (fits) {
            lastFittingHtmlRef.current = notes;
            return;
          }

          const editor = editorRef.current;
          if (!editor) return;
          editor.innerHTML = prepareNotesForEditorHtml(
            lastFittingHtmlRef.current,
          );
          skipExternalSyncRef.current = true;
          onChange(normalizeRamadanNotesValue(lastFittingHtmlRef.current));
        })
        .catch(() => {
          // Keep the last known fit state if the capacity check is interrupted.
        });
    }, 180);

    return () => {
      controller.abort();
      window.clearTimeout(timeout);
    };
  }, [capacityKey, onChange, onFitChange, qrCount, rowCount, value]);

  useEffect(() => {
    onRegisterSync?.(syncValue);
  }, [onRegisterSync, syncValue]);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || disabled) return;

    updateLength(editor);

    const handleBeforeInput = (event: Event) => {
      const inputEvent = event as InputEvent;
      const plainLength = readNotesLengthFromEditor(editor);

      if (isDeletionInput(inputEvent.inputType)) return;
      if (!INSERT_INPUT_TYPES.has(inputEvent.inputType)) return;

      if (!fitsPdf || plainLength >= RAMADAN_NOTES_MAX_LENGTH) {
        event.preventDefault();
        return;
      }

      if (
        (inputEvent.inputType === "insertLineBreak" ||
          inputEvent.inputType === "insertParagraph") &&
        maxLines > 0 &&
        lineCount >= maxLines
      ) {
        event.preventDefault();
      }
    };

    const handlePaste = (event: ClipboardEvent) => {
      event.preventDefault();
      const pasted = event.clipboardData?.getData("text/plain") ?? "";
      if (!pasted) return;

      const remaining = RAMADAN_NOTES_MAX_LENGTH - readNotesLengthFromEditor(editor);
      if (remaining <= 0) return;

      document.execCommand("insertText", false, pasted.slice(0, remaining));
      syncValue();
    };

    editor.addEventListener("beforeinput", handleBeforeInput);
    editor.addEventListener("paste", handlePaste);

    return () => {
      editor.removeEventListener("beforeinput", handleBeforeInput);
      editor.removeEventListener("paste", handlePaste);
    };
  }, [disabled, fitsPdf, lineCount, maxLines, syncValue, updateLength]);

  function handleToolbarMouseDown(event: React.MouseEvent) {
    event.preventDefault();
  }

  function runCommand(command: string) {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(command);
    syncValue();
  }

  function runAlignCommand(align: "left" | "center" | "right") {
    if (disabled) return;
    editorRef.current?.focus();

    const command =
      align === "left"
        ? "justifyLeft"
        : align === "center"
          ? "justifyCenter"
          : "justifyRight";

    document.execCommand(command);
    syncValue();
  }

  const overLimit = displayLength > RAMADAN_NOTES_MAX_LENGTH || !fitsPdf;
  const atLimit =
    displayLength >= RAMADAN_NOTES_MAX_LENGTH ||
    (maxLines > 0 && lineCount >= maxLines);

  return (
    <div className="ramadan-rich-text-editor">
      <div className="ramadan-rich-text-toolbar">
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runCommand("bold")}
          aria-label="Bold"
        >
          <Bold className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runCommand("italic")}
          aria-label="Italic"
        >
          <Italic className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runCommand("underline")}
          aria-label="Underline"
        >
          <Underline className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runAlignCommand("left")}
          aria-label="Align left"
        >
          <AlignLeft className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runAlignCommand("center")}
          aria-label="Align center"
        >
          <AlignCenter className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runAlignCommand("right")}
          aria-label="Align right"
        >
          <AlignRight className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runCommand("insertUnorderedList")}
          aria-label="Bullet list"
        >
          <List className="h-4 w-4" />
        </Button>
        <Button
          type="button"
          size="icon"
          variant="outline"
          disabled={disabled}
          onMouseDown={handleToolbarMouseDown}
          onClick={() => runCommand("insertOrderedList")}
          aria-label="Numbered list"
        >
          <ListOrdered className="h-4 w-4" />
        </Button>
        <span
          className={cn(
            "ramadan-notes-counter",
            atLimit && "ramadan-notes-counter--limit",
          )}
        >
          {maxLines > 0
            ? `${lineCount} / ${maxLines} lines`
            : `${displayLength} / ${RAMADAN_NOTES_MAX_LENGTH}`}
        </span>
      </div>
      {overLimit ? (
        <p className="ramadan-notes-over-limit">
          This message is longer than the Ramadan PDF can print. Shorten the
          text or remove line breaks.
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">
          The editor stops when the printed timetable has no more room for notes.
        </p>
      )}
      <div
        ref={editorRef}
        className={cn(
          "ramadan-rich-text-content",
          disabled && "ramadan-rich-text-content--disabled",
          atLimit && "ramadan-rich-text-content--limit",
        )}
        contentEditable={!disabled}
        suppressContentEditableWarning
        onFocus={() => {
          isFocusedRef.current = true;
        }}
        onBlur={() => {
          isFocusedRef.current = false;
          syncValue();
        }}
        onInput={syncValue}
      />
    </div>
  );
}
