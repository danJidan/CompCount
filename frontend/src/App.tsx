import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./app/AppLayout";
import { AnnotationWorkspacePage } from "./features/annotation/AnnotationWorkspacePage";
import { QuickCountPage } from "./features/annotation/QuickCountPage";
import { AuditLogPage } from "./features/audit/AuditLogPage";
import { ComponentsPage } from "./features/components/ComponentsPage";
import { DashboardPage } from "./features/dashboard/DashboardPage";
import { InventoryReportPage } from "./features/inventory/InventoryReportPage";
import { ProjectDetailPage } from "./features/projects/ProjectDetailPage";
import { ProjectsPage } from "./features/projects/ProjectsPage";
import { ReviewPage } from "./features/verification/ReviewPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/quick" element={<QuickCountPage />} />
        <Route path="/" element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="projects" element={<ProjectsPage />} />
          <Route path="projects/:projectId" element={<ProjectDetailPage />} />
          <Route path="components" element={<ComponentsPage />} />
          <Route path="inventory" element={<InventoryReportPage />} />
          <Route path="audit" element={<AuditLogPage />} />
          <Route path="jobs/:jobId/annotate" element={<AnnotationWorkspacePage />} />
          <Route path="jobs/:jobId/review" element={<ReviewPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
