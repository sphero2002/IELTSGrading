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
  onSubmit?: (values: { prompt: string; essay: string; images: File[] }) => void | Promise<void>;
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
      const dataTransfer = new DataTransfer();
      Array.from(e.dataTransfer.files).forEach((file) => {
        if (file.type.startsWith("image/")) {
          dataTransfer.items.add(file);
        }
      });

      if (dataTransfer.files.length > 0) {
        setValue("images", dataTransfer.files, { shouldValidate: true });
      }
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      setValue("images", files, { shouldValidate: true });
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
    if (!values.images || values.images.length === 0) {
      return;
    }

    const imageFiles = Array.from(values.images);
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
      <h2 className="text-xl font-semibold mb-4">Writing Task 1 Practice Form</h2>
      <form className="w-full max-w-3xl space-y-6" noValidate>
        <div className="space-y-2">
          <Label htmlFor="prompt">Writing Prompt</Label>
          <Input
            id="prompt"
            placeholder="Enter writing prompt..."
            {...register("prompt", {
              required: "Please enter a prompt.",
              minLength: { value: 3, message: "Prompt is too short." },
            })}
          />
          {errors.prompt && (
            <p className="text-sm text-red-600">{errors.prompt.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="images" className="text-base font-medium">
            Images/Charts <span className="text-red-500">*</span>
          </Label>
          
          {/* File Input (Hidden) */}
          <input
            ref={fileInputRef}
            id="images"
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            {...register("images", {
              required: "Please upload at least one image.",
              validate: (files) => {
                if (!files || files.length === 0) {
                  return "Please upload at least one image.";
                }
                return true;
              },
            })}
            onChange={handleFileChange}
          />

          {/* Drag & Drop Area */}
          <div
            onDragEnter={handleDrag}
            onDragLeave={handleDrag}
            onDragOver={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`
              relative border-2 border-dashed rounded-lg p-8 transition-all duration-300 cursor-pointer
              ${
                dragActive
                  ? "border-blue-500 bg-blue-50/50 dark:bg-blue-950/20"
                  : "border-muted-foreground/25 hover:border-primary/50 hover:bg-muted/30"
              }
              ${errors.images ? "border-red-500" : ""}
            `}
          >
            <div className="flex flex-col items-center justify-center text-center space-y-4">
              <div
                className={`
                  rounded-full p-4 transition-all duration-300
                  ${
                    dragActive
                      ? "bg-blue-100 dark:bg-blue-900/30 scale-110"
                      : "bg-muted"
                  }
                `}
              >
                {dragActive ? (
                  <Upload className="h-8 w-8 text-blue-600 dark:text-blue-400" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-muted-foreground" />
                )}
              </div>
              <div className="space-y-1">
                <p className="text-sm font-medium">
                  {dragActive
                    ? "Drop images here"
                    : "Click to upload or drag and drop"}
                </p>
                <p className="text-xs text-muted-foreground">
                  PNG, JPG, WEBP up to 10MB each
                </p>
              </div>
              {imagesValue && imagesValue.length > 0 && (
                <p className="text-sm text-primary font-medium">
                  {imagesValue.length} image{imagesValue.length > 1 ? "s" : ""}{" "}
                  selected
                </p>
              )}
            </div>
          </div>

          {/* Image Previews */}
          {imagePreviews.length > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mt-4">
              {imagePreviews.map((preview, index) => (
                <div
                  key={index}
                  className="group relative aspect-square rounded-lg overflow-hidden border border-border bg-muted animate-in fade-in slide-in-from-bottom-4 duration-300"
                  style={{ animationDelay: `${index * 50}ms` }}
                >
                  <img
                    src={preview}
                    alt={`Preview ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeImage(index);
                    }}
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-red-500 hover:bg-red-600 text-white rounded-full p-1.5 shadow-lg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                  <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/60 to-transparent p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <p className="text-xs text-white truncate">
                      {imagesValue?.[index]?.name || `Image ${index + 1}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}

          {errors.images && (
            <p className="text-sm text-red-600 animate-in fade-in slide-in-from-top-2">
              {errors.images.message}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="essay">Essay</Label>
          <Textarea
            id="essay"
            placeholder="Enter student's English essay..."
            className="min-h-[240px]"
            maxLength={maxEssayChars}
            {...register("essay", {
              required: "Please enter an essay.",
              minLength: { value: 10, message: "Essay is too short." },
              validate: (value) =>
                value.trim().length <= maxEssayChars ||
                `Essay must not exceed ${maxEssayChars} characters`,
            })}
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Characters: {essayValue.trim().length}/{maxEssayChars}
            </span>
            {errors.essay && (
              <p className="text-red-600">{errors.essay.message as string}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            disabled={isSubmitting || isLoading}
            onClick={handleSubmit(handleSubmitForm)}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSubmitting || isLoading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Grading...</span>
              </div>
            ) : (
              "Grade"
            )}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window?.history?.back?.()}
          >
            Back
          </Button>
        </div>
      </form>
    </div>
  );
}

