import { createBrowserRouter, Navigate } from "react-router"
import { AppLayout } from "@/components/layout/AppLayout"
import { BriefRedirect } from "@/pages/BriefRedirect"
import { CompanyDetailPage } from "@/pages/CompanyDetailPage"
import { CompanyResearchPage } from "@/pages/CompanyResearchPage"
import { NotFoundPage } from "@/pages/NotFoundPage"
import { OverviewPage } from "@/pages/OverviewPage"
import { SavedCompaniesPage } from "@/pages/SavedCompaniesPage"
import { IcpStudioPage } from "@/pages/IcpStudioPage"
import { SettingsPage } from "@/pages/SettingsPage"

/** Route paths must match `config/navigation.ts`. */
export const router = createBrowserRouter([
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <OverviewPage /> },
      { path: "research", element: <CompanyResearchPage /> },
      { path: "companies", element: <SavedCompaniesPage /> },
      { path: "companies/:domain", element: <CompanyDetailPage /> },
      // Account Briefs now live in each company's workspace; old links still land somewhere useful
      { path: "briefs", element: <Navigate to="/companies" replace /> },
      { path: "briefs/:domain", element: <BriefRedirect /> },
      { path: "icp", element: <IcpStudioPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFoundPage /> },
    ],
  },
])
