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
  maxEssayChars = 20000,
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
