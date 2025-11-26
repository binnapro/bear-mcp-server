#!/bin/bash

# Bear MCP Server Setup Script

echo "🧝‍♂️ Bear MCP Server 设置向导"
echo "==============================="

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "❌ 错误: 未找到 Node.js，请先安装 Node.js"
    exit 1
fi

echo "✅ Node.js 版本: $(node --version)"

# Install dependencies
echo "📦 安装依赖包..."
npm install

if [ $? -ne 0 ]; then
    echo "❌ 依赖安装失败"
    exit 1
fi

# Build the project
echo "🔨 构建项目..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ 项目构建失败"
    exit 1
fi

# Get absolute path
CURRENT_DIR=$(pwd)
SERVER_PATH="$CURRENT_DIR/dist/index.js"

echo ""
echo "✅ 安装完成！"
echo ""
echo "📋 接下来的配置步骤："
echo ""
echo "1. 在 Claude Code 的配置文件中添加以下内容："
echo ""
echo "{"
echo "  \"mcpServers\": {"
echo "    \"bear\": {"
echo "      \"command\": \"node\","
echo "      \"args\": [\"$SERVER_PATH\"],"
echo "      \"env\": {}"
echo "    }"
echo "  }"
echo "}"
echo ""
echo "2. 重启 Claude Code"
echo ""
echo "3. 现在你可以在 Claude 中使用以下 Bear 功能："
echo "   - create_note: 创建笔记"
echo "   - search_notes: 搜索笔记"
echo "   - add_text: 添加文本到笔记"
echo "   - delete_note: 删除笔记"
echo "   - open_note: 打开笔记"
echo "   - get_tags: 获取标签"
echo "   - get_all_notes: 获取所有笔记"
echo ""
echo "🎉 享受使用 Bear MCP 服务器吧！"