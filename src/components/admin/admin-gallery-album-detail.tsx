"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import { format, parseISO } from "date-fns";
import { ArrowLeft, Eye, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { GalleryUploadForm } from "@/components/admin/gallery-upload-form";
import { Lightbox } from "@/components/gallery/lightbox";
import { Button } from "@/components/ui/button";
import { ButtonLink } from "@/components/ui/button-link";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { SerializedGalleryItem } from "@/lib/gallery";

interface AlbumDetail {
  id: string;
  name: string;
  photoCount: number;
  items: SerializedGalleryItem[];
}

interface AdminGalleryAlbumDetailProps {
  albumId: string;
}

export function AdminGalleryAlbumDetail({ albumId }: AdminGalleryAlbumDetailProps) {
  const [album, setAlbum] = useState<AlbumDetail | null>(null);
  const [canDelete, setCanDelete] = useState(false);
  const [canManage, setCanManage] = useState(false);
  const [loading, setLoading] = useState(true);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);

  const loadAlbum = useCallback(async () => {
    setLoading(true);
    try {
      const [albumResponse, sessionResponse] = await Promise.all([
        fetch(`/api/gallery/albums/${albumId}`),
        fetch("/api/auth/session"),
      ]);

      if (albumResponse.ok) {
        const data = await albumResponse.json();
        setAlbum(data);
      } else {
        setAlbum(null);
      }

      if (sessionResponse.ok) {
        const session = await sessionResponse.json();
        setCanDelete(Boolean(session.canDeleteGallery));
        setCanManage(Boolean(session.canManageGallery));
      }
    } finally {
      setLoading(false);
    }
  }, [albumId]);

  useEffect(() => {
    loadAlbum();
  }, [loadAlbum]);

  async function handleDeleteImage(id: string) {
    if (!canDelete) {
      toast.error("You do not have permission to delete images");
      return;
    }

    if (!confirm("Delete this image?")) return;

    const response = await fetch(`/api/gallery/${id}`, { method: "DELETE" });

    if (response.ok) {
      toast.success("Image deleted");
      setPreviewIndex(null);
      setAlbum((current) =>
        current
          ? {
              ...current,
              photoCount: Math.max(0, current.photoCount - 1),
              items: current.items.filter((item) => item.id !== id),
            }
          : current
      );
    } else {
      const data = await response.json();
      toast.error(data.error || "Failed to delete image");
    }
  }

  function handleUploadSuccess(items: SerializedGalleryItem[]) {
    setUploadOpen(false);
    setAlbum((current) =>
      current
        ? {
            ...current,
            photoCount: current.photoCount + items.length,
            items: [...items, ...current.items],
          }
        : current
    );
  }

  async function handlePublishedChange(id: string, published: boolean) {
    const response = await fetch(`/api/gallery/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ published }),
    });

    if (!response.ok) {
      const data = await response.json();
      toast.error(data.error || "Failed to update image status");
      return;
    }

    const updated = await response.json();
    setAlbum((current) =>
      current
        ? {
            ...current,
            items: current.items.map((item) => (item.id === id ? updated : item)),
          }
        : current,
    );
    toast.success(published ? "Image published" : "Image hidden");
  }

  const goToPrevious = useCallback(() => {
    if (!album || previewIndex === null) return;
    setPreviewIndex(
      previewIndex === 0 ? album.items.length - 1 : previewIndex - 1
    );
  }, [album, previewIndex]);

  const goToNext = useCallback(() => {
    if (!album || previewIndex === null) return;
    setPreviewIndex(
      previewIndex === album.items.length - 1 ? 0 : previewIndex + 1
    );
  }, [album, previewIndex]);

  useEffect(() => {
    if (previewIndex === null) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "ArrowLeft") goToPrevious();
      if (event.key === "ArrowRight") goToNext();
      if (event.key === "Escape") setPreviewIndex(null);
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [previewIndex, goToPrevious, goToNext]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-gold" />
      </div>
    );
  }

  if (!album) {
    return (
      <div>
        <ButtonLink href="/admin/gallery" variant="ghost" className="mb-6">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to albums
        </ButtonLink>
        <p className="text-muted-foreground">Album not found.</p>
      </div>
    );
  }

  return (
    <div>
      <ButtonLink href="/admin/gallery" variant="ghost" className="mb-6">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to albums
      </ButtonLink>

      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-3xl font-semibold">{album.name}</h1>
          <p className="mt-2 text-muted-foreground">
            {album.photoCount} photo{album.photoCount === 1 ? "" : "s"}
          </p>
        </div>
        {canManage && (
          <Button type="button" className="btn-gold" onClick={() => setUploadOpen(true)}>
            <Plus className="mr-2 h-4 w-4" />
            Upload Images
          </Button>
        )}
      </div>

      {album.items.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border p-10 text-center">
          <p className="text-muted-foreground">
            No photos yet.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Photo</TableHead>
                <TableHead className="admin-table-col-hide-md">Date</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="admin-table-col-actions text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {album.items.map((item, index) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <button
                      type="button"
                      className="relative block h-14 w-14 overflow-hidden rounded-md border border-border"
                      onClick={() => setPreviewIndex(index)}
                      aria-label="View image"
                    >
                      <Image
                        src={item.imageUrl}
                        alt="Gallery image"
                        fill
                        className="object-cover"
                        sizes="56px"
                      />
                    </button>
                  </TableCell>
                  <TableCell className="admin-table-col-hide-md">
                    {format(parseISO(item.createdAt), "d MMM yyyy")}
                  </TableCell>
                  <TableCell>
                    {canManage ? (
                      <div className="flex items-center gap-3">
                        <Switch
                          checked={item.published}
                          className="role-status-switch"
                          onCheckedChange={(checked) =>
                            handlePublishedChange(item.id, Boolean(checked))
                          }
                          aria-label={`${item.published ? "Published" : "Hidden"} image`}
                        />
                        <span
                          className={
                            item.published
                              ? "admin-table-status-label text-emerald"
                              : "admin-table-status-label text-muted-foreground"
                          }
                        >
                          {item.published ? "Published" : "Hidden"}
                        </span>
                      </div>
                    ) : (
                      <span
                        className={
                          item.published
                            ? "admin-table-status-label text-emerald"
                            : "admin-table-status-label text-muted-foreground"
                        }
                      >
                        {item.published ? "Published" : "Hidden"}
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="admin-table-col-actions text-right">
                    <div className="admin-table-action-group">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => setPreviewIndex(index)}
                        aria-label="View image"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {canDelete && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteImage(item.id)}
                          aria-label="Delete image"
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Dialog open={uploadOpen} onOpenChange={setUploadOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-heading">
              Upload to {album.name}
            </DialogTitle>
          </DialogHeader>
          <GalleryUploadForm
            albumId={album.id}
            onSuccess={handleUploadSuccess}
            onCancel={() => setUploadOpen(false)}
          />
        </DialogContent>
      </Dialog>

      {previewIndex !== null && album.items.length > 0 && (
        <Lightbox
          items={album.items}
          index={previewIndex}
          onClose={() => setPreviewIndex(null)}
          onPrevious={goToPrevious}
          onNext={goToNext}
          onSelectIndex={setPreviewIndex}
        />
      )}
    </div>
  );
}
