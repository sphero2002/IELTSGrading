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
  onSubmit?: (values: WritingFormValues) => void | Promise<void>;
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

  async function handleSubmitForm(values: WritingFormValues) {
    if (onSubmit) {
      await onSubmit(values);
      return;
    }
    // Fallback: log to console in dev
    if (process.env.NODE_ENV !== "production") {
      console.log("Writing submission", values);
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
            onClick={handleSubmit(handleSubmitForm)}
            className="bg-green-600 hover:bg-green-700"
          >
            {isSubmitting || isLoading ? (
              <div className="flex items-center gap-2">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                <span>Đang chấm điểm...</span>
              </div>
            ) : (
              "Chấm điểm"
            )}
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
