import { exec } from 'child_process';
import { promisify } from 'util';
import * as fs from 'fs';
import * as path from 'path';

const execAsync = promisify(exec);

export interface BearNote {
  title?: string;
  text?: string;
  tags?: string[];
  filename?: string;
  pin?: boolean;
  open_note?: boolean;
  new_window?: boolean;
  edit?: boolean;
  edit_first_line?: boolean;
  show_window?: boolean;
  image_path?: string; // 本地图片路径
}

export interface BearSearchResult {
  notes: Array<{
    title: string;
    content: string;
    tags: string[];
    creation_date: string;
    modification_date: string;
    unique_identifier: string;
  }>;
  token: string;
}

export class BearAPI {
  private bearURL = 'bear://x-callback-url';

  /**
   * Create a new note in Bear (with optional image support)
   */
  async createNote(params: BearNote): Promise<{ success: boolean; identifier?: string }> {
    let textContent = params.text || '';

    // 如果提供了图片路径，将其转换为 Bear 的嵌入语法
    if (params.image_path) {
      const imagePath = params.image_path;

      // 检查文件是否存在
      if (!fs.existsSync(imagePath)) {
        return { success: false };
      }

      // Bear 支持的嵌入图片语法：![image](file:///path/to/image.jpg)
      const fileName = path.basename(imagePath);
      const imageMarkdown = `![${fileName}](${this.getFileURL(imagePath)})`;

      // 将图片嵌入到文本内容中
      textContent = textContent ? `${textContent}\n\n${imageMarkdown}` : imageMarkdown;
    }

    let url = `${this.bearURL}/create`;

    // Use URLSearchParams for proper encoding, then convert to string
    const searchParams = new URLSearchParams();

    if (params.title) searchParams.append('title', params.title);
    if (textContent) searchParams.append('text', textContent);
    if (params.tags) searchParams.append('tags', params.tags.join(','));
    if (params.filename) searchParams.append('filename', params.filename);
    if (params.pin) searchParams.append('pin', 'true');
    if (params.open_note) searchParams.append('open_note', 'true');
    if (params.new_window) searchParams.append('new_window', 'true');
    if (params.edit) searchParams.append('edit', 'true');
    if (params.edit_first_line) searchParams.append('edit_first_line', 'true');
    if (params.show_window) searchParams.append('show_window', 'true');

    if (searchParams.toString()) {
      // Replace + with %20 for proper Bear URL encoding
      url += '?' + searchParams.toString().replace(/\+/g, '%20');
    }

    try {
      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Create a new note with image using base64 encoding
   * This method directly embeds images in the note using Bear's /create action with file parameter
   */
  async createNoteWithImage(
    title: string,
    text: string,
    imagePath: string,
    tags?: string[]
  ): Promise<{ success: boolean; identifier?: string; message?: string }> {
    // Check if image file exists
    if (!fs.existsSync(imagePath)) {
      return { success: false, message: `Image file not found: ${imagePath}` };
    }

    try {
      // Read image file and convert to base64
      const imageBuffer = fs.readFileSync(imagePath);
      const imageBase64 = imageBuffer.toString('base64');
      const filename = path.basename(imagePath);

      let url = `${this.bearURL}/create`;

      // Build URL with parameters
      const params = [];

      if (title) {
        params.push(`title=${this.encodeURIComponent(title)}`);
      }

      if (text) {
        params.push(`text=${this.encodeURIComponent(text)}`);
      }

      if (tags && tags.length > 0) {
        params.push(`tags=${this.encodeURIComponent(tags.join(','))}`);
      }

      // Add base64 encoded image
      params.push(`file=${imageBase64}`);
      params.push(`filename=${this.encodeURIComponent(filename)}`);

      // Add optional parameters
      params.push('open_note=yes');
      params.push('edit=yes');

      url += '?' + params.join('&');

      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Add image to an existing note using base64 encoding
   * This method uses Bear's /add-file action to append or prepend an image
   */
  async addImage(
    noteId: string,
    imagePath: string,
    mode: 'append' | 'prepend' = 'append'
  ): Promise<{ success: boolean; message?: string }> {
    // Check if image file exists
    if (!fs.existsSync(imagePath)) {
      return { success: false, message: `Image file not found: ${imagePath}` };
    }

    try {
      // Read image file and convert to base64
      const imageBuffer = fs.readFileSync(imagePath);
      const imageBase64 = imageBuffer.toString('base64');
      const filename = path.basename(imagePath);

      let url = `${this.bearURL}/add-file`;

      // Build URL with parameters
      const params = [
        `id=${this.encodeURIComponent(noteId)}`,
        `file=${imageBase64}`,
        `filename=${this.encodeURIComponent(filename)}`,
        `mode=${mode}`
      ];

      url += '?' + params.join('&');

      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Add text to an existing note
   */
  async addText(id: string, text: string, mode?: 'prepend' | 'append'): Promise<{ success: boolean }> {
    let url = `${this.bearURL}/add-text`;
    const paramsList = [`id=${this.encodeURIComponent(id)}`, `text=${this.encodeURIComponent(text)}`];

    if (mode) paramsList.push(`mode=${this.encodeURIComponent(mode)}`);

    url += '?' + paramsList.join('&');

    try {
      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Delete a note by ID or title
   */
  async deleteNote(id?: string, title?: string): Promise<{ success: boolean }> {
    let url = `${this.bearURL}/delete`;
    const paramsList: string[] = [];

    if (id) paramsList.push(`id=${this.encodeURIComponent(id)}`);
    if (title) paramsList.push(`title=${this.encodeURIComponent(title)}`);

    if (paramsList.length > 0) {
      url += '?' + paramsList.join('&');
    }

    try {
      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Search for notes with a search term
   */
  async searchNotes(searchTerm: string, token?: string): Promise<{ success: boolean; data?: BearSearchResult }> {
    let url = `${this.bearURL}/search`;
    const paramsList = [`term=${this.encodeURIComponent(searchTerm)}`];

    if (token) paramsList.push(`token=${this.encodeURIComponent(token)}`);

    url += '?' + paramsList.join('&');

    try {
      const result = await this.openBearURLWithCallback(url);
      return {
        success: true,
        data: {
          notes: [],
          token: result.search_token || ''
        }
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Open a specific note
   */
  async openNote(id?: string, title?: string, newWindow?: boolean): Promise<{ success: boolean }> {
    let url = `${this.bearURL}/open`;
    const paramsList: string[] = [];

    if (id) paramsList.push(`id=${this.encodeURIComponent(id)}`);
    if (title) paramsList.push(`title=${this.encodeURIComponent(title)}`);
    if (newWindow) paramsList.push('new_window=true');

    if (paramsList.length > 0) {
      url += '?' + paramsList.join('&');
    }

    try {
      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Get all tags
   */
  async getTags(): Promise<{ success: boolean; data?: { tags: string[] } }> {
    const url = new URL(`${this.bearURL}/tags`);

    try {
      const result = await this.openBearURLWithCallback(url.toString());
      return {
        success: true,
        data: {
          tags: result.tags || []
        }
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Open Bear with a specific note or create a new one
   */
  async openBear(notes?: string, showWindow?: boolean): Promise<{ success: boolean }> {
    let url = `${this.bearURL}/open`;
    const paramsList: string[] = [];

    if (notes) paramsList.push(`notes=${this.encodeURIComponent(notes)}`);
    if (showWindow) paramsList.push('show_window=true');

    if (paramsList.length > 0) {
      url += '?' + paramsList.join('&');
    }

    try {
      await this.openBearURL(url);
      return { success: true };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Get a list of all notes with token for pagination
   */
  async getAllNotes(token?: string): Promise<{ success: boolean; data?: BearSearchResult }> {
    let url = `${this.bearURL}/search`;
    const paramsList = ['term=']; // Empty search term to get all notes

    if (token) paramsList.push(`token=${this.encodeURIComponent(token)}`);

    url += '?' + paramsList.join('&');

    try {
      const result = await this.openBearURLWithCallback(url);
      return {
        success: true,
        data: {
          notes: [],
          token: result.search_token || ''
        }
      };
    } catch (error) {
      return { success: false };
    }
  }

  /**
   * Execute Bear URL scheme
   */
  private async openBearURL(url: string): Promise<void> {
    const command = process.platform === 'darwin'
      ? `open "${url}"`
      : process.platform === 'win32'
      ? `start "" "${url}"`
      : `xdg-open "${url}"`;

    await execAsync(command);
  }

  /**
   * Execute Bear URL with callback (simplified for MCP)
   */
  private async openBearURLWithCallback(url: string): Promise<any> {
    // In a real implementation, you would need to handle x-callback responses
    // For now, we'll execute the URL and return a basic response
    await this.openBearURL(url);
    return {};
  }

  /**
   * Custom encoding for Bear URL scheme
   * Bear expects regular percent-encoding where spaces become %20
   */
  private encodeURIComponent(str: string): string {
    return encodeURIComponent(str);
  }

  /**
   * Convert file path to file:// URL for Bear
   * This allows Bear to embed images using markdown syntax
   */
  private getFileURL(filePath: string): string {
    // 将本地文件路径转换为 file:// URL
    const absolutePath = path.resolve(filePath);
    // 在 macOS 上，file URL 需要三个斜杠
    return 'file://' + absolutePath;
  }
}