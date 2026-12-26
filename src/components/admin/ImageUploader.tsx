"use client";

import { useCallback, useRef, useState } from "react";
import {
  Check,
  Image as ImageIcon,
  RotateCw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  aspectRatio?: "square" | "landscape" | "portrait" | "hero";
  className?: string;
  label?: string;
  hint?: string;
}

const ACCEPTED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_UPLOAD_DIMENSION = 1600;
const WEBP_QUALITY = 0.82;

const aspectRatios = {
  square: { width: 1, height: 1, label: "1:1" },
  landscape: { width: 16, height: 9, label: "16:9" },
  portrait: { width: 3, height: 4, label: "3:4" },
  hero: { width: 1920, height: 1080, label: "Hero (1920x1080)" },
};

async function compressImageToWebp(file: File): Promise<File> {
  if (file.type === "image/webp" && file.size <= 200 * 1024) {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("Could not decode image."));
      el.src = objectUrl;
    });

    const scale = Math.min(
      1,
      MAX_UPLOAD_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight)
    );
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;

    ctx.drawImage(img, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/webp", WEBP_QUALITY)
    );
    if (!blob || blob.type !== "image/webp" || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "image";
    return new File([blob], `${baseName}.webp`, { type: "image/webp" });
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function ImageUploader({
  value,
  onChange,
  aspectRatio = "landscape",
  className,
  label = "Upload Image",
  hint,
}: ImageUploaderProps) {
  const { toast } = useToast();
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(value || null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => {
      if (!ACCEPTED_MIME_TYPES.has(file.type)) {
        toast({
          title: "Unsupported image format",
          description: "Please choose a JPEG, PNG, or WebP image.",
          variant: "destructive",
        });
        return;
      }
      setUploadError("");
      setPendingFile(file);
      const reader = new FileReader();
      reader.onload = (e) => {
        setTempImage(e.target?.result as string);
        setZoom(1);
        setRotation(0);
        setIsEditorOpen(true);
      };
      reader.readAsDataURL(file);
    },
    [toast]
  );

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      const files = e.dataTransfer.files;
      if (files.length > 0) handleFile(files[0]);
    },
    [handleFile]
  );

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) handleFile(files[0]);
  };

  const handleSave = async () => {
    if (!pendingFile) return;
    setIsUploading(true);
    setUploadError("");
    try {
      const prepared = await compressImageToWebp(pendingFile);
      const fd = new FormData();
      fd.append("file", prepared);

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        credentials: "include",
        body: fd,
      });

      const body = (await res.json().catch(() => ({}))) as {
        data?: { url?: string };
        error?: { message?: string };
      };

      if (!res.ok || !body.data?.url) {
        const message =
          body.error?.message || "Image upload failed. Please try again.";
        setUploadError(message);
        toast({
          title: "Upload failed",
          description: message,
          variant: "destructive",
        });
        return;
      }

      setPreviewUrl(body.data.url);
      onChange(body.data.url);
      setPendingFile(null);
      setIsEditorOpen(false);
    } catch {
      const message = "Network error while uploading image.";
      setUploadError(message);
      toast({
        title: "Upload failed",
        description: message,
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setPendingFile(null);
    setUploadError("");
    onChange("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const ratio = aspectRatios[aspectRatio];
  const paddingBottom = (ratio.height / ratio.width) * 100;

  return (
    <>
      <div className={cn("space-y-2", className)}>
        {label && (
          <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
            {label}
          </label>
        )}

        {previewUrl ? (
          <div className="relative group">
            <div
              className="relative overflow-hidden rounded-lg border border-border bg-muted"
              style={{ paddingBottom: `${paddingBottom}%` }}
            >
              <img
                src={previewUrl}
                alt="Uploaded image"
                className="absolute inset-0 w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-background/80 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                >
                  Replace
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={handleRemove}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={cn(
              "relative cursor-pointer rounded-lg border-2 border-dashed transition-colors",
              isDragging
                ? "border-primary bg-primary/5"
                : "border-border hover:border-primary/50",
              "flex flex-col items-center justify-center text-center"
            )}
            style={{ paddingBottom: `${paddingBottom}%` }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
              <ImageIcon className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">
                {isDragging ? "Drop image here" : "Click to upload"}
              </p>
              <p className="text-xs text-muted-foreground">or drag and drop</p>
              <p className="text-xs text-muted-foreground mt-2">
                Recommended: {ratio.label} · JPEG, PNG, or WebP
              </p>
            </div>
          </div>
        )}

        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileInput}
          className="hidden"
        />
      </div>

      <Dialog open={isEditorOpen} onOpenChange={setIsEditorOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="font-display">Edit Image</DialogTitle>
          </DialogHeader>

          <div className="space-y-6">
            <div
              className="relative overflow-hidden rounded-lg border border-border bg-muted"
              style={{ paddingBottom: `${Math.min(paddingBottom, 60)}%` }}
            >
              {tempImage && (
                <img
                  src={tempImage}
                  alt="Preview"
                  className="absolute inset-0 w-full h-full object-contain transition-transform"
                  style={{ transform: `scale(${zoom}) rotate(${rotation}deg)` }}
                />
              )}
            </div>

            {uploadError && (
              <p role="alert" className="text-sm text-destructive">
                {uploadError}
              </p>
            )}

            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <ZoomOut className="h-4 w-4 text-muted-foreground" />
                <Slider
                  value={[zoom]}
                  onValueChange={([val]) => setZoom(val)}
                  min={0.5}
                  max={2}
                  step={0.1}
                  className="flex-1"
                />
                <ZoomIn className="h-4 w-4 text-muted-foreground" />
                <span className="text-sm text-muted-foreground w-12 text-right">
                  {Math.round(zoom * 100)}%
                </span>
              </div>

              <div className="flex items-center gap-4">
                <RotateCw className="h-4 w-4 text-muted-foreground" />
                <Slider
                  value={[rotation]}
                  onValueChange={([val]) => setRotation(val)}
                  min={0}
                  max={360}
                  step={1}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground w-12 text-right">
                  {rotation}°
                </span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsEditorOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSave}
              disabled={isUploading}
              className="gap-2"
            >
              <Check className="h-4 w-4" />
              {isUploading ? "Uploading..." : "Apply"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
