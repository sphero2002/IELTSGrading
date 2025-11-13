"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";

const features = [
  {
    id: "writing-task-1",
    title: "Writing Task 1",
    description:
      "Practice IELTS Writing Task 1 with AI feedback and detailed analysis for charts and graphs.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
        />
      </svg>
    ),
    startPath: "/writing/task1",
    viewPath: "/writing/task1/results",
    available: true,
  },
  {
    id: "writing-task-2",
    title: "Writing Task 2",
    description:
      "Practice and get AI-powered feedback on your IELTS Writing Task 2 essays with detailed analysis.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
        />
      </svg>
    ),
    startPath: "/writing/task2",
    viewPath: "/writing/task2/results",
    available: true,
  },
  {
    id: "speaking",
    title: "Speaking",
    description:
      "Practice IELTS Speaking with AI-powered pronunciation and fluency analysis.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
        />
      </svg>
    ),
    startPath: "/coming-soon",
    viewPath: "/coming-soon",
    available: false,
  },
  {
    id: "reading",
    title: "Reading",
    description:
      "Practice IELTS Reading comprehension with detailed explanations and feedback.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
        />
      </svg>
    ),
    startPath: "/coming-soon",
    viewPath: "/coming-soon",
    available: false,
  },
  {
    id: "listening",
    title: "Listening",
    description:
      "Practice IELTS Listening with audio exercises and comprehensive feedback.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"
        />
      </svg>
    ),
    startPath: "/coming-soon",
    viewPath: "/coming-soon",
    available: false,
  },
  {
    id: "ai-chat",
    title: "Speak with AI",
    description:
      "Practice speaking and listening with AI tutor through voice conversations. Get real-time feedback on pronunciation, fluency, and comprehension.",
    icon: (
      <svg
        className="w-6 h-6"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    ),
    startPath: "/coming-soon",
    viewPath: "/coming-soon",
    available: false,
    premium: true,
  },
];

export default function Home() {
  const router = useRouter();

  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden border-b bg-gradient-to-b from-background via-background to-muted/20 py-20 md:py-32">
          {/* Background Image/Pattern */}
          <div className="absolute inset-0 -z-20 opacity-[0.03] dark:opacity-[0.05]">
            <svg
              className="w-full h-full"
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 1200 600"
              preserveAspectRatio="xMidYMid slice"
            >
              <defs>
                <linearGradient id="grad1" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" style={{ stopColor: "#3b82f6", stopOpacity: 1 }} />
                  <stop offset="50%" style={{ stopColor: "#8b5cf6", stopOpacity: 1 }} />
                  <stop offset="100%" style={{ stopColor: "#3b82f6", stopOpacity: 1 }} />
                </linearGradient>
              </defs>
              {/* Abstract shapes */}
              <circle cx="100" cy="100" r="80" fill="url(#grad1)" opacity="0.3" />
              <circle cx="1100" cy="200" r="120" fill="url(#grad1)" opacity="0.2" />
              <circle cx="600" cy="500" r="100" fill="url(#grad1)" opacity="0.25" />
              <path
                d="M0,300 Q300,100 600,300 T1200,300"
                fill="none"
                stroke="url(#grad1)"
                strokeWidth="2"
                opacity="0.2"
              />
              <path
                d="M0,400 Q400,200 800,400 T1200,400"
                fill="none"
                stroke="url(#grad1)"
                strokeWidth="2"
                opacity="0.15"
              />
              {/* Wave patterns */}
              <path
                d="M0,200 Q200,150 400,200 T800,200 T1200,200 L1200,0 L0,0 Z"
                fill="url(#grad1)"
                opacity="0.1"
              />
              <path
                d="M0,600 Q300,550 600,600 T1200,600 L1200,400 Q900,450 600,400 T0,400 Z"
                fill="url(#grad1)"
                opacity="0.1"
              />
            </svg>
          </div>

          {/* Animated Background Grid */}
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]"></div>
          
          {/* Animated Gradient Orbs */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute -top-40 -left-40 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute top-1/2 -right-40 w-96 h-96 bg-purple-500/20 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "1s" }}></div>
            <div className="absolute -bottom-40 left-1/3 w-72 h-72 bg-blue-400/15 rounded-full blur-3xl animate-pulse" style={{ animationDelay: "2s" }}></div>
          </div>

          {/* Floating Shapes */}
          <div className="absolute inset-0 -z-10 overflow-hidden">
            <div className="absolute top-20 left-10 w-2 h-2 bg-blue-500/40 rounded-full animate-float" style={{ animationDelay: "0s" }}></div>
            <div className="absolute top-40 right-20 w-3 h-3 bg-purple-500/40 rounded-full animate-float" style={{ animationDelay: "1s" }}></div>
            <div className="absolute bottom-20 left-1/4 w-2 h-2 bg-blue-400/40 rounded-full animate-float" style={{ animationDelay: "2s" }}></div>
            <div className="absolute top-1/2 right-1/4 w-2.5 h-2.5 bg-purple-400/40 rounded-full animate-float" style={{ animationDelay: "1.5s" }}></div>
            <div className="absolute bottom-40 right-10 w-2 h-2 bg-blue-500/40 rounded-full animate-float" style={{ animationDelay: "0.5s" }}></div>
          </div>

          {/* Animated Mesh Gradient */}
          <div className="absolute inset-0 -z-10 opacity-30">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-600/10 via-purple-600/10 to-blue-600/10 animate-gradient-shift"></div>
          </div>

          <div className="container relative px-4 z-10">
            <div className="mx-auto max-w-3xl text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-1000">
              <div className="inline-flex items-center rounded-full border bg-muted px-4 py-1.5 text-sm font-medium shadow-sm">
                <span className="relative flex h-2 w-2 mr-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                </span>
                AI-Powered Assessment
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl md:text-6xl lg:text-7xl">
                <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-blue-600 bg-clip-text text-transparent bg-[length:200%_auto] animate-gradient">
                  Master IELTS
                </span>
                <br />
                <span className="text-foreground">with AI Feedback</span>
              </h1>
              <p className="text-lg text-muted-foreground sm:text-xl max-w-2xl mx-auto">
                Get instant, detailed feedback on your IELTS practice tests.
                Improve your scores with AI-powered analysis and personalized
                recommendations.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center pt-4">
                <Button
                  size="lg"
                  onClick={() => {
                    const featuresSection = document.getElementById("features");
                    featuresSection?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="text-base px-8 py-6 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Get Started
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    const featuresSection = document.getElementById("features");
                    featuresSection?.scrollIntoView({ behavior: "smooth", block: "start" });
                  }}
                  className="text-base px-8 py-6"
                >
                  View Results
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="container py-20 px-4">
          <div className="mx-auto max-w-6xl">
            <div className="text-center space-y-4 mb-16">
              <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
                Practice All IELTS Skills
              </h2>
              <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                Comprehensive practice modules for every IELTS component
              </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {features.map((feature, index) => (
                <div
                  key={feature.id}
                  className="group relative flex flex-col overflow-hidden rounded-xl border bg-card shadow-sm transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:border-primary/50 animate-in fade-in slide-in-from-bottom-4"
                  style={{
                    animationDelay: `${index * 100}ms`,
                    animationFillMode: "both",
                  }}
                >
                  {/* Premium/Available Badge */}
                  {(feature.premium || feature.available) && (
                    <div className="absolute top-3 right-3 z-10">
                      {feature.premium ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-yellow-400 via-amber-500 to-yellow-400 px-2.5 py-1 text-xs font-semibold text-white shadow-lg shadow-amber-500/30">
                          <svg
                            className="h-3 w-3"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                          Premium
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full bg-green-100 px-2.5 py-1 text-xs font-medium text-green-800 dark:bg-green-900/30 dark:text-green-400">
                          Available
                        </span>
                      )}
                    </div>
                  )}

                  {/* Card Content */}
                  <div className="flex flex-col flex-1 p-6">
                    {/* Icon */}
                    <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-blue-500/10 text-blue-600 shadow-sm group-hover:from-blue-500/20 group-hover:via-purple-500/20 group-hover:to-blue-500/20 group-hover:shadow-md transition-all duration-300">
                      <div className="scale-100 group-hover:scale-110 transition-transform duration-300">
                        {feature.icon}
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="mb-3 text-xl font-semibold leading-tight text-foreground">
                      {feature.title}
                    </h3>

                    {/* Description */}
                    <p className="mb-6 flex-1 text-sm leading-relaxed text-muted-foreground line-clamp-3">
                      {feature.description}
                    </p>

                    {/* Buttons */}
                    <div className="flex flex-col gap-2.5 mt-auto">
                      <Button
                        onClick={() => router.push(feature.startPath)}
                        className={`w-full h-10 font-medium transition-all duration-300 ${
                          feature.available
                            ? "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white shadow-md hover:shadow-lg"
                            : "group-hover:bg-gradient-to-r group-hover:from-blue-600 group-hover:to-purple-600 group-hover:text-white group-hover:shadow-md"
                        }`}
                        variant={feature.available ? "default" : "outline"}
                      >
                        Start Practice
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => router.push(feature.viewPath)}
                        className="w-full h-10 font-medium"
                      >
                        View Results
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Stats Section */}
        <section className="border-t bg-muted/30 py-16">
          <div className="container px-4">
            <div className="mx-auto max-w-6xl">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
                <div className="space-y-2">
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    1000+
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Essays Graded
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    AI-Powered
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Detailed Feedback
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    24/7
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Available
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
