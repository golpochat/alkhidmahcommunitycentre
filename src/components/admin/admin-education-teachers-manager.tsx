"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Loader2, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { ImageUpload } from "@/components/admin/image-upload";
import { Badge } from "@/components/ui/badge";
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
import type { EducationPageContent } from "@/lib/education-content-types";
import type { EducationTeacher } from "@/types";

function createTeacher(): EducationTeacher {
  return {
    id: `teacher-${Date.now()}`,
    name: "",
    role: "",
    bio: "",
    imageUrl: "",
    published: false,
  };
}

function validateTeacher(teacher: EducationTeacher) {
  const name = teacher.name.trim();
  const role = teacher.role.trim();
  if (name.length < 2 || name.length > 80) {
    return "Name must be between 2 and 80 characters";
  }
  if (role.length < 2 || role.length > 80) {
    return "Role must be between 2 and 80 characters";
  }
  if (teacher.bio.trim().length > 500) {
    return "Bio must be 500 characters or fewer";
  }
  return null;
}

export function AdminEducationTeachersManager() {
  const [content, setContent] = useState<EducationPageContent | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<EducationTeacher>(createTeacher());

  useEffect(() => {
    async function loadContent() {
      setLoading(true);
      try {
        const response = await fetch("/api/admin/education/teachers");
        if (!response.ok) {
          throw new Error("Failed to load teachers");
        }
        const data = await response.json();
        setContent(data);
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Failed to load teachers");
      } finally {
        setLoading(false);
      }
    }

    void loadContent();
  }, []);

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!content) return;

    for (const teacher of content.teachers) {
      const error = validateTeacher(teacher);
      if (error) {
        toast.error(error);
        return;
      }
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/education/teachers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(content),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Failed to save teachers");
      }
      setContent(data);
      toast.success("Teachers section updated");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  function openCreateDialog() {
    if (!content) return;
    if (content.teachers.length >= 24) {
      toast.error("You can add up to 24 teachers");
      return;
    }
    setDialogMode("create");
    setEditingId(null);
    setDraft(createTeacher());
    setDialogOpen(true);
  }

  function openEditDialog(teacher: EducationTeacher) {
    setDialogMode("edit");
    setEditingId(teacher.id);
    setDraft({ ...teacher });
    setDialogOpen(true);
  }

  function handleSaveTeacher(event: React.FormEvent) {
    event.preventDefault();
    if (!content) return;

    const nextTeacher = {
      ...draft,
      name: draft.name.trim(),
      role: draft.role.trim(),
      bio: draft.bio.trim(),
      imageUrl: draft.imageUrl.trim(),
    };
    const error = validateTeacher(nextTeacher);
    if (error) {
      toast.error(error);
      return;
    }

    if (dialogMode === "create") {
      setContent({ ...content, teachers: [...content.teachers, nextTeacher] });
    } else {
      setContent({
        ...content,
        teachers: content.teachers.map((item) =>
          item.id === editingId ? nextTeacher : item,
        ),
      });
    }
    setDialogOpen(false);
  }

  function handleDeleteTeacher(teacher: EducationTeacher) {
    if (!content) return;
    if (!confirm(`Delete "${teacher.name || "this teacher"}"?`)) return;
    setContent({
      ...content,
      teachers: content.teachers.filter((item) => item.id !== teacher.id),
    });
  }

  function handlePublishedChange(id: string, published: boolean) {
    if (!content) return;
    setContent({
      ...content,
      teachers: content.teachers.map((item) =>
        item.id === id ? { ...item, published } : item,
      ),
    });
  }

  if (loading || !content) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  const publishedTeacherCount = content.teachers.filter((teacher) => teacher.published).length;

  return (
    <div className="admin-about-manager">
    <form onSubmit={handleSave}>
      <Card className="mb-8">
        <CardHeader>
          <CardTitle className="font-heading text-lg">Our Teachers</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-muted-foreground">Show on Education page</p>
            <Switch
              checked={content.teachersVisible}
              onCheckedChange={(checked) =>
                setContent({ ...content, teachersVisible: Boolean(checked) })
              }
              aria-label="Publish teachers section"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={
                content.teachersVisible
                  ? "border-emerald text-emerald"
                  : "border-muted-foreground text-muted-foreground"
              }
            >
              Section {content.teachersVisible ? "Published" : "Unpublished"}
            </Badge>
            <span className="text-sm text-muted-foreground">
              {publishedTeacherCount} of {content.teachers.length} teachers visible
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold">Teachers</h2>
        <Button type="button" variant="outline" size="sm" onClick={openCreateDialog}>
          <Plus className="mr-2 h-4 w-4" />
          Add teacher
        </Button>
      </div>

      <div className="admin-table-wrap mb-8">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Photo</TableHead>
              <TableHead>Name</TableHead>
              <TableHead className="admin-table-col-hide-md">Role</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="admin-table-col-actions text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {content.teachers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="py-10 text-center text-muted-foreground">
                  No teachers yet.
                </TableCell>
              </TableRow>
            ) : (
              content.teachers.map((teacher) => (
                <TableRow key={teacher.id}>
                  <TableCell>
                    {teacher.imageUrl ? (
                      <div className="relative h-14 w-14 overflow-hidden rounded-full border border-border">
                        <Image
                          src={teacher.imageUrl}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      </div>
                    ) : (
                      <div className="flex h-14 w-14 items-center justify-center rounded-full border border-border text-xs text-muted-foreground">
                        —
                      </div>
                    )}
                  </TableCell>
                  <TableCell className="admin-table-title-cell">{teacher.name}</TableCell>
                  <TableCell className="admin-table-col-hide-md">{teacher.role}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <Switch
                        checked={teacher.published}
                        className="role-status-switch"
                        onCheckedChange={(checked) =>
                          handlePublishedChange(teacher.id, Boolean(checked))
                        }
                        aria-label={`${teacher.published ? "Hide" : "Show"} ${teacher.name || "teacher"}`}
                      />
                      <span
                        className={
                          teacher.published
                            ? "admin-table-status-label text-emerald"
                            : "admin-table-status-label text-muted-foreground"
                        }
                      >
                        {teacher.published ? "Published" : "Hidden"}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="admin-table-col-actions text-right">
                    <div className="admin-table-action-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(teacher)}
                        aria-label={`Edit ${teacher.name || "teacher"}`}
                      >
                        <Pencil className="h-4 w-4 text-gold" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteTeacher(teacher)}
                        aria-label={`Delete ${teacher.name || "teacher"}`}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Button type="submit" className="btn-gold" disabled={saving}>
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        Save Teachers
      </Button>
    </form>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          <form onSubmit={handleSaveTeacher}>
            <DialogHeader>
              <DialogTitle className="font-heading">
                {dialogMode === "create" ? "Add teacher" : "Edit teacher"}
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <ImageUpload
                value={draft.imageUrl}
                onChange={(imageUrl) => setDraft((current) => ({ ...current, imageUrl }))}
                folder="education"
                label="Photo"
                previewAlt={draft.name || "Teacher"}
                variant="square"
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="teacher-name">Name</Label>
                  <Input
                    id="teacher-name"
                    value={draft.name}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, name: event.target.value }))
                    }
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="teacher-role">Role</Label>
                  <Input
                    id="teacher-role"
                    value={draft.role}
                    onChange={(event) =>
                      setDraft((current) => ({ ...current, role: event.target.value }))
                    }
                    required
                    minLength={2}
                    maxLength={80}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="teacher-bio">Bio</Label>
                <Textarea
                  id="teacher-bio"
                  value={draft.bio}
                  onChange={(event) =>
                    setDraft((current) => ({ ...current, bio: event.target.value }))
                  }
                  maxLength={500}
                  rows={4}
                />
              </div>
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="teacher-published">Show on site</Label>
                <Switch
                  id="teacher-published"
                  checked={draft.published}
                  onCheckedChange={(checked) =>
                    setDraft((current) => ({ ...current, published: Boolean(checked) }))
                  }
                />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" className="btn-gold">
                {dialogMode === "create" ? "Add teacher" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
