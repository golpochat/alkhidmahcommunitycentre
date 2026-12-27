"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUpload } from "@/components/admin/image-upload";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import {
  ABOUT_VALUE_ICON_KEYS,
  type AboutPageContent,
  type AboutValue,
  type AboutValueIconKey,
} from "@/lib/about-content-types";
import { ABOUT_VALUE_ICON_MAP } from "@/lib/about-value-icons";

const ICON_LABELS: Record<AboutValueIconKey, string> = {
  book: "Book",
  heart: "Heart",
  users: "Users",
  award: "Award",
};

type AboutStorySection = "mission" | "history";

interface AboutStoryDraft {
  section: AboutStorySection;
  title: string;
  description: string;
  imageUrl: string;
  establishedDate: string;
}

function createValue(): AboutValue {
  return {
    id: `value-${Date.now()}`,
    icon: "book",
    logoUrl: "",
    title: "",
    description: "",
  };
}

function validateStory(content: AboutPageContent) {
  if (content.missionTitle.trim().length < 2 || content.missionTitle.trim().length > 80) {
    return "Mission title must be between 2 and 80 characters";
  }
  if (
    content.missionDescription.trim().length < 10 ||
    content.missionDescription.trim().length > 4000
  ) {
    return "Mission description must be between 10 and 4000 characters";
  }
  if (content.historyTitle.trim().length < 2 || content.historyTitle.trim().length > 80) {
    return "History title must be between 2 and 80 characters";
  }
  if (
    content.historyDescription.trim().length < 10 ||
    content.historyDescription.trim().length > 4000
  ) {
    return "History description must be between 10 and 4000 characters";
  }
  if (
    content.establishedDate.trim().length < 2 ||
    content.establishedDate.trim().length > 40
  ) {
    return "Established date must be between 2 and 40 characters";
  }
  return null;
}

function validateStoryDraft(draft: AboutStoryDraft) {
  if (draft.title.trim().length < 2 || draft.title.trim().length > 80) {
    return "Title must be between 2 and 80 characters";
  }
  if (draft.description.trim().length < 10 || draft.description.trim().length > 4000) {
    return "Description must be between 10 and 4000 characters";
  }
  if (
    draft.section === "history" &&
    (draft.establishedDate.trim().length < 2 || draft.establishedDate.trim().length > 40)
  ) {
    return "Established date must be between 2 and 40 characters";
  }
  return null;
}

function validateValue(value: AboutValue) {
  const title = value.title.trim();
  const description = value.description.trim();
  if (title.length < 2 || title.length > 80) {
    return "Title must be between 2 and 80 characters";
  }
  if (description.length < 10 || description.length > 500) {
    return "Description must be between 10 and 500 characters";
  }
  return null;
}

function storyRows(content: AboutPageContent) {
  return [
    {
      section: "mission" as const,
      label: "Mission",
      title: content.missionTitle,
      description: content.missionDescription,
      imageUrl: content.missionImageUrl,
    },
    {
      section: "history" as const,
      label: "History",
      title: content.historyTitle,
      description: content.historyDescription,
      imageUrl: content.historyImageUrl,
    },
  ];
}

export function AdminAboutManager() {
  const [content, setContent] = useState<AboutPageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<AboutValue>(createValue());
  const [storyDialogOpen, setStoryDialogOpen] = useState(false);
  const [storyDraft, setStoryDraft] = useState<AboutStoryDraft | null>(null);

  useEffect(() => {
    async function loadContent() {
      setLoading(true);
      try {
        const response = await fetch("/api/admin/about");
        if (!response.ok) {
          throw new Error("Failed to load about page content");
        }
        const data = await response.json();
        setContent(data);
      } catch (error) {
        toast.error(
          error instanceof Error ? error.message : "Failed to load about content",
        );
      } finally {
        setLoading(false);
      }
    }

    void loadContent();
  }, []);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!content) return;

    const storyError = validateStory(content);
    if (storyError) {
      toast.error(storyError);
      return;
    }

    for (const value of content.values) {
      const error = validateValue(value);
      if (error) {
        toast.error(error);
        return;
      }
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/about", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save about content");
      }
      setContent(data);
      toast.success("About page updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  function openStoryDialog(section: AboutStorySection) {
    if (!content) return;
    setStoryDraft({
      section,
      title: section === "mission" ? content.missionTitle : content.historyTitle,
      description:
        section === "mission"
          ? content.missionDescription
          : content.historyDescription,
      imageUrl:
        section === "mission" ? content.missionImageUrl : content.historyImageUrl,
      establishedDate: content.establishedDate,
    });
    setStoryDialogOpen(true);
  }

  function handleSaveStory(event: React.FormEvent) {
    event.preventDefault();
    if (!content || !storyDraft) return;

    const error = validateStoryDraft(storyDraft);
    if (error) {
      toast.error(error);
      return;
    }

    if (storyDraft.section === "mission") {
      setContent({
        ...content,
        missionTitle: storyDraft.title.trim(),
        missionDescription: storyDraft.description.trim(),
        missionImageUrl: storyDraft.imageUrl.trim(),
      });
    } else {
      setContent({
        ...content,
        historyTitle: storyDraft.title.trim(),
        historyDescription: storyDraft.description.trim(),
        historyImageUrl: storyDraft.imageUrl.trim(),
        establishedDate: storyDraft.establishedDate.trim(),
      });
    }
    setStoryDialogOpen(false);
  }

  function openCreateDialog() {
    if (!content) return;
    if (content.values.length >= 12) {
      toast.error("You can add up to 12 values");
      return;
    }
    setDialogMode("create");
    setEditingId(null);
    setDraft(createValue());
    setDialogOpen(true);
  }

  function openEditDialog(value: AboutValue) {
    setDialogMode("edit");
    setEditingId(value.id);
    setDraft({ ...value });
    setDialogOpen(true);
  }

  function handleSaveValue(event: React.FormEvent) {
    event.preventDefault();
    if (!content) return;

    const nextValue = {
      ...draft,
      title: draft.title.trim(),
      description: draft.description.trim(),
      logoUrl: draft.logoUrl.trim(),
    };
    const error = validateValue(nextValue);
    if (error) {
      toast.error(error);
      return;
    }

    if (dialogMode === "create") {
      setContent({ ...content, values: [...content.values, nextValue] });
    } else {
      setContent({
        ...content,
        values: content.values.map((item) =>
          item.id === editingId ? nextValue : item,
        ),
      });
    }
    setDialogOpen(false);
  }

  function handleDeleteValue(value: AboutValue) {
    if (!content) return;
    if (content.values.length <= 1) {
      toast.error("Keep at least one value");
      return;
    }
    if (!confirm(`Delete "${value.title}"?`)) return;
    setContent({
      ...content,
      values: content.values.filter((item) => item.id !== value.id),
    });
  }

  if (loading || !content) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const DraftIcon = ABOUT_VALUE_ICON_MAP[draft.icon];

  return (
    <div className="admin-about-manager">
      <form onSubmit={handleSave}>
        <h1 className="sr-only">About Page</h1>

        <div className="mb-6">
          <h2 className="font-heading text-lg font-semibold">Mission & History</h2>
        </div>

        <div className="admin-table-wrap mb-8">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Image</TableHead>
                <TableHead>Section</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="admin-table-col-hide-md">Description</TableHead>
                <TableHead className="admin-table-col-actions text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {storyRows(content).map((row) => (
                <TableRow key={row.section}>
                  <TableCell>
                    {row.imageUrl ? (
                      <div className="relative h-12 w-20 overflow-hidden rounded-md border border-border">
                        <Image
                          src={row.imageUrl}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="80px"
                        />
                      </div>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </TableCell>
                  <TableCell>{row.label}</TableCell>
                  <TableCell className="admin-table-title-cell">{row.title}</TableCell>
                  <TableCell className="admin-table-col-hide-md admin-table-schedule-cell">
                    {row.description}
                  </TableCell>
                  <TableCell className="admin-table-col-actions text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openStoryDialog(row.section)}
                      aria-label={`Edit ${row.label}`}
                    >
                      <Pencil className="h-4 w-4 text-gold" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="font-heading text-lg">Our Values</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">Show on About page</p>
              <Switch
                checked={content.valuesVisible}
                onCheckedChange={(checked) =>
                  setContent({ ...content, valuesVisible: Boolean(checked) })
                }
              />
            </CardContent>
          </Card>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">Values</h2>
          <Button type="button" variant="outline" size="sm" onClick={openCreateDialog}>
            <Plus className="mr-2 h-4 w-4" />
            Add value
          </Button>
        </div>

        <div className="admin-table-wrap mb-8">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Logo</TableHead>
                <TableHead>Title</TableHead>
                <TableHead className="admin-table-col-hide-md">Description</TableHead>
                <TableHead className="admin-table-col-actions text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {content.values.map((value) => {
                const Icon = ABOUT_VALUE_ICON_MAP[value.icon];
                return (
                  <TableRow key={value.id}>
                    <TableCell>
                      <div className="about-value-icon-box mb-0">
                        {value.logoUrl ? (
                          <Image
                            src={value.logoUrl}
                            alt=""
                            fill
                            className="about-value-logo"
                            sizes="64px"
                          />
                        ) : (
                          <Icon className="about-value-fallback-icon" />
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="admin-table-title-cell">{value.title}</TableCell>
                    <TableCell className="admin-table-col-hide-md admin-table-schedule-cell">
                      {value.description}
                    </TableCell>
                    <TableCell className="admin-table-col-actions text-right">
                      <div className="admin-table-action-group">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditDialog(value)}
                          aria-label={`Edit ${value.title}`}
                        >
                          <Pencil className="h-4 w-4 text-gold" />
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          disabled={content.values.length <= 1}
                          onClick={() => handleDeleteValue(value)}
                          aria-label={`Delete ${value.title}`}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>

        <Button type="submit" className="btn-gold" disabled={saving}>
          {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          Save About Page
        </Button>
      </form>

      <Dialog open={storyDialogOpen} onOpenChange={setStoryDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          {storyDraft ? (
            <form onSubmit={handleSaveStory}>
              <DialogHeader>
                <DialogTitle className="font-heading">
                  Edit {storyDraft.section === "mission" ? "Mission" : "History"}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="story-title">Title</Label>
                  <Input
                    id="story-title"
                    value={storyDraft.title}
                    onChange={(event) =>
                      setStoryDraft((current) =>
                        current ? { ...current, title: event.target.value } : current,
                      )
                    }
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>
                {storyDraft.section === "history" ? (
                  <div className="space-y-2">
                    <Label htmlFor="story-established-date">Established date</Label>
                    <Input
                      id="story-established-date"
                      value={storyDraft.establishedDate}
                      onChange={(event) =>
                        setStoryDraft((current) =>
                          current
                            ? { ...current, establishedDate: event.target.value }
                            : current,
                        )
                      }
                      required
                      minLength={2}
                      maxLength={40}
                    />
                  </div>
                ) : null}
                <div className="space-y-2">
                  <Label htmlFor="story-description">Description</Label>
                  <Textarea
                    id="story-description"
                    value={storyDraft.description}
                    onChange={(event) =>
                      setStoryDraft((current) =>
                        current
                          ? { ...current, description: event.target.value }
                          : current,
                      )
                    }
                    required
                    minLength={10}
                    maxLength={4000}
                    rows={8}
                  />
                </div>
                <ImageUpload
                  value={storyDraft.imageUrl}
                  onChange={(imageUrl) =>
                    setStoryDraft((current) =>
                      current ? { ...current, imageUrl } : current,
                    )
                  }
                  folder="about"
                  label="Image"
                  previewAlt={storyDraft.title || "Section image"}
                />
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setStoryDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-gold">
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <form onSubmit={handleSaveValue}>
            <DialogHeader>
              <DialogTitle className="font-heading">
                {dialogMode === "create" ? "Add value" : "Edit value"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <ImageUpload
                value={draft.logoUrl}
                onChange={(logoUrl) => setDraft((current) => ({ ...current, logoUrl }))}
                folder="about"
                label="Logo"
                previewAlt={draft.title || "Value logo"}
                variant="icon"
              />
              {!draft.logoUrl.trim() ? (
                <div className="space-y-2">
                  <Label htmlFor="value-icon">Icon</Label>
                  <Select
                    value={draft.icon}
                    onValueChange={(icon) =>
                      setDraft((current) => ({
                        ...current,
                        icon: icon as AboutValueIconKey,
                      }))
                    }
                  >
                    <SelectTrigger id="value-icon" className="w-full">
                      <SelectValue>
                        <span className="flex items-center gap-2">
                          <DraftIcon className="h-4 w-4 text-gold" />
                          {ICON_LABELS[draft.icon]}
                        </span>
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {ABOUT_VALUE_ICON_KEYS.map((icon) => {
                        const Icon = ABOUT_VALUE_ICON_MAP[icon];
                        return (
                          <SelectItem key={icon} value={icon}>
                            <span className="flex items-center gap-2">
                              <Icon className="h-4 w-4 text-gold" />
                              {ICON_LABELS[icon]}
                            </span>
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              ) : null}
              <div className="space-y-2">
                <Label htmlFor="value-title">Title</Label>
                <Input
                  id="value-title"
                  value={draft.title}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, title: event.target.value }))
                  }
                  required
                  minLength={2}
                  maxLength={80}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="value-description">Description</Label>
                <Textarea
                  id="value-description"
                  value={draft.description}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  required
                  minLength={10}
                  maxLength={500}
                  rows={4}
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="btn-gold">
                {dialogMode === "create" ? "Add value" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
