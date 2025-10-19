"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

type WritingFormValues = {
  prompt: string;
  essay: string;
  language: "Vietnamese" | "English";
};

export type WritingPracticeFormProps = {
  defaultPrompt?: string;
  defaultEssay?: string;
  maxEssayChars?: number;
  onSubmit?: (
    values: WritingFormValues,
    version: "v1" | "v2"
  ) => void | Promise<void>;
  isLoading?: boolean;
};

export default function WritingPracticeForm({
  defaultPrompt = "",
  defaultEssay = "",
  maxEssayChars = 2000,
  onSubmit,
  isLoading = false,
}: WritingPracticeFormProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<WritingFormValues>({
    defaultValues: {
      prompt: defaultPrompt,
      essay: defaultEssay,
      language: "Vietnamese",
    },
    mode: "onBlur",
  });

  const essayValue = watch("essay", defaultEssay) ?? "";

  async function submitV1(values: WritingFormValues) {
    if (onSubmit) {
      await onSubmit(values, "v1");
      return;
    }
    // Fallback: log to console in dev
    if (process.env.NODE_ENV !== "production") {
      console.log("Writing submission V1", values);
    }
  }

  async function submitV2(values: WritingFormValues) {
    if (onSubmit) {
      await onSubmit(values, "v2");
      return;
    }
    // Fallback: log to console in dev
    if (process.env.NODE_ENV !== "production") {
      console.log("Writing submission V2", values);
    }
  }

  return (
    <div className="w-full max-w-4xl">
      <h2 className="text-xl font-semibold mb-4">Writing Practice Form</h2>
      <form className="w-full max-w-3xl space-y-6" noValidate>
        <div className="space-y-2">
          <Label htmlFor="prompt">Đề bài</Label>
          <Input
            id="prompt"
            placeholder="Nhập đề bài viết..."
            {...register("prompt", {
              required: "Vui lòng nhập đề bài.",
              minLength: { value: 3, message: "Đề bài quá ngắn." },
            })}
          />
          {errors.prompt && (
            <p className="text-sm text-red-600">{errors.prompt.message}</p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="essay">Bài làm</Label>
          <Textarea
            id="essay"
            placeholder="Nhập bài làm tiếng Anh của học sinh..."
            className="min-h-[240px]"
            maxLength={maxEssayChars}
            {...register("essay", {
              required: "Vui lòng nhập bài làm.",
              minLength: { value: 10, message: "Bài làm quá ngắn." },
              validate: (value) =>
                value.trim().length <= maxEssayChars ||
                `Bài làm không được vượt quá ${maxEssayChars} ký tự`,
            })}
          />
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>
              Ký tự: {essayValue.trim().length}/{maxEssayChars}
            </span>
            {errors.essay && (
              <p className="text-red-600">{errors.essay.message as string}</p>
            )}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="language">Ngôn ngữ phản hồi</Label>
          <select
            id="language"
            {...register("language", { required: "Vui lòng chọn ngôn ngữ." })}
            className="w-full p-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="Vietnamese">Tiếng Việt</option>
            <option value="English">English</option>
          </select>
          {errors.language && (
            <p className="text-sm text-red-600">{errors.language.message}</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            disabled={isSubmitting || isLoading}
            onClick={handleSubmit(submitV1)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            {isSubmitting || isLoading ? "Đang chấm..." : "Chấm điểm V1"}
          </Button>
          <Button
            type="button"
            disabled={isSubmitting || isLoading}
            onClick={handleSubmit(submitV2)}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSubmitting || isLoading ? "Đang chấm..." : "Chấm điểm V2"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => window?.history?.back?.()}
          >
            Quay lại
          </Button>
        </div>
      </form>
    </div>
  );
}
