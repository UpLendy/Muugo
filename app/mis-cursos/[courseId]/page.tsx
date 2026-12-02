import React from "react";
import { Sidebar } from "@/components/layout/sidebar";
import { Header } from "@/components/layout/header";
import { CoursePlayer } from "@/components/mis-cursos/course-player";

export default async function MisCursoDetallePage({
  params,
}: {
  params: Promise<{ courseId: string }>;
}) {
  const { courseId } = await params;

  return (
    <div className="flex min-h-screen bg-neutral-50 text-neutral-900">
      <Sidebar />
      <div className="flex-1 lg:ml-64 flex flex-col min-h-screen pt-16 lg:pt-0 min-w-0">
        <Header showBalances={false} />
        <main className="flex-1 flex flex-col">
          <CoursePlayer courseId={courseId} />
        </main>
      </div>
    </div>
  );
}
