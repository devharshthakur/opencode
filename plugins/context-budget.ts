// Cap every model's working window, and keep the image and video creation
// signatures out of the prompt. Both tools stay available through `search`.

import { Plugin } from "@opencode/plugin"

// With `compaction.buffer: "20%"`, automatic compaction starts at 200K tokens.
const WINDOW = 250_000
const UNPINNED_TOOLS = ["generate_image", "generate_video"]

export default Plugin.define({
  id: "context-budget",
  async setup(ctx) {
    const registrations = await Promise.all([
      ctx.model.transform((editor) => {
        for (const { providerID, id, limit } of editor.list()) {
          // Unknown limits are reported as 0; the smaller known limit is the usable window.
          const known = [limit.context, limit.input].filter((size): size is number => !!size)
          if (known.length === 0 || Math.min(...known) <= WINDOW) continue
          editor.update(providerID, id, (model) => {
            model.limit = {
              ...model.limit,
              ...(model.limit.context ? { context: Math.min(model.limit.context, WINDOW) } : {}),
              ...(model.limit.input ? { input: Math.min(model.limit.input, WINDOW) } : {}),
            }
          })
        }
      }),
      ctx.tool.transform((editor) => {
        for (const id of UNPINNED_TOOLS) {
          editor.update(id, (tool) => {
            const codemode = tool.options?.codemode
            tool.options = {
              ...tool.options,
              codemode: { ...(typeof codemode === "object" ? codemode : {}), pinned: false },
            }
          })
        }
      }),
    ])

    return async () => {
      await Promise.all(registrations.map((registration) => registration.dispose()))
    }
  },
})
