import * as vscode from 'vscode';
import * as fs from 'fs';
import * as path from 'path';
import { Note, NoteStatus } from './models/Note';

export class NoteManager {
    private notes: Map<string, Note> = new Map();
    private notesDir: string;
    private storagePath: string;

    constructor() {
        const workspaceRoot = vscode.workspace.workspaceFolders?.[0]?.uri.fsPath;
        if (!workspaceRoot) {
            throw new Error('请先打开一个工作区文件夹');
        }

        this.notesDir = path.join(workspaceRoot, '.notes');
        this.storagePath = path.join(this.notesDir, 'notes.json');
        
        this.ensureDirectories();
        this.loadNotes();
    }

    private ensureDirectories() {
        if (!fs.existsSync(this.notesDir)) {
            fs.mkdirSync(this.notesDir, { recursive: true });
        }
    }

    private loadNotes() {
        if (fs.existsSync(this.storagePath)) {
            try {
                const data = fs.readFileSync(this.storagePath, 'utf-8');
                const notesArray = JSON.parse(data);
                notesArray.forEach((note: Note) => {
                    this.notes.set(note.id, note);
                });
            } catch (error) {
                console.error('加载便条失败:', error);
            }
        }
    }

    private saveNotes() {
        const notesArray = Array.from(this.notes.values());
        fs.writeFileSync(this.storagePath, JSON.stringify(notesArray, null, 2));
    }
        private sanitizeFileName(title: string): string {
        return title.replace(/[<>:"/\\|?*]/g, '_').substring(0, 50);
    }

    async createNote(title: string, tags: string[] = []): Promise<Note> {
        const id = Date.now().toString();
        const mdFileName = `${id}_${this.sanitizeFileName(title)}.md`;
        const mdFilePath = path.join(this.notesDir, mdFileName);

        const initialContent = `# ${title}\n\n创建时间: ${new Date().toLocaleString()}\n\n## 描述\n\n在这里添加你的笔记内容...\n\n## 关联文件\n\n暂无\n\n## 标签\n\n${tags.join(', ') || '无'}`;
        fs.writeFileSync(mdFilePath, initialContent);

        const note: Note = {
            id,
            title,
            status: NoteStatus.InQueue,
            tags,
            files: [],
            mdFilePath: mdFileName,
            createdAt: Date.now(),
            updatedAt: Date.now()
        };

        this.notes.set(id, note);
        this.saveNotes();
        
        return note;
    }

    getAllNotes(): Note[] {
        const notes = Array.from(this.notes.values());
        
        const statusOrder = {
            [NoteStatus.InProgress]: 0,
            [NoteStatus.InQueue]: 1,
            [NoteStatus.Completed]: 2
        };
        
        return notes.sort((a, b) => {
            const orderA = statusOrder[a.status];
            const orderB = statusOrder[b.status];
            if (orderA !== orderB) {return orderA - orderB;}
            return b.updatedAt - a.updatedAt;
        });
    }

    searchNotes(searchText: string, searchType: 'title' | 'tag' | 'regex' = 'title'): Note[] {
        const allNotes = Array.from(this.notes.values());
        
        if (!searchText) {return allNotes;}
        
        return allNotes.filter(note => {
            switch (searchType) {
                case 'title':
                    return note.title.toLowerCase().includes(searchText.toLowerCase());
                case 'tag':
                    return note.tags.some(tag => 
                        tag.toLowerCase().includes(searchText.toLowerCase())
                    );
                case 'regex':
                    try {
                        const regex = new RegExp(searchText, 'i');
                        return regex.test(note.title) || regex.test(note.tags.join(','));
                    } catch (e) {
                        return false;
                    }
                default:
                    return false;
            }
        });
    }

    updateNoteStatus(id: string, status: NoteStatus): void {
        const note = this.notes.get(id);
        if (note) {
            note.status = status;
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    addTag(id: string, tag: string): void {
        const note = this.notes.get(id);
        if (note && !note.tags.includes(tag)) {
            note.tags.push(tag);
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    removeTag(id: string, tag: string): void {
        const note = this.notes.get(id);
        if (note) {
            note.tags = note.tags.filter(t => t !== tag);
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    addFile(id: string, filePath: string): void {
        const note = this.notes.get(id);
        if (note && !note.files.includes(filePath)) {
            note.files.push(filePath);
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    removeFile(id: string, filePath: string): void {
        const note = this.notes.get(id);
        if (note) {
            note.files = note.files.filter(f => f !== filePath);
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    updateTitle(id: string, newTitle: string): void {
        const note = this.notes.get(id);
        if (note) {
            note.title = newTitle;
            note.updatedAt = Date.now();
            this.saveNotes();
        }
    }

    deleteNote(id: string): void {
        const note = this.notes.get(id);
        if (note) {
            const fullPath = path.join(this.notesDir, note.mdFilePath);
            if (fs.existsSync(fullPath)) {
                fs.unlinkSync(fullPath);
            }
            this.notes.delete(id);
            this.saveNotes();
        }
    }

    getNote(id: string): Note | undefined {
        return this.notes.get(id);
    }

    getNoteMarkdownPath(note: Note): string {
        return path.join(this.notesDir, note.mdFilePath);
    }
}