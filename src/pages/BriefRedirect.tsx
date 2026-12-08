import { Navigate, useParams } from "react-router"
import { companyPath } from "@/lib/companies"

/** Old `/briefs/:domain` links: briefs now live on each company's workspace. */
export function BriefRedirect() {
  const { domain = "" } = useParams()
  return <Navigate to={companyPath(domain, "brief")} replace />
}
