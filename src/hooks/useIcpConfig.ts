import { useCallback, useEffect, useRef, useState } from "react"
import { api } from "@/services/api"
import type { IcpConfigState } from "@/types/research"

type State =
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "ready"; config: IcpConfigState }

/** Published ICP versions, with a reload for after a publish. */
export function useIcpConfig() {
  const [state, setState] = useState<State>({ status: "loading" })
  const latest = useRef(0)

  /** Resolves once the new state is in place, so callers can navigate to something that was just created. */
  const load = useCallback((): Promise<void> => {
    const id = ++latest.current
    return api.getIcpConfig().then(
      (config) => {
        if (id === latest.current) setState({ status: "ready", config })
      },
      (err: unknown) => {
        if (id === latest.current) setState({ status: "error", error: err instanceof Error ? err.message : "The ICP configuration couldn't load." })
      },
    )
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  return { ...state, reload: load }
}
