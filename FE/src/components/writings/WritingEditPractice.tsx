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

export type WritingEditPracticeProps = {
  defaultPrompt?: string;
  defaultEssay?: string;
  maxEssayChars?: number;
  onSubmit?: (values: WritingFormValues) => void | Promise<void>;
};

export default function WritingEditPractice({
  defaultPrompt = "",
  defaultEssay = "",
  maxEssayChars = 2000,
  onSubmit,
}: WritingEditPracticeProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<WritingFormValues>({
    defaultValues: { prompt: defaultPrompt, essay: defaultEssay },
    mode: "onBlur",
  });

  const essayValue = watch("essay", defaultEssay) ?? "";

  async function submit(values: WritingFormValues) {
    if (onSubmit) {
      await onSubmit(values);
      return;
    }
    // Fallback: log to console in dev
    if (process.env.NODE_ENV !== "production") {
      // eslint-disable-next-line no-console
      console.log("Writing submission", values);
    }
  }

  return (
    <form
      onSubmit={handleSubmit(submit)}
      className="w-full max-w-3xl space-y-6"
      noValidate
    >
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
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Grading..." : "Grade"}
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
  );
}
