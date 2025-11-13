"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

export default function AboutPage() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        <section className="container py-20 px-4">
          <div className="mx-auto max-w-4xl">
            <div className="text-center space-y-4 mb-12">
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                About Us
              </h1>
              <p className="text-lg text-muted-foreground">
                Learn more about our mission and vision
              </p>
            </div>

            <div className="space-y-8 prose prose-lg max-w-none">
              <div>
                <h2 className="text-2xl font-semibold mb-4">Our Mission</h2>
                <p className="text-muted-foreground">
                  To provide AI-powered IELTS assessment tools that help students
                  improve their English language skills through detailed,
                  personalized feedback and comprehensive analysis.
                </p>
              </div>

              <div>
                <h2 className="text-2xl font-semibold mb-4">What We Do</h2>
                <p className="text-muted-foreground mb-4">
                  Our platform offers advanced AI technology to assess IELTS
                  practice tests across all four skills:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground">
                  <li>Writing Task 1 & 2 - Detailed essay analysis</li>
                  <li>Speaking - Pronunciation and fluency assessment</li>
                  <li>Reading - Comprehension analysis</li>
                  <li>Listening - Audio exercise evaluation</li>
                </ul>
              </div>

              <div>
                <h2 className="text-2xl font-semibold mb-4">Our Technology</h2>
                <p className="text-muted-foreground">
                  We leverage cutting-edge AI and machine learning algorithms
                  to provide instant, accurate feedback on your IELTS practice
                  tests. Our system analyzes grammar, vocabulary, coherence, and
                  task response to give you comprehensive insights into your
                  performance.
                </p>
              </div>
            </div>

            <div className="mt-12 text-center">
              <Button onClick={() => router.push("/writing/task2")}>
                Get Started
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}

