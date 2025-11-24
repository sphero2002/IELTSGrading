"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { X, Upload, Image as ImageIcon } from "lucide-react";

type WritingTask1FormValues = {
  prompt: string;
  essay: string;
  images: FileList | null;
};

export type WritingTask1PracticeFormProps = {
  defaultPrompt?: string;
  defaultEssay?: string;
  maxEssayChars?: number;
  onSubmit?: (values: {
    prompt: string;
    essay: string;
    images: File[];
  }) => void | Promise<void>;
  isLoading?: boolean;
};

export default function WritingTask1PracticeForm({
  defaultPrompt = "",
  defaultEssay = "",
  maxEssayChars = 20000,
  onSubmit,
  isLoading = false,
}: WritingTask1PracticeFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<WritingTask1FormValues>({
    defaultValues: {
      prompt: defaultPrompt,
      essay: defaultEssay,
      images: null,
    },
    mode: "onBlur",
  });

  const essayValue = watch("essay", defaultEssay) ?? "";
  const imagesValue = watch("images");
  const [dragActive, setDragActive] = React.useState(false);
  const [imagePreviews, setImagePreviews] = React.useState<string[]>([]);
  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const [imageError, setImageError] = React.useState<string | null>(null);

  // Don't use register for file input - manage manually with setValue
  // We'll validate manually in handleSubmitForm

  // Generate previews when images change
  React.useEffect(() => {
    if (imagesValue && imagesValue.length > 0) {
      const files = Array.from(imagesValue);
      const previews = files.map((file) => URL.createObjectURL(file));
      setImagePreviews(previews);

      // Cleanup previews on unmount or when images change
      return () => {
        previews.forEach((url) => URL.revokeObjectURL(url));
      };
    } else {
      setImagePreviews([]);
    }
  }, [imagesValue]);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const imageFiles = Array.from(e.dataTransfer.files).filter((file) =>
        file.type.startsWith("image/")
      );

      if (imageFiles.length > 0) {
        const dataTransfer = new DataTransfer();
        imageFiles.forEach((file) => {
          dataTransfer.items.add(file);
        });

        const fileList = dataTransfer.files;

        // Update form value - this will trigger watch to update
        setValue("images", fileList, {
          shouldValidate: true,
          shouldDirty: true,
        });

        if (process.env.NODE_ENV !== "production") {
          console.log("[DragDrop] Files dropped:", fileList.length);
        }
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (process.env.NODE_ENV !== "production") {
      console.log("[FileInput] onChange triggered");
      console.log("[FileInput] e.target:", e.target);
      console.log("[FileInput] e.target.files:", e.target.files);
      console.log("[FileInput] files length:", files?.length || 0);
      if (files && files.length > 0) {
        console.log(
          "[FileInput] File names:",
          Array.from(files).map((f) => f.name)
        );
        console.log(
          "[FileInput] File types:",
          Array.from(files).map((f) => f.type)
        );
      }
    }

    if (files && files.length > 0) {
      // Clear any previous errors
      setImageError(null);

      // Update form value
      setValue("images", files, { shouldValidate: true, shouldDirty: true });

      if (process.env.NODE_ENV !== "production") {
        console.log(
          "[FileInput] Files set to form via setValue:",
          files.length
        );
        console.log("[FileInput] Files object:", files);
        // Verify the value was set
        setTimeout(() => {
          const currentValue = watch("images");
          console.log(
            "[FileInput] Current form images value after setValue:",
            currentValue?.length || 0
          );
          console.log(
            "[FileInput] Current value type:",
            typeof currentValue,
            Array.isArray(currentValue)
          );
        }, 100);
      }
    } else {
      // Handle empty case
      setValue("images", null, { shouldValidate: true });
      setImageError("Please upload at least one image.");
    }
  };

  const removeImage = (index: number) => {
    if (!imagesValue) return;

    const files = Array.from(imagesValue);
    files.splice(index, 1);

    const dataTransfer = new DataTransfer();
    files.forEach((file) => dataTransfer.items.add(file));

    const newFileList = dataTransfer.files;
    setValue("images", newFileList.length > 0 ? newFileList : null, {
      shouldValidate: true,
    });

    // Update previews
    const newPreviews = [...imagePreviews];
    URL.revokeObjectURL(newPreviews[index]);
    newPreviews.splice(index, 1);
    setImagePreviews(newPreviews);
  };

  async function handleSubmitForm(values: WritingTask1FormValues) {
    // Get images from form state or from watch
    const images = values.images || imagesValue;

    if (!images || images.length === 0) {
      console.error("[FormSubmit] No images found");
      console.error("[FormSubmit] values.images:", values.images);
      console.error("[FormSubmit] imagesValue:", imagesValue);
      setImageError("Please upload at least one image.");
      return;
    }

    // Clear error if images exist
    setImageError(null);

    const imageFiles = Array.from(images);
    if (process.env.NODE_ENV !== "production") {
      console.log("[FormSubmit] Submitting with", imageFiles.length, "images");
    }

    if (onSubmit) {
      await onSubmit({
        prompt: values.prompt,
        essay: values.essay,
        images: imageFiles,
      });
      return;
    }
    // Fallback: log to console in dev
    if (process.env.NODE_ENV !== "production") {
      console.log("Writing Task 1 submission", values);
    }
  }

  return (
    <div className="w-full max-w-4xl">
      <div className="mb-6">
        <h2 className="text-2xl font-bold mb-2">
          <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent">
            Writing Task 1 Practice
          </span>
        </h2>
        <p className="text-sm text-muted-foreground">
          Upload your essay and reference images to get AI-powered feedback
        </p>
      </div>
      <form className="w-full space-y-6" noValidate>
        <div className="space-y-2.5">
          <Label
            htmlFor="prompt"
            className="text-sm font-semibold text-foreground"
          >
            Writing Prompt
          </Label>
          <Input
            id="prompt"
            placeholder="Enter the writing task prompt or question..."
            className="h-11 text-base"
            {...register("prompt", {
              required: "Please enter a prompt.",
              minLength: { value: 3, message: "Prompt is too short." },
            })}
          />
          {errors.prompt && (
            <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-2">
              {errors.prompt.message}
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <Label
            htmlFor="images"
            className="text-sm font-semibold text-foreground"
          >
            Reference Images/Charts <span className="text-red-500">*</span>
          </Label>

          {/* File Input (Hidden) */}
          <input
            id="images"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            name="images"
            ref={fileInputRef}
            onChange={handleFileChange}
            onClick={(e) => {
              if (process.env.NODE_ENV !== "production") {
                console.log("[FileInput] Input clicked");
              }
            }}
          />

          {/* Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`
              relative border-2 border-dashed rounded-xl p-10 transition-all duration-300 cursor-pointer
              ${
                dragActive
                  ? "border-blue-500 bg-gradient-to-br from-blue-50/80 to-purple-50/80 dark:from-blue-950/30 dark:to-purple-950/30 shadow-lg scale-[1.02]"
                  : "border-muted-foreground/30 hover:border-primary/60 hover:bg-muted/40 hover:shadow-md"
              }
              ${
                errors.images || imageError
                  ? "border-red-500 bg-red-50/50 dark:bg-red-950/20"
                  : ""
              }
            `}
          >
            <div className="flex flex-col items-center justify-center text-center space-y-5">
              <div
                className={`
                  rounded-2xl p-5 transition-all duration-300 shadow-sm
                  ${
                    dragActive
                      ? "bg-gradient-to-br from-blue-100 to-purple-100 dark:from-blue-900/40 dark:to-purple-900/40 scale-110 shadow-md"
                      : "bg-gradient-to-br from-muted to-muted/50"
                  }
                `}
              >
                {dragActive ? (
                  <Upload className="h-10 w-10 text-blue-600 dark:text-blue-400" />
                ) : (
                  <ImageIcon className="h-10 w-10 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-2">
                <p className="text-base font-semibold text-foreground">
                  {dragActive
                    ? "Drop images here"
                    : "Click to upload or drag and drop"}
                </p>
                <p className="text-sm text-muted-foreground">
                  PNG, JPG, WEBP up to 10MB each
                </p>
              </div>
              {imagesValue && imagesValue.length > 0 && (
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-primary/10 text-primary font-medium text-sm">
                  <ImageIcon className="h-4 w-4" />
                  <span>
                    {imagesValue.length} image
                    {imagesValue.length > 1 ? "s" : ""} selected
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Image Previews */}
          {imagePreviews.length > 0 && (
            <div className="mt-6">
              <h3 className="text-sm font-semibold text-foreground mb-3">
                Uploaded Images ({imagePreviews.length})
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {imagePreviews.map((preview, index) => (
                  <div
                    key={index}
                    className="group relative aspect-square rounded-xl overflow-hidden border-2 border-border bg-muted shadow-sm hover:shadow-lg hover:border-primary/50 transition-all duration-300 animate-in fade-in slide-in-from-bottom-4"
                    style={{ animationDelay: `${index * 50}ms` }}
                  >
                    <img
                      src={preview}
                      alt={`Preview ${index + 1}`}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-all duration-300" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeImage(index);
                      }}
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white rounded-full p-2 shadow-xl hover:scale-110"
                    >
                      <X className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/60 to-transparent p-3 opacity-0 group-hover:opacity-100 transition-opacity">
                      <p className="text-xs text-white font-medium truncate">
                        {imagesValue?.[index]?.name || `Image ${index + 1}`}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {(errors.images || imageError) && (
            <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-2">
              {errors.images?.message || imageError}
            </p>
          )}
        </div>

        <div className="space-y-2.5">
          <Label
            htmlFor="essay"
            className="text-sm font-semibold text-foreground"
          >
            Essay Content
          </Label>
          <Textarea
            id="essay"
            placeholder="Enter your essay response here..."
            className="min-h-[280px] text-base resize-y"
            maxLength={maxEssayChars}
            {...register("essay", {
              required: "Please enter an essay.",
              minLength: { value: 10, message: "Essay is too short." },
              validate: (value) =>
                value.trim().length <= maxEssayChars ||
                `Essay must not exceed ${maxEssayChars} characters`,
            })}
          />
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">
              Characters:{" "}
              <span className="font-medium text-foreground">
                {essayValue.trim().length}
              </span>
              /{maxEssayChars}
            </span>
            {errors.essay && (
              <p className="text-red-600 font-medium animate-in fade-in slide-in-from-top-2">
                {errors.essay.message as string}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4 border-t">
          <Button
            type="button"
            disabled={isSubmitting || isLoading}
            onClick={handleSubmit(handleSubmitForm)}
            size="lg"
            className="bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-lg hover:shadow-xl transition-all duration-300 font-semibold px-8"
          >
            {isSubmitting || isLoading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Grading...</span>
              </div>
            ) : (
              <>
                <svg
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Grade Essay
              </>
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => window?.history?.back?.()}
            className="px-6"
          >
            Cancel
          </Button>
        </div>
      </form>
    </div>
  );
}
