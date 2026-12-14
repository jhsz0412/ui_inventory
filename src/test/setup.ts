import { afterEach } from "vitest"
import { cleanup } from "@testing-library/react"

// Testing Library only auto-cleans when Vitest globals are enabled, which this
// project does not use. Cleaning up explicitly keeps each test isolated.
afterEach(() => {
  cleanup()
})
