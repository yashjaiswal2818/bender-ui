"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { Check, Download, ImageUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { ImageCropper, cropToBlob, type CropArea, type CropInfo } from "./image-cropper";

// Photo from Unsplash (free under the Unsplash License): the red cabins of Lofoten, Norway.
const PHOTO = "https://images.unsplash.com/photo-1527004013197-933c4bb611b3?auto=format&fit=crop&w=1600&h=1067&q=80";

const PRESETS = [
  { id: "avatar", label: "Avatar", aspect: 1, round: true },
  { id: "portrait", label: "Portrait", aspect: 4 / 5, round: false },
  { id: "wide", label: "Wide", aspect: 16 / 9, round: false },
  { id: "banner", label: "Banner", aspect: 3, round: false },
] as const;

type Saved = { url: string; width: number; height: number; type: string; bytes: number; round: boolean };

/** A live preview that needs no canvas: the same picture, scaled and offset to match the crop. */
function Live({ src, area, info, width, round }: { src: string; area: CropArea; info: CropInfo; width: number; round: boolean }) {
  const k = width / area.width;
  const height = area.height * k;
  return (
    <div
      className={cn("shrink-0 bg-zinc-800 ring-1 ring-white/10", round ? "rounded-full" : "rounded-lg")}
      style={{
        width,
        height,
        backgroundImage: `url(${src})`,
        backgroundSize: `${info.naturalWidth * k}px ${info.naturalHeight * k}px`,
        backgroundPosition: `${-area.x * k}px ${-area.y * k}px`,
        backgroundRepeat: "no-repeat",
      }}
    />
  );
}

export default function ImageCropperDemo() {
  const [src, setSrc] = useState(PHOTO);
  const [presetId, setPresetId] = useState<(typeof PRESETS)[number]["id"]>("avatar");
  const [crop, setCrop] = useState<{ area: CropArea; info: CropInfo } | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<Saved | null>(null);
  const [error, setError] = useState<string | null>(null);
  const objectUrl = useRef<string | null>(null);
  const savedUrl = useRef<string | null>(null);
  const preset = PRESETS.find((p) => p.id === presetId) ?? PRESETS[0];

  useEffect(
    () => () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
    },
    [],
  );

  const choose = (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    objectUrl.current = URL.createObjectURL(file);
    setSrc(objectUrl.current);
    setSaved(null);
    setError(null);
  };

  const save = async () => {
    if (!crop) return;
    setSaving(true);
    setError(null);
    try {
            const blob = await cropToBlob(src, crop.area, { width: Math.min(crop.area.width, preset.round ? 512 : 1280), type: "image/webp", quality: 0.9, round: preset.round });
      if (savedUrl.current) URL.revokeObjectURL(savedUrl.current);
      savedUrl.current = URL.createObjectURL(blob);
      const bitmap = await createImageBitmap(blob);
      setSaved({ url: savedUrl.current, width: bitmap.width, height: bitmap.height, type: blob.type, bytes: blob.size, round: preset.round });
      bitmap.close();
    } catch {
      setError("This image does not allow exporting. Pick one from your device.");
    } finally {
      setSaving(false);
    }
  };

  const kb = (n: number) => (n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1000))} KB`);

  return (
    <div className="dark flex w-full items-center justify-center px-4 py-10">
      <div className="flex w-full max-w-[800px] flex-col gap-6 rounded-[26px] bg-[#0d0d10] p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.05),0_0_0_1px_rgba(255,255,255,0.07),0_30px_80px_-24px_rgba(0,0,0,0.85)] md:flex-row md:p-6">
        <div className="min-w-0 md:flex-[1.55]">
          <ImageCropper
            src={src}
            aspect={preset.aspect}
            shape={preset.round ? "round" : "rect"}
            height={330}
            label="Crop your photo"
            onChange={(area, info) => {
              setCrop({ area, info });
              setSaved(null);
            }}
          />
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div>
            <p className="text-[12px] font-medium text-zinc-500">Profile photo</p>
            <p className="mt-0.5 font-display text-[22px] font-semibold leading-tight tracking-[-0.03em] text-zinc-50">Crop it once, use it everywhere</p>
          </div>

          <div role="radiogroup" aria-label="Crop shape" className="relative flex flex-wrap gap-0.5 rounded-2xl bg-white/[0.04] p-1 ring-1 ring-white/[0.06]">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                role="radio"
                aria-checked={p.id === presetId}
                onClick={() => (setPresetId(p.id), setSaved(null))}
                className={cn(
                  "relative rounded-xl px-3 py-1.5 text-[12.5px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-indigo-400/80",
                  p.id === presetId ? "text-zinc-50" : "text-zinc-400 hover:text-zinc-200",
                )}
              >
                {p.id === presetId ? (
                  <motion.span layoutId="crop-preset" className="absolute inset-0 rounded-xl bg-white/[0.1]" transition={{ type: "spring", stiffness: 500, damping: 38 }} />
                ) : null}
                <span className="relative">{p.label}</span>
              </button>
            ))}
          </div>

          <div className="flex min-h-[112px] flex-1 items-center rounded-2xl bg-white/[0.03] p-4 ring-1 ring-white/[0.06]">
            {crop ? (
              preset.round ? (
                <div className="flex items-end gap-4">
                  <Live src={src} {...crop} width={88} round />
                  <Live src={src} {...crop} width={48} round />
                  <Live src={src} {...crop} width={28} round />
                </div>
              ) : (
                <Live src={src} {...crop} width={preset.aspect >= 2 ? 232 : preset.aspect > 1 ? 200 : 112} round={false} />
              )
            ) : (
              <span className="text-[12.5px] text-zinc-500">Loading the photo…</span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={save}
              disabled={!crop || saving}
              className="inline-flex h-9 items-center gap-2 rounded-full bg-zinc-50 px-4 text-[13px] font-semibold text-zinc-900 outline-none transition-transform hover:bg-white focus-visible:ring-2 focus-visible:ring-indigo-400/80 active:scale-[0.97] disabled:opacity-50"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : saved ? <Check className="h-4 w-4" /> : null}
              {saving ? "Saving…" : saved ? "Saved" : "Save crop"}
            </button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[13px] font-medium text-zinc-300 ring-1 ring-white/10 transition-colors hover:bg-white/[0.05] focus-within:ring-2 focus-within:ring-indigo-400/80">
              <ImageUp className="h-4 w-4" />
              Use my own photo
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => choose(e.target.files?.[0])} />
            </label>
          </div>

          <div className="min-h-[44px] text-[12.5px]" aria-live="polite">
            {error ? <p className="text-red-300">{error}</p> : null}
            {saved ? (
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={saved.url} alt="Your saved crop" className={cn("h-11 w-11 shrink-0 object-cover ring-1 ring-white/10", saved.round ? "rounded-full" : "rounded-md")} />
                <p className="min-w-0 flex-1 leading-snug text-zinc-400">
                  <span className="tabular-nums text-zinc-200">
                    {saved.width} × {saved.height}
                  </span>{" "}
                  · {saved.type.replace("image/", "").toUpperCase()} · {kb(saved.bytes)}
                </p>
                <a
                  href={saved.url}
                  download="photo.webp"
                  aria-label="Download the cropped photo"
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-zinc-400 outline-none transition-colors hover:bg-white/[0.08] hover:text-zinc-100 focus-visible:ring-2 focus-visible:ring-indigo-400/80"
                >
                  <Download className="h-4 w-4" />
                </a>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
