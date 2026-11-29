"use client";

import { useCallback, useRef, useState } from "react";
import { Check, Image as ImageIcon, RotateCw, X, ZoomIn, ZoomOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string) => void;
  aspectRatio?: "square" | "landscape" | "portrait" | "hero";
  className?: string;
  label?: string;
  hint?: string;
}

const aspectRatios = {
  square: { width: 1, height: 1, label: "1:1" },
  landscape: { width: 16, height: 9, label: "16:9" },
  portrait: { width: 3, height: 4, label: "3:4" },
  hero: { width: 1920, height: 1080, label: "Hero (1920x1080)" },
};

export function ImageUploader({
  value,
  onChange,
  aspectRatio = "landscape",
  className,
  label = "Upload Image",
  hint,
}: ImageUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(value || null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [tempImage, setTempImage] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = (file: File) => {
    if (!file.type.startsWith("image/")) return;
    setPendingFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      setTempImage(e.target?.result as string);
      setZoom(1);
      setRotation(0);
      setIsEditorOpen(true);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) handleFile(files[0]);
  }, []);

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) handleFile(files[0]);
  };

  const handleSave = async () => {
    if (!tempImage) return;
    setIsUploading(true);
    try {
      if (pendingFile) {
        const fd = new FormData();
        fd.append("file", pendingFile);
        const res = await fetch("/api/admin/upload", {
          method: "POST",
          credentials: "include",
          body: fd,
        });
        if (res.ok) {
          const body = (await res.json()) as { data?: { url?: string } };
          if (body.data?.url) {
            setPreviewUrl(body.data.url);
            onChange(body.data.url);
            setIsEditorOpen(false);
            return;
          }
        }
      }
      setPreviewUrl(tempImage);
      onChange(tempImage);
      setIsEditorOpen(false);
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = () => {
    setPreviewUrl(null);
    setPendingFile(null);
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
                <Button type="button" variant="destructive" size="sm" onClick={handleRemove}>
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
              isDragging ? "border-primary bg-primary/5" : "border-border hover:border-primary/50",
              "flex flex-col items-center justify-center text-center",
            )}
            style={{ paddingBottom: `${paddingBottom}%` }}
          >
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6">
              <ImageIcon className="h-10 w-10 text-muted-foreground mb-3" />
              <p className="text-sm font-medium text-foreground mb-1">
                {isDragging ? "Drop image here" : "Click to upload"}
              </p>
              <p className="text-xs text-muted-foreground">or drag and drop</p>
              <p className="text-xs text-muted-foreground mt-2">Recommended: {ratio.label}</p>
            </div>
          </div>
        )}

        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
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
                <span className="text-sm text-muted-foreground w-12 text-right">{rotation}°</span>
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setIsEditorOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={handleSave} disabled={isUploading} className="gap-2">
              <Check className="h-4 w-4" />
              {isUploading ? "Uploading..." : "Apply"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
