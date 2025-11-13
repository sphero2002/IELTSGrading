"use client";

import * as React from "react";
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t bg-background">
      <div className="container py-10 md:py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <div className="bg-gradient-to-r from-blue-600 to-purple-600 rounded-lg p-2">
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <path
                    d="M12 2L2 7L12 12L22 7L12 2Z"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 17L12 22L22 17"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M2 12L12 17L22 12"
                    stroke="white"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <span className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                IELTS Grading
              </span>
            </div>
            <p className="text-sm text-muted-foreground">
              AI-powered IELTS assessment and feedback system.
            </p>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Writing</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/writing/task2"
                  className="hover:text-primary transition-colors"
                >
                  Task 2
                </Link>
              </li>
              <li>
                <Link
                  href="/coming-soon"
                  className="hover:text-primary transition-colors"
                >
                  Task 1
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Practice</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/coming-soon"
                  className="hover:text-primary transition-colors"
                >
                  Speaking
                </Link>
              </li>
              <li>
                <Link
                  href="/coming-soon"
                  className="hover:text-primary transition-colors"
                >
                  Reading
                </Link>
              </li>
              <li>
                <Link
                  href="/coming-soon"
                  className="hover:text-primary transition-colors"
                >
                  Listening
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-semibold">Resources</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link
                  href="/writing/task2/results"
                  className="hover:text-primary transition-colors"
                >
                  View Results
                </Link>
              </li>
              <li>
                <Link
                  href="/coming-soon"
                  className="hover:text-primary transition-colors"
                >
                  Help Center
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-8 border-t">
          <p className="text-sm text-center text-muted-foreground">
            © {new Date().getFullYear()} IELTS Grading System. All rights
            reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}

