#!/usr/bin/env node

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  Tool,
} from "@modelcontextprotocol/sdk/types.js";
import { BearAPI, BearNote } from "./bear-api.js";

// Global TOKEN variable - Required
// Load from environment variable
const TOKEN: string = process.env.BEAR_TOKEN || "";

// Validate TOKEN on startup
if (!TOKEN || TOKEN.trim() === "") {
  console.error("Error: BEAR_TOKEN environment variable is required and must not be empty");
  console.error("Please set BEAR_TOKEN in your .env file or environment");
  process.exit(1);
}

const bearAPI = new BearAPI();

const server = new Server(
  {
    name: "bear-mcp-server",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Define available tools
const TOOLS: Tool[] = [
  {
    name: "create_note",
    description: "Create a new note in Bear with optional image embedding",
    inputSchema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Title of the note (optional)",
        },
        text: {
          type: "string",
          description: "Content of the note (optional)",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Tags for the note (optional)",
        },
        filename: {
          type: "string",
          description: "Custom filename for the note (optional)",
        },
        image_path: {
          type: "string",
          description: "Local file path to image to embed in the note (optional). Supports jpg, png, gif, etc.",
        },
        pin: {
          type: "boolean",
          description: "Pin the note (optional)",
        },
        open_note: {
          type: "boolean",
          description: "Open the note after creation (optional)",
        },
      },
    },
  },
  {
    name: "search_notes",
    description: "Search for notes in Bear",
    inputSchema: {
      type: "object",
      properties: {
        term: {
          type: "string",
          description: "Search term",
        },
        token: {
          type: "string",
          description: "Token for pagination (optional)",
        },
      },
      required: ["term"],
    },
  },
  {
    name: "add_text",
    description: "Add text to an existing note",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the note to add text to",
        },
        title: {
          type: "string",
          description: "Title of the note (alternative to id)",
        },
        text: {
          type: "string",
          description: "Text to add",
        },
        mode: {
          type: "string",
          enum: ["prepend", "append"],
          description: "Mode to add text (prepend or append)",
        },
      },
      required: ["text"],
    },
  },
  {
    name: "delete_note",
    description: "Delete a note from Bear",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the note to delete",
        },
        title: {
          type: "string",
          description: "Title of the note to delete (alternative to id)",
        },
      },
    },
  },
  {
    name: "open_note",
    description: "Open a specific note in Bear",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the note to open",
        },
        title: {
          type: "string",
          description: "Title of the note to open (alternative to id)",
        },
        new_window: {
          type: "boolean",
          description: "Open in a new window (optional)",
        },
      },
    },
  },
  {
    name: "get_tags",
    description: "Get all tags from Bear",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_all_notes",
    description: "Get all notes from Bear with pagination",
    inputSchema: {
      type: "object",
      properties: {
        token: {
          type: "string",
          description: "Token for pagination (optional)",
        },
      },
    },
  },
  {
    name: "create_note_with_image",
    description: "Create a new note in Bear with an embedded image using base64 encoding",
    inputSchema: {
      type: "object",
      properties: {
        title: {
          type: "string",
          description: "Title of the note",
        },
        text: {
          type: "string",
          description: "Content of the note",
        },
        image_path: {
          type: "string",
          description: "Local file path to image to embed in the note (required)",
        },
        tags: {
          type: "array",
          items: { type: "string" },
          description: "Tags for the note (optional)",
        },
      },
      required: ["title", "text", "image_path"],
    },
  },
  {
    name: "add_image",
    description: "Add an image to an existing note in Bear using base64 encoding",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "ID of the note to add image to (required)",
        },
        image_path: {
          type: "string",
          description: "Local file path to image to add (required)",
        },
        mode: {
          type: "string",
          enum: ["append", "prepend"],
          description: "Whether to append or prepend the image (optional, default: append)",
        },
      },
      required: ["id", "image_path"],
    },
  },
];

// Handle list tools request
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: TOOLS,
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (!args) {
    throw new Error("No arguments provided");
  }

  try {
    switch (name) {
      case "create_note":
        const result = await bearAPI.createNote(args as BearNote);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(result, null, 2),
            },
          ],
        };

      case "search_notes":
        const searchResult = await bearAPI.searchNotes(
          args.term as string,
          args.token as string
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(searchResult, null, 2),
            },
          ],
        };

      case "add_text":
        const { id, title, text, mode } = args as {
          id?: string;
          title?: string;
          text: string;
          mode?: "prepend" | "append";
        };
        if (!id && !title) {
          throw new Error("Either id or title must be provided");
        }
        const addTextResult = await bearAPI.addText(
          (id || title) as string,
          text as string,
          mode as "prepend" | "append"
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(addTextResult, null, 2),
            },
          ],
        };

      case "delete_note":
        const deleteArgs = args as { id?: string; title?: string };
        const { id: deleteId, title: deleteTitle } = deleteArgs;
        if (!deleteId && !deleteTitle) {
          throw new Error("Either id or title must be provided");
        }
        const deleteResult = await bearAPI.deleteNote(
          deleteId as string,
          deleteTitle as string
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(deleteResult, null, 2),
            },
          ],
        };

      case "open_note":
        const openArgs = args as {
          id?: string;
          title?: string;
          new_window?: boolean;
        };
        const { id: openId, title: openTitle, new_window } = openArgs;
        if (!openId && !openTitle) {
          throw new Error("Either id or title must be provided");
        }
        const openResult = await bearAPI.openNote(
          openId as string,
          openTitle as string,
          new_window as boolean
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(openResult, null, 2),
            },
          ],
        };

      case "get_tags":
        const tagsResult = await bearAPI.getTags();
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(tagsResult, null, 2),
            },
          ],
        };

      case "get_all_notes":
        const allNotesResult = await bearAPI.getAllNotes(args.token as string);
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(allNotesResult, null, 2),
            },
          ],
        };

      case "create_note_with_image":
        const createWithImageArgs = args as {
          title: string;
          text: string;
          image_path: string;
          tags?: string[];
        };
        const createWithImageResult = await bearAPI.createNoteWithImage(
          createWithImageArgs.title,
          createWithImageArgs.text,
          createWithImageArgs.image_path,
          createWithImageArgs.tags
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(createWithImageResult, null, 2),
            },
          ],
        };

      case "add_image":
        const addImageArgs = args as {
          id: string;
          image_path: string;
          mode?: "append" | "prepend";
        };
        const addImageResult = await bearAPI.addImage(
          addImageArgs.id,
          addImageArgs.image_path,
          addImageArgs.mode || "append"
        );
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(addImageResult, null, 2),
            },
          ],
        };

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              success: false,
              error: error instanceof Error ? error.message : "Unknown error",
            },
            null,
            2
          ),
        },
      ],
      isError: true,
    };
  }
});

async function runServer() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Bear MCP Server running on stdio");
}

runServer().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
