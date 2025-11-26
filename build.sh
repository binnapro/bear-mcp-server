#!/bin/bash

# Build the project
npm run build

echo "Build complete! The MCP server is now available at dist/index.js"
echo ""
echo "To use this MCP server with Claude Code, add this to your Claude configuration:"
echo ""
echo "{"
echo "  \"mcpServers\": {"
echo "    \"bear\": {"
echo "      \"command\": \"node\","
echo "      \"args\": [\"$(pwd)/dist/index.js\"],"
echo "      \"env\": {}"
echo "    }"
echo "  }"
echo "}"
echo ""
echo "Or copy the mcp-config.json file content to your Claude configuration."